import argparse
import asyncio
import logging
import sqlite3

from aiogram import Bot
from aiogram.client.default import DefaultBotProperties
from aiogram.exceptions import TelegramAPIError
from aiogram.types import BotCommand

from .config import Settings, load_token
from .handlers import dispatcher, id_dispatcher
from .storage import Store


async def run(settings: Settings | None):
    token = settings.token if settings else load_token()
    async with Bot(token, default=DefaultBotProperties(parse_mode="HTML")) as bot:
        if settings is None:
            logging.getLogger(__name__).info(
                "Режим получения ID. Отправьте боту /id в личном чате."
            )
            await id_dispatcher().start_polling(bot, close_bot_session=False)
            return
        store = Store(settings.db_path, settings.admin_id)
        await store.init()
        dp = dispatcher(settings, store)
        await bot.set_my_commands(
            [
                BotCommand(command="start", description="Главное меню"),
                BotCommand(command="cancel", description="Отменить действие"),
                BotCommand(command="id", description="Мой Telegram ID"),
            ]
        )
        await dp.start_polling(bot, close_bot_session=False)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s %(message)s")
    parser = argparse.ArgumentParser(description="FORMA · Telegram-бот барбершопа")
    parser.add_argument(
        "--id-only", action="store_true", help="показать свой Telegram ID без доступа к записям"
    )
    args = parser.parse_args()
    try:
        asyncio.run(run(None if args.id_only else Settings.load()))
    except ValueError as exc:
        raise SystemExit(str(exc)) from None
    except (TelegramAPIError, TimeoutError, OSError, sqlite3.Error) as exc:
        raise SystemExit(
            f"Ошибка запуска ({type(exc).__name__}). Проверьте BOT_TOKEN, доступ к Telegram и DB_PATH."
        ) from None
    except KeyboardInterrupt:
        pass
