from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path

import aiosqlite

from .catalog import BARBERS, SERVICES
from .schedule import now_moscow, slots
from .validation import clean_name, clean_phone

PAGE_SIZE = 5
SCHEMA = """
CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    service TEXT NOT NULL,
    price INTEGER NOT NULL,
    barber_id TEXT NOT NULL,
    barber TEXT NOT NULL,
    start INTEGER NOT NULL,
    end INTEGER NOT NULL CHECK (end > start),
    cancelled_by INTEGER
);
CREATE INDEX IF NOT EXISTS schedule ON bookings(barber_id, start, end)
    WHERE cancelled_by IS NULL;
CREATE INDEX IF NOT EXISTS by_user ON bookings(user_id, start);
CREATE INDEX IF NOT EXISTS upcoming ON bookings(start) WHERE cancelled_by IS NULL;
CREATE TRIGGER IF NOT EXISTS prevent_overlap BEFORE INSERT ON bookings
WHEN NEW.cancelled_by IS NULL AND EXISTS (
    SELECT 1 FROM bookings WHERE cancelled_by IS NULL AND barber_id = NEW.barber_id
    AND start < NEW.end AND end > NEW.start
)
BEGIN
    SELECT RAISE(ABORT, 'occupied');
END;
"""


class Unavailable(Exception):
    """Выбранное время больше недоступно."""


@dataclass(frozen=True)
class Booking:
    id: int
    user_id: int
    name: str
    phone: str
    service: str
    price: int
    barber_id: str
    barber: str
    start: int
    end: int
    cancelled_by: int | None


@dataclass(frozen=True)
class Client:
    user_id: int
    name: str
    phone: str


class Store:
    def __init__(self, path: Path, admin_id: int, clock: Callable[[], datetime] = now_moscow):
        self.path = path
        self.admin_id = admin_id
        self.clock = clock

    def connect(self):
        return aiosqlite.connect(self.path, timeout=10)

    async def init(self):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        async with self.connect() as db:
            await db.executescript(SCHEMA)

    async def available(self, service: str, barber: str) -> list[int]:
        now = self.clock()
        async with self.connect() as db:
            busy = await db.execute_fetchall(
                """SELECT start, end FROM bookings
                   WHERE barber_id=? AND cancelled_by IS NULL AND end>?""",
                (barber, now.timestamp()),
            )
        return slots(service, barber, now, busy)

    async def book(
        self, user_id: int, service: str, barber: str, start: int, name: str, phone: str
    ) -> Booking:
        name, phone = clean_name(name), clean_phone(phone)
        async with self.connect() as db:
            # Время проверяем после получения блокировки. Пересечения проверяет
            # сам SQLite при INSERT, в том числе для конкурирующих подключений.
            await db.execute("BEGIN IMMEDIATE")
            if start not in slots(service, barber, self.clock(), []):
                raise Unavailable
            item = SERVICES[service]
            values = (
                user_id,
                name,
                phone,
                item.title,
                item.price,
                barber,
                BARBERS[barber].name,
                start,
                start + item.minutes * 60,
            )
            try:
                cur = await db.execute(
                    """INSERT INTO bookings
                       (user_id,name,phone,service,price,barber_id,barber,start,end)
                       VALUES (?,?,?,?,?,?,?,?,?)""",
                    values,
                )
            except aiosqlite.IntegrityError as exc:
                if str(exc) == "occupied":
                    raise Unavailable from exc
                raise
            await db.commit()
            return Booking(cur.lastrowid, *values, None)

    def _scope(self, actor: int, admin: bool) -> int | None:
        if admin and actor != self.admin_id:
            raise PermissionError
        return None if admin else actor

    async def upcoming(self, actor: int, admin: bool = False, page: int = 0) -> list[Booking]:
        user = self._scope(actor, admin)
        async with self.connect() as db:
            rows = await db.execute_fetchall(
                """SELECT * FROM bookings WHERE cancelled_by IS NULL AND start>?
                   AND (? IS NULL OR user_id=?) ORDER BY start, id LIMIT ? OFFSET ?""",
                (self.clock().timestamp(), user, user, PAGE_SIZE + 1, page * PAGE_SIZE),
            )
        return [Booking(*r) for r in rows]

    async def clients(self, actor: int, page: int = 0) -> list[Client]:
        self._scope(actor, True)
        async with self.connect() as db:
            rows = await db.execute_fetchall(
                """SELECT user_id, name, phone FROM bookings
                   WHERE id IN (SELECT MAX(id) FROM bookings GROUP BY user_id)
                   ORDER BY id DESC LIMIT ? OFFSET ?""",
                (PAGE_SIZE + 1, page * PAGE_SIZE),
            )
        return [Client(*r) for r in rows]

    async def active(
        self, actor: int, booking_id: int, admin: bool = False, *, cancel: bool = False
    ) -> Booking | None:
        user = self._scope(actor, admin)
        async with self.connect() as db:
            if cancel:
                await db.execute("BEGIN IMMEDIATE")
            rows = await db.execute_fetchall(
                """SELECT * FROM bookings WHERE id=? AND cancelled_by IS NULL
                   AND start>? AND (? IS NULL OR user_id=?)""",
                (booking_id, self.clock().timestamp(), user, user),
            )
            if not rows:
                return None
            if cancel:
                await db.execute(
                    "UPDATE bookings SET cancelled_by=? WHERE id=?", (actor, booking_id)
                )
                await db.commit()
            return Booking(*rows[0])
