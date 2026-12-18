import asyncio
import tempfile
import unittest
from datetime import datetime, timedelta
from pathlib import Path

from forma.catalog import DAYS, ZONE
from forma.storage import Booking, Store, Unavailable
from forma.validation import clean_name, clean_phone


class DatabaseCase(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.now = datetime(2030, 5, 1, 9, 0, tzinfo=ZONE)
        self.db = Store(Path(tmp.name) / "data/test.db", 99, lambda: self.now)
        await self.db.init()
        self.ten = int(self.now.replace(hour=10).timestamp())

    def book(self, start, service="hair", barber="mark", user=1):
        return self.db.book(user, service, barber, start, "Андрей", "89001234567")


class StorageTests(DatabaseCase):
    async def test_race(self):
        results = await asyncio.gather(
            *(self.book(self.ten, user=user) for user in range(1, 11)),
            return_exceptions=True,
        )
        self.assertEqual(sum(isinstance(r, Booking) for r in results), 1)
        self.assertEqual(sum(isinstance(r, Unavailable) for r in results), 9)

    async def test_overlap_on_either_side_and_adjacent(self):
        await self.book(self.ten + 3600, "combo")
        for t in (self.ten, self.ten + 1800, self.ten + 7200):
            with self.assertRaises(Unavailable):
                await self.book(t, "combo", user=2)
        await self.book(self.ten + 3600, barber="ivan", user=2)
        await self.book(self.ten)
        await self.book(self.ten + 9000)

    async def test_trim_blocks_45_minutes(self):
        await self.book(self.ten, "trim")
        free = await self.db.available("buzz", "mark")
        self.assertNotIn(self.ten + 1800, free)
        self.assertIn(self.ten + 3600, free)

    async def test_schedule(self):
        free = await self.db.available("combo", "mark")
        self.assertIn(self.ten + 10 * 3600 + 1800, free)
        for t in [self.ten - 1800, self.ten + 1, self.ten + 11 * 3600, self.ten + DAYS * 86400]:
            self.assertNotIn(t, free)
            with self.assertRaises(Unavailable):
                await self.book(t, "combo")
        self.assertEqual(await self.db.available("shave", "ivan"), [])
        with self.assertRaises(Unavailable):
            await self.book(self.ten, "shave", "ivan")
        self.now += timedelta(hours=1)
        with self.assertRaises(Unavailable):
            await self.book(self.ten)

    async def test_persistence_owner_and_cancel(self):
        item = await self.book(self.ten)
        restarted = Store(self.db.path, 99, lambda: self.now)
        await restarted.init()
        self.assertEqual(await restarted.upcoming(1), [item])
        self.assertFalse(await restarted.upcoming(2))
        self.assertIsNone(await restarted.active(2, item.id, cancel=True))
        self.assertNotIn(self.ten, await restarted.available("hair", "mark"))
        self.assertEqual(await restarted.active(1, item.id, cancel=True), item)
        self.assertIsNone(await restarted.active(1, item.id, cancel=True))
        self.assertIn(self.ten, await restarted.available("hair", "mark"))
        await self.book(self.ten, user=2)

    async def test_admin_permissions(self):
        item = await self.book(self.ten)
        with self.assertRaises(PermissionError):
            await self.db.upcoming(1, admin=True)
        with self.assertRaises(PermissionError):
            await self.db.clients(1)
        with self.assertRaises(PermissionError):
            await self.db.active(2, item.id, admin=True, cancel=True)
        await self.db.book(1, "hair", "mark", self.ten + 3600, "Андрей", "+79001234568")
        self.assertEqual(len(await self.db.upcoming(99, admin=True)), 2)
        clients = await self.db.clients(99)
        self.assertEqual([c.phone for c in clients], ["+79001234568"])
        self.assertEqual(await self.db.active(99, item.id, True, cancel=True), item)

    async def test_past_visit(self):
        item = await self.book(self.ten)
        self.now += timedelta(hours=2)
        self.assertEqual(await self.db.upcoming(1), [])
        self.assertIsNone(await self.db.active(99, item.id, True, cancel=True))


class InputTests(unittest.TestCase):
    def test_validation(self):
        self.assertEqual(clean_name("  Анна-Мария  "), "Анна-Мария")
        self.assertEqual(clean_phone("8 (900) 123-45-67"), "+79001234567")
        for name in ("Я", "А" * 61, "1234", "<b>Иван</b>", "А--Б"):
            with self.assertRaises(ValueError):
                clean_name(name)
        for phone in ("123", "+77abc123", "+1 900 123-45-67", "79001234567*"):
            with self.assertRaises(ValueError):
                clean_phone(phone)
