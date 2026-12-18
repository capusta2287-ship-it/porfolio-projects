from secrets import token_hex

from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import CallbackQuery, Message

from .catalog import BARBERS, SERVICES
from .notifications import notify
from .storage import Store, Unavailable
from .ui import (
    HOME,
    MY,
    STOP,
    Event,
    Rows,
    day_label,
    grid,
    local,
    price,
    receipt,
    show,
    summary,
)
from .validation import clean_name, clean_phone


class Form(StatesGroup):
    service = State()
    barber = State()
    day = State()
    time = State()
    name = State()
    phone = State()
    review = State()


STEPS = (Form.service, Form.barber, Form.day, Form.time, Form.name, Form.phone, Form.review)
BACK = ("‹ Назад", "back")


async def screen(event: Event, state: FSMContext, step: State, text: str, rows: Rows):
    # Привязка каждой кнопки к конкретному экрану защищает от старых подтверждений.
    key = token_hex(6)
    if step != Form.service:
        rows.append([BACK])
    actions = [value for row in rows for _, value in row]
    await state.set_state(step)
    await state.update_data(key=key, actions=actions)
    buttons = [[(label, f"form:{key}:{value}") for label, value in row] for row in rows]
    buttons.append([STOP])
    title = f"<b>FORMA</b>  /  Запись  ·  {STEPS.index(step) + 1} из {len(STEPS)}"
    await show(event, f"{title}\n\n{text}", buttons)


async def render(event: Event, state: FSMContext, store: Store, step: State, hint: str = ""):
    data = await state.get_data()
    if step == Form.service:
        rows = [[(f"{s.title} · {price(s.price)}", code)] for code, s in SERVICES.items()]
        await screen(event, state, step, "Выберите услугу", rows)
        return
    service = data["service"]
    item = SERVICES[service]
    header = f"<b>{item.title}</b> · {price(item.price)} · {item.minutes} мин"
    if step == Form.barber:
        rows = [[(b.name, code)] for code, b in BARBERS.items() if service in b.services]
        await screen(event, state, step, header + "\n\nВыберите мастера", rows)
        return
    barber = data["barber"]
    person = BARBERS[barber]
    header += f"\n{person.name}"
    if step in (Form.day, Form.time):
        free = await store.available(service, barber)
        if step == Form.time:
            times = [
                (local(t).strftime("%H:%M"), str(t))
                for t in free
                if local(t).date().isoformat() == data["day"]
            ]
            if times:
                text = f"{header}\n{day_label(int(times[0][1]))}\n\n{hint}Выберите время (мск)"
                await screen(event, state, step, text, grid(times, 4))
                return
            hint = "На этот день свободного времени уже нет. "
        days = {local(t).date().isoformat(): day_label(t) for t in free}
        prompt = (
            "Выберите дату" if days else "Свободных дат нет. Выберите другого мастера или услугу."
        )
        await screen(
            event,
            state,
            Form.day,
            f"{header}\n\n{hint}{prompt}",
            grid([(label, day) for day, label in days.items()], 2),
        )
        return
    start = data["start"]
    header += f"\n{day_label(start)} · {local(start):%H:%M} мск"
    if step == Form.name:
        await screen(event, state, step, header + "\n\nКак к вам обращаться? Напишите имя.", [])
    elif step == Form.phone:
        await screen(
            event,
            state,
            step,
            header + "\n\nВведите телефон для связи или отправьте свой контакт.\n+7 900 123-45-67",
            [],
        )
    else:
        details = summary(
            item.title,
            person.name,
            item.price,
            start,
            start + item.minutes * 60,
            data["name"],
            data["phone"],
        )
        await screen(
            event,
            state,
            step,
            "Проверьте запись\n\n" + details,
            [[("Подтвердить запись", "confirm")]],
        )


async def input_details(message: Message, state: FSMContext, store: Store):
    try:
        if await state.get_state() == Form.name:
            await state.update_data(name=clean_name(message.text or ""))
            step = Form.phone
        else:
            contact = message.contact
            if contact and contact.user_id != message.from_user.id:
                raise ValueError("Отправьте свой контакт или напишите номер вручную.")
            phone = clean_phone(contact.phone_number if contact else message.text or "")
            await state.update_data(phone=phone)
            step = Form.review
    except ValueError as exc:
        await message.answer(str(exc))
        return
    await render(message, state, store, step)


async def choose(query: CallbackQuery, state: FSMContext, store: Store):
    data = await state.get_data()
    parts = query.data.split(":")
    if len(parts) != 3 or parts[1] != data.get("key") or parts[2] not in data.get("actions", []):
        await query.answer(
            "Эта кнопка устарела. Используйте последний экран или /start.", show_alert=True
        )
        return
    await query.answer()
    action = parts[2]
    step_index = STEPS.index(await state.get_state())
    if action == "back":
        await render(query, state, store, STEPS[step_index - 1])
    elif action == "confirm":
        try:
            booking = await store.book(
                query.from_user.id,
                data["service"],
                data["barber"],
                data["start"],
                data["name"],
                data["phone"],
            )
        except Unavailable:
            await render(query, state, store, Form.time, "Время уже недоступно. ")
            return
        await state.clear()
        details = receipt(booking)
        await notify(query.bot, store.admin_id, "<b>Новая запись</b>\n\n" + details)
        await show(query, "<b>Вы записаны в FORMA</b>\n\n" + details, [[MY], [HOME]])
    else:
        transitions = {
            Form.service: ("service", Form.barber),
            Form.barber: ("barber", Form.day),
            Form.day: ("day", Form.time),
            Form.time: ("start", Form.review if data.get("phone") else Form.name),
        }
        field, target = transitions[STEPS[step_index]]
        await state.update_data({field: int(action) if field == "start" else action})
        await render(query, state, store, target)
