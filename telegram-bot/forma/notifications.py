import logging

from aiogram import Bot
from aiogram.exceptions import TelegramAPIError

from .ui import HOME, keyboard

logger = logging.getLogger(__name__)


async def notify(bot: Bot, recipient: int, text: str) -> bool:
    try:
        await bot.send_message(recipient, text, reply_markup=keyboard([[HOME]]))
    except (TelegramAPIError, TimeoutError, OSError) as exc:
        logger.warning("Уведомление не доставлено (%s)", type(exc).__name__)
        return False
    return True
