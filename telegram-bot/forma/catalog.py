from dataclasses import dataclass
from zoneinfo import ZoneInfo

ZONE = ZoneInfo("Europe/Moscow")
ADDRESS = "Москва, ул. Петровка, 20"
MAP_URL = "https://yandex.ru/maps/?text=Москва%2C%20Петровка%2020"
OPEN, CLOSE = 10, 22
STEP = 30
DAYS = 14


@dataclass(frozen=True)
class Service:
    title: str
    price: int  # рубли
    minutes: int
    description: str


@dataclass(frozen=True)
class Barber:
    name: str
    focus: str
    services: tuple[str, ...]


SERVICES = {
    "hair": Service("Мужская стрижка", 2500, 60, "Подбор формы, мытьё головы, стрижка и укладка"),
    "trim": Service(
        "Оформление бороды", 1600, 45, "Моделирование формы, чёткий контур и уход с маслом"
    ),
    "combo": Service("Стрижка и борода", 3600, 90, "Комплексный уход за один визит"),
    "buzz": Service(
        "Стрижка машинкой", 1500, 30, "Короткая длина с плавным переходом и окантовкой"
    ),
    "shave": Service(
        "Королевское бритьё", 2100, 60, "Горячее полотенце, гладкое бритьё и успокаивающий бальзам"
    ),
}

BARBERS = {
    "mark": Barber("Марк Власов", "Классика и королевское бритьё", tuple(SERVICES)),
    "ivan": Barber("Иван Белов", "Длинные волосы и текстурные стрижки", ("hair", "combo", "trim")),
    "leo": Barber("Лев Орлов", "Фейды и моделирование бороды", ("hair", "combo", "trim", "buzz")),
}
