from datetime import datetime, time, timedelta

from .catalog import BARBERS, CLOSE, DAYS, OPEN, SERVICES, STEP, ZONE


def now_moscow() -> datetime:
    return datetime.now(ZONE)


def slots(service: str, barber: str, now: datetime, busy: list[tuple[int, int]]) -> list[int]:
    """Свободные начала в Unix-секундах. Соседние интервалы разрешены."""
    if barber not in BARBERS or service not in BARBERS[barber].services:
        return []
    minutes = SERVICES[service].minutes
    starts = []
    for offset in range(DAYS):
        day = now.date() + timedelta(days=offset)
        opening = datetime.combine(day, time(OPEN), ZONE)
        for delta in range(0, (CLOSE - OPEN) * 60 - minutes + 1, STEP):
            start = int(opening.timestamp()) + delta * 60
            end = start + minutes * 60
            if start > now.timestamp() and not any(a < end and b > start for a, b in busy):
                starts.append(start)
    return starts
