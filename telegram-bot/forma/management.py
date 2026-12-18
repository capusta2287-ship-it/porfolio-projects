from html import escape

from aiogram.types import CallbackQuery

from .notifications import notify
from .storage import PAGE_SIZE, Store
from .ui import ADMIN, BOOK, HOME, MY, Event, Rows, local, receipt, show

ALL = ("Все записи", "all:0")
CLIENTS = ("Список клиентов", "clients:0")


async def panel(event: Event):
    await show(event, "<b>FORMA</b>  /  Панель владельца", [[ALL], [CLIENTS], [HOME]])


def pages(section: str, page: int, more: bool) -> Rows:
    buttons = []
    if page:
        buttons.append(("‹ Ранее", f"{section}:{page - 1}"))
    if more:
        buttons.append(("Далее ›", f"{section}:{page + 1}"))
    return [buttons] if buttons else []


async def listing(event: Event, store: Store, section: str, page: int):
    actor = event.from_user.id
    rows = []
    if section == "clients":
        entries = await store.clients(actor, page)
        title = "Клиенты"
        lines = [
            f"<b>{escape(c.name)}</b> · {escape(c.phone)}\nTelegram ID  <code>{c.user_id}</code>"
            for c in entries[:PAGE_SIZE]
        ]
    else:
        admin = section == "all"
        entries = await store.upcoming(actor, admin, page)
        title = "Предстоящие записи" if admin else "Мои записи"
        lines = []
        for b in entries[:PAGE_SIZE]:
            lines.append(receipt(b))
            mode = "owner" if admin else "self"
            label = f"Отменить № {b.id} · {local(b.start):%d.%m в %H:%M}"
            rows.append([(label, f"{mode}:ask:{b.id}")])
    if not entries:
        if page:
            lines.append("Список изменился. Вернитесь на предыдущую страницу.")
        elif section == "clients":
            lines.append("Клиентов пока нет.")
        else:
            lines.append("Предстоящих записей нет.")
    rows.extend(pages(section, page, len(entries) > PAGE_SIZE))
    rows.append([BOOK, HOME] if section == "mine" else [ADMIN])
    await show(event, f"<b>FORMA</b>  /  {title}\n\n" + "\n\n".join(lines), rows)


async def cancellation(
    query: CallbackQuery, store: Store, admin: bool, confirm: bool, booking_id: int
):
    booking = await store.active(query.from_user.id, booking_id, admin, cancel=confirm)
    back = ALL if admin else MY
    if not booking:
        await show(query, "Запись недоступна или уже отменена.", [[back], [HOME]])
        return
    details = receipt(booking)
    if not confirm:
        mode = "owner" if admin else "self"
        await show(
            query,
            f"<b>Отменить запись?</b>\n\n{details}",
            [[("Да, отменить", f"{mode}:cancel:{booking.id}")], [("Сохранить запись", back[1])]],
        )
        return
    note = f"Запись № {booking.id} отменена."
    if booking.user_id != store.admin_id:
        recipient = booking.user_id if admin else store.admin_id
        sender = "Барбершоп отменил запись" if admin else "Клиент отменил запись"
        delivered = await notify(query.bot, recipient, f"<b>{sender}</b>\n\n{details}")
        if admin and not delivered:
            note += f"\nКлиент не получил сообщение. Позвоните по номеру {escape(booking.phone)}."
    await show(query, note, [[back], [HOME]])
