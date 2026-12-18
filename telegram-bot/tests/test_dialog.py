from aiogram import Bot
from aiogram.exceptions import TelegramForbiddenError
from aiogram.methods import AnswerCallbackQuery, EditMessageText, SendMessage
from aiogram.types import Update

from forma.config import Settings
from forma.handlers import dispatcher, id_dispatcher

from .test_storage import DatabaseCase


class OfflineBot(Bot):
    """Перехватываем только транспорт, оставляя настоящие фильтры, FSM и методы aiogram."""

    def __init__(self):
        super().__init__("123:offline")
        self.sent = []
        self.blocked = None

    async def __call__(self, method, request_timeout=None):
        if isinstance(method, SendMessage) and method.chat_id == self.blocked:
            raise TelegramForbiddenError(method=method, message="blocked")
        self.sent.append(method)
        return True


class DialogTests(DatabaseCase):
    async def asyncSetUp(self):
        await super().asyncSetUp()
        self.bot = OfflineBot()
        self.addAsyncCleanup(self.bot.session.close)
        self.dp = dispatcher(Settings("", 99, self.db.path, "+7 (000) 555-20-20"), self.db)
        self.user = 1
        self.seq = 0

    async def send(self, text=None, data=None, chat_type="private", contact=None):
        self.seq += 1
        actor = {"id": self.user, "first_name": "Иван", "is_bot": False}
        message = {
            "message_id": self.seq,
            "date": self.ten,
            "from": actor,
            "chat": {"id": self.user, "type": chat_type},
            "text": text,
            "contact": contact,
        }
        if data:
            payload = {
                "callback_query": {
                    "id": str(self.seq),
                    "from": actor,
                    "message": message,
                    "chat_instance": "test",
                    "data": data,
                }
            }
        else:
            payload = {"message": message}
        await self.dp.feed_update(self.bot, Update(update_id=self.seq, **payload))

    @property
    def last(self):
        return self.bot.sent[-1]

    def button(self, prefix):
        buttons = [b for row in self.last.reply_markup.inline_keyboard for b in row]
        self.assertTrue(all(len((b.callback_data or "").encode()) <= 64 for b in buttons))
        matches = [b.callback_data for b in buttons if b.text.startswith(prefix)]
        self.assertTrue(matches, [b.text for b in buttons])
        return matches[0]

    async def click(self, prefix):
        await self.send(data=self.button(prefix))

    async def review(self):
        await self.send("/start")
        await self.click("Записаться")
        await self.click("Мужская стрижка")
        await self.click("Марк")
        await self.click("Ср, 1 мая")
        await self.click("10:00")
        await self.send("123")
        self.assertIn("Введите имя", self.last.text)
        await self.send("Иван")
        await self.send("123")
        self.assertIn("Проверьте номер", self.last.text)
        await self.send(
            contact={"user_id": 88, "phone_number": "79001234567", "first_name": "Чужой"}
        )
        self.assertIn("свой контакт", self.last.text)
        await self.send("8 900 123-45-67")
        for field in ("Проверьте запись", "Иван", "+79001234567", "10:00–11:00", "2 500 ₽"):
            self.assertIn(field, self.last.text)

    async def test_complete_and_cancel(self):
        await self.review()
        action = self.button("Подтвердить")
        await self.send(data=action)
        self.assertIn("Вы записаны", self.last.text)
        self.assertIsInstance(self.last, EditMessageText)
        self.assertEqual(self.bot.sent[-2].chat_id, 99)
        self.assertIn("Новая запись", self.bot.sent[-2].text)
        await self.click("Мои записи")
        await self.click("Отменить №")
        await self.click("Сохранить запись")
        self.assertTrue(await self.db.upcoming(1))
        await self.click("Отменить №")
        await self.click("Да, отменить")
        self.assertFalse(await self.db.upcoming(1))
        self.assertIn("Клиент отменил", self.bot.sent[-2].text)
        await self.send(data=action)
        self.assertIsInstance(self.last, AnswerCallbackQuery)
        self.assertIn("устарела", self.last.text)
        self.assertFalse(await self.db.upcoming(1))

    async def test_lost_slot(self):
        await self.review()
        await self.book(self.ten, user=2)
        await self.click("Подтвердить")
        self.assertIn("недоступно", self.last.text)
        self.assertFalse(await self.db.upcoming(1))
        await self.click("11:00")
        self.assertIn("Проверьте запись", self.last.text)
        self.assertIn("11:00–12:00", self.last.text)
        await self.click("Подтвердить")
        self.assertEqual((await self.db.upcoming(1))[0].start, self.ten + 3600)

    async def test_back_and_stop(self):
        await self.review()
        old = self.button("Подтвердить")
        await self.click("‹ Назад")
        await self.send("79001234568")
        self.assertIn("+79001234568", self.last.text)
        await self.send(data=old)
        self.assertIn("устарела", self.last.text)
        await self.send("/cancel")
        self.assertEqual(self.button("Записаться"), "book")
        await self.click("Записаться")
        await self.click("Королевское")
        self.assertEqual(self.last.reply_markup.inline_keyboard[0][0].text, "Марк Власов")
        self.assertEqual(len(self.last.reply_markup.inline_keyboard), 3)
        await self.click("Отменить действие")
        self.assertFalse(await self.db.upcoming(1))

    async def test_access(self):
        item = await self.book(self.ten, user=2)
        await self.send("/admin")
        self.assertIn("только владельцу", self.last.text)
        for data in ("admin", "all:0", "clients:0", f"owner:cancel:{item.id}"):
            await self.send(data=data)
            self.assertIn("только для владельца", self.last.text)
        await self.send(data=f"self:cancel:{item.id}")
        self.assertIn("недоступна", self.last.text)
        self.assertTrue(await self.db.upcoming(2))
        count = len(self.bot.sent)
        self.user = 99
        await self.send("/admin", chat_type="group")
        await self.send(data="clients:0", chat_type="group")
        self.assertEqual(len(self.bot.sent), count)

    async def test_owner(self):
        for i in range(6):
            await self.book(self.ten + i * 3600, user=i + 1)
        self.user = 99
        await self.send("/admin")
        await self.click("Список клиентов")
        self.assertIn("+79001234567", self.last.text)
        await self.click("Далее")
        self.assertIn("<code>1</code>", self.last.text)
        await self.click("Панель")
        await self.click("Все записи")
        await self.click("Далее")
        await self.click("Отменить № 6")
        await self.click("Да, отменить")
        self.assertEqual(self.bot.sent[-2].chat_id, 6)
        self.assertIn("Барбершоп отменил", self.bot.sent[-2].text)
        self.assertFalse(await self.db.upcoming(6))

    async def test_notification_failure(self):
        await self.review()
        self.bot.blocked = 99
        with self.assertLogs("forma.notifications", level="WARNING"):
            await self.click("Подтвердить")
        self.assertIn("Вы записаны", self.last.text)
        self.assertTrue(await self.db.upcoming(1))

    async def test_menu(self):
        await self.send("/start")
        for label, fragment in (
            ("Наши услуги", "1 600 ₽"),
            ("Наши мастера", "Лев Орлов"),
            ("Контакты", "Петровка"),
            ("Мои записи", "записей нет"),
        ):
            await self.click(label)
            self.assertIn(fragment, self.last.text)
            await self.click("В меню")

    async def test_id_only(self):
        self.dp = id_dispatcher()
        self.user = 99
        await self.send("/admin")
        await self.send("/id", chat_type="group")
        await self.send(data="all:0")
        self.assertFalse(self.bot.sent)
        await self.send("/id")
        self.assertIn("<code>99</code>", self.last.text)

    async def test_real_contact_and_repeated_confirmation(self):
        await self.review()
        await self.click("‹ Назад")
        await self.send(contact={"user_id": 1, "phone_number": "79001234561", "first_name": "Иван"})
        action = self.button("Подтвердить")
        await self.send(data=action)
        await self.send(data=action)
        self.assertIn("устарела", self.last.text)
        self.assertEqual([b.phone for b in await self.db.upcoming(1)], ["+79001234561"])
