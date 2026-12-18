import re

NAME = re.compile(r"[^\W\d_]+(?:[- '’][^\W\d_]+)*")
PHONE = re.compile(
    r"(?:\+?7|8)[ -]?(?:\([0-9]{3}\)|[0-9]{3})[ -]?[0-9]{3}[ -]?[0-9]{2}[ -]?[0-9]{2}"
)


def clean_name(value: str) -> str:
    name = " ".join(value.split())
    if not (
        2 <= len(name) <= 60
        and NAME.fullmatch(name)
        and all(c.isalpha() or c in "- '’" for c in name)
    ):
        raise ValueError(
            "Введите имя от 2 до 60 символов. Можно использовать буквы, дефис, пробел и апостроф."
        )
    return name


def clean_phone(value: str) -> str:
    value = value.strip()
    if not PHONE.fullmatch(value):
        raise ValueError("Проверьте номер. Пример — +7 900 123-45-67.")
    return "+7" + re.sub(r"\D", "", value)[1:]
