import logging
import re

from aiogram import Dispatcher, F, Router
from aiogram.exceptions import TelegramAPIError
from aiogram.filters import Command, CommandStart
from aiogram.fsm.context import FSMContext
from aiogram.fsm.storage.memory import SimpleEventIsolation
from aiogram.types import CallbackQuery, ErrorEvent, Message

from . import booking, management, ui
from .config import Settings
from .storage import Store

logger = logging.getLogger(__name__)


async def start(message: Message, state: FSMContext, store: Store):
    await state.clear()
    await ui.menu(message, message.from_user.id == store.admin_id)


async def stop(message: Message, state: FSMContext, store: Store):
    await state.clear()
    await ui.menu(
        message,
        message.from_user.id == store.admin_id,
        "Действие завершено. Ваши записи сохранены.",
    )


async def admin(message: Message, state: FSMContext, store: Store):
    if message.from_user.id != store.admin_id:
        await message.answer("Этот раздел доступен только владельцу.")
        return
    await state.clear()
    await management.panel(message)


async def my_id(message: Message):
    await message.answer(f"Ваш Telegram ID — <code>{message.from_user.id}</code>")


async def navigate(query: CallbackQuery, state: FSMContext, store: Store, settings: Settings):
    data = query.data or ""
    owner = query.from_user.id == store.admin_id
    section = data.split(":", 1)[0]
    if section in {"owner", "admin", "all", "clients"} and not owner:
        await query.answer("Доступ только для владельца.", show_alert=True)
        return
    if section == "form":
        await booking.choose(query, state, store)
        return
    page = re.fullmatch(r"(mine|all|clients):([0-9]{1,8})", data)
    change = re.fullmatch(r"(owner|self):(ask|cancel):([1-9][0-9]{0,17})", data)
    if not (
        page
        or change
        or data in {"home", "stop", "admin", "services", "barbers", "contacts", "book"}
    ):
        await query.answer("Кнопка устарела. Откройте /start.", show_alert=True)
        return
    await query.answer()
    await state.clear()
    if data in {"home", "stop"}:
        note = "Действие завершено. Ваши записи сохранены." if data == "stop" else ""
        await ui.menu(query, owner, note)
    elif data == "book":
        await booking.render(query, state, store, booking.Form.service)
    elif data == "admin":
        await management.panel(query)
    elif page:
        await management.listing(query, store, section, int(page[2]))
    elif change:
        await management.cancellation(
            query, store, section == "owner", change[2] == "cancel", int(change[3])
        )
    else:
        await ui.info(query, data, settings.phone)


async def fallback(message: Message, state: FSMContext):
    if await state.get_state():
        await message.answer("Выберите вариант на последнем экране или нажмите /cancel.")
    else:
        await message.answer("Откройте меню командой /start.")


async def handle_error(event: ErrorEvent):
    # Не выводим Update, токен, текст сообщений и контакты в лог.
    logger.error("Ошибка обработки события (%s)", type(event.exception).__name__)
    query = event.update.callback_query
    message = query.message if query else event.update.message
    if isinstance(message, Message) and message.chat.type == "private":
        try:
            await message.answer(
                "Не удалось завершить действие. Откройте /start и проверьте «Мои записи» перед повтором."
            )
        except (TelegramAPIError, OSError, TimeoutError):
            logger.warning("Не удалось сообщить об ошибке")
    return True


def id_dispatcher() -> Dispatcher:
    dp = Dispatcher()
    dp.message.register(my_id, F.chat.type == "private", Command("start", "id"))
    return dp


def dispatcher(settings: Settings, store: Store) -> Dispatcher:
    dp = Dispatcher(events_isolation=SimpleEventIsolation(), store=store, settings=settings)
    router = Router()
    router.message.filter(F.chat.type == "private")
    router.callback_query.filter(
        F.message.chat.type == "private", F.message.func(lambda m: isinstance(m, Message))
    )
    router.message.register(start, CommandStart())
    router.message.register(stop, Command("cancel"))
    router.message.register(admin, Command("admin"))
    router.message.register(my_id, Command("id"))
    router.message.register(booking.input_details, booking.Form.name)
    router.message.register(booking.input_details, booking.Form.phone)
    router.message.register(fallback)
    router.callback_query.register(navigate)
    dp.include_router(router)
    dp.errors.register(handle_error)
    return dp
