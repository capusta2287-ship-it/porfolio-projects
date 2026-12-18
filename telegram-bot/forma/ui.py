from datetime import datetime
from html import escape

from aiogram.exceptions import TelegramBadRequest
from aiogram.types import (
    CallbackQuery,
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    Message,
)

from .catalog import ADDRESS, BARBERS, CLOSE, MAP_URL, OPEN, SERVICES, ZONE
from .storage import Booking

Button = tuple[str, str]
Rows = list[list[Button]]
Event = Message | CallbackQuery
HOME = ("В меню", "home")
BOOK = ("Записаться", "book")
MY = ("Мои записи", "mine:0")
ADMIN = ("Панель владельца", "admin")
STOP = ("Отменить действие", "stop")
WEEK = ("пн", "вт", "ср", "чт", "пт", "сб", "вс")
MONTHS = [
    "января",
    "февраля",
    "марта",
    "апреля",
    "мая",
    "июня",
    "июля",
    "августа",
    "сентября",
    "октября",
    "ноября",
    "декабря",
]


def grid(buttons: list[Button], width: int) -> Rows:
    return [buttons[i : i + width] for i in range(0, len(buttons), width)]


def keyboard(rows: Rows) -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(text=text, url=value)
                if value == MAP_URL
                else InlineKeyboardButton(text=text, callback_data=value)
                for text, value in row
            ]
            for row in rows
        ]
    )


async def show(event: Event, text: str, rows: Rows):
    markup = keyboard(rows)
    if isinstance(event, Message):
        await event.answer(text, reply_markup=markup)
        return
    try:
        await event.message.edit_text(text, reply_markup=markup)
    except TelegramBadRequest as exc:
        if "message is not modified" in exc.message:
            return
        if (
            "message can't be edited" not in exc.message
            and "message to edit not found" not in exc.message
        ):
            raise
        await event.message.answer(text, reply_markup=markup)


def price(value: int) -> str:
    return f"{value:,} ₽".replace(",", " ")


def local(timestamp: int) -> datetime:
    return datetime.fromtimestamp(timestamp, ZONE)


def day_label(timestamp: int) -> str:
    dt = local(timestamp)
    return f"{WEEK[dt.weekday()].capitalize()}, {dt.day} {MONTHS[dt.month - 1]}"


def summary(
    service: str, barber: str, cost: int, start: int, end: int, name: str, phone: str
) -> str:
    return (
        f"<b>{day_label(start)} · {local(start):%H:%M}–{local(end):%H:%M}</b> мск\n"
        f"{service} · {price(cost)} · {(end - start) // 60} мин\n"
        f"Мастер — {barber}\n{escape(name)} · {escape(phone)}\n{ADDRESS}"
    )


def receipt(b: Booking) -> str:
    return f"<b>№ {b.id}</b> · " + summary(
        b.service, b.barber, b.price, b.start, b.end, b.name, b.phone
    )


async def menu(event: Event, owner: bool, note: str = ""):
    rows = [
        [BOOK],
        [("Наши услуги", "services"), ("Наши мастера", "barbers")],
        [MY, ("Контакты", "contacts")],
        [STOP],
    ]
    if owner:
        rows.append([ADMIN])
    title = "<b>FORMA</b>  /  Барбершоп\nМужской стиль <i>в деталях</i>\n\n" + ADDRESS
    await show(event, f"{note}\n\n{title}" if note else title, rows)


async def info(event: Event, section: str, phone: str):
    rows = []
    if section == "services":
        title = "Услуги и цены"
        body = "\n\n".join(
            f"<b>{s.title}</b> · {price(s.price)} · {s.minutes} мин\n{s.description}"
            for s in SERVICES.values()
        )
    elif section == "barbers":
        title = "Наши мастера"
        body = "\n\n".join(f"<b>{b.name}</b>\n{b.focus}" for b in BARBERS.values())
    else:
        title = "Контакты"
        body = f"{ADDRESS}\nЕжедневно с {OPEN}:00 до {CLOSE}:00\n{escape(phone)}"
        rows.append([("Открыть карту ↗", MAP_URL)])
    await show(event, f"<b>FORMA</b>  /  {title}\n\n{body}", rows + [[BOOK], [HOME]])
