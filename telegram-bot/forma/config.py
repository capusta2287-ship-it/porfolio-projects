import os
from dataclasses import dataclass, field
from pathlib import Path

from aiogram.utils.token import TokenValidationError, validate_token
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent


def load_token() -> str:
    load_dotenv(ROOT / ".env")
    token = os.getenv("BOT_TOKEN", "").strip()
    try:
        validate_token(token)
    except TokenValidationError:
        raise ValueError("Укажите BOT_TOKEN от @BotFather в .env") from None
    return token


@dataclass(frozen=True)
class Settings:
    token: str = field(repr=False)
    admin_id: int
    db_path: Path
    phone: str

    @classmethod
    def load(cls):
        token = load_token()
        owner = os.getenv("ADMIN_ID", "").strip()
        if not (
            owner.isascii() and owner.isdecimal() and len(owner) <= 16 and 0 < int(owner) < 2**52
        ):
            raise ValueError("Укажите числовой Telegram ID владельца в ADMIN_ID")
        path = os.getenv("DB_PATH", "").strip() or "data/forma.sqlite3"
        phone = os.getenv("SHOP_PHONE", "").strip() or "+7 (000) 555-20-20"
        return cls(token, int(owner), ROOT / path, phone)
