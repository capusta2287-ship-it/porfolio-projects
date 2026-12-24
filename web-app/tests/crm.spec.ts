import { test, expect, type Page } from "@playwright/test"
import { businessDate, addDays, type Data } from "../shared/model.ts"

const dialog = (p: Page) => p.getByRole("dialog").last()
const button = (p: Page, name: string) => p.getByRole("button", { name, exact: true }).last()
const submit = async (p: Page) => dialog(p).locator('button[type="submit"]').click()
const state = async (p: Page): Promise<Data> => (await p.request.get("/api/data")).json()
const phone = "+7 (000) 555-60-50"
async function customer(p: Page, name: string) {
  await dialog(p).getByLabel("Имя и фамилия").fill(name)
  await dialog(p).getByLabel("Телефон").fill(phone)
  await dialog(p).getByLabel("Заметки").fill("Тестовая заметка")
  await submit(p)
}

test("Client CRUD, notes, phone lookup, global search and deletion confirmation", async ({ page }) => {
  await page.goto("/#clients")
  await button(page, "Добавить клиента").click()
  await customer(page, "Автотест Клиент")
  await expect(dialog(page)).toHaveCount(0)
  await page.reload()
  await page.getByPlaceholder("Поиск по имени или телефону").fill("5556050")
  await page.getByText("Автотест Клиент").click()
  await expect(dialog(page)).toContainText("Тестовая заметка")
  await button(page, "Изменить").click()
  await dialog(page).getByLabel("Имя и фамилия").fill("Клиент Изменён")
  await submit(page)
  await expect(dialog(page)).toContainText("Клиент Изменён")
  await button(page, "Закрыть").click()
  await page.keyboard.press("Control+k")
  await dialog(page).getByPlaceholder("Клиент, телефон, заказ, операция или услуга").fill("Изменён")
  await dialog(page).getByText("Клиент Изменён").click()
  await button(page, "Удалить клиента").click()
  await button(page, "Назад").click()
  await expect(dialog(page)).toContainText("Клиент Изменён")
  await button(page, "Удалить клиента").click()
  await submit(page)
  await expect(page.getByText("Совпадений нет")).toBeVisible()
})

test("Day/week calendar, booking creation with a new client, edit, conflict and cancellation", async ({
  page,
}) => {
  await page.goto("/#calendar")
  const d = addDays(businessDate(), 21)
  await page.getByLabel("Перейти к дате").fill(d)
  await button(page, "Неделя").click()
  await expect(page.locator(".calendar-column")).toHaveCount(7)
  const dateLabel = await page.locator(".date-nav").innerText()
  await button(page, "Следующая дата").click()
  await expect(page.locator(".date-nav")).not.toHaveText(dateLabel)
  await button(page, "Предыдущая дата").click()
  await button(page, "День").click()
  await page.getByLabel("Сотрудник", { exact: true }).selectOption("0")
  await page.locator('.slot button[aria-label$="10:00"]').first().click()
  const form = dialog(page)
  await expect(form.locator('input[type="date"]')).toHaveValue(d)
  await expect(form.locator('input[type="time"]')).toHaveValue("10:00")
  const employee = await form.getByLabel("Сотрудник").inputValue()
  await form.getByLabel("Услуга").selectOption({ label: "Мужская стрижка" })
  await button(page, "Новый клиент").click()
  await customer(page, "Занятый Клиент")
  await expect(form.locator(".picked")).toContainText("Занятый Клиент")
  await submit(page)
  await expect(page.locator(".visit")).toHaveCount(1)
  await page.locator(".visit").click()
  await form.locator('input[type="time"]').fill("11:00")
  await form.getByLabel("Статус").selectOption("pending")
  await submit(page)
  await expect(page.locator(".visit.pending")).toContainText("11:00")
  await button(page, "Новая запись").click()
  await form.getByPlaceholder("Найти по имени или телефону").fill("Занятый")
  await form.getByText("Занятый Клиент").click()
  await form.getByLabel("Услуга").selectOption({ label: "Мужская стрижка" })
  await form.getByLabel("Сотрудник").selectOption(employee)
  await form.locator('input[type="time"]').fill("11:30")
  await submit(page)
  await expect(form.getByRole("alert")).toContainText("Сотрудник занят")
  await form.locator(".suggestions button").first().click()
  await expect(form.locator(".warning")).toHaveCount(0)
  await button(page, "Назад").click()
  await page.locator(".visit").click()
  await button(page, "Отменить запись").click()
  await submit(page)
  await expect(page.locator(".visit")).toHaveCount(0)
  await page.getByRole("link", { name: "Записи", exact: true }).click()
  await page.getByPlaceholder("Клиент, телефон или услуга").fill("Занятый")
  await page.getByLabel("Статус", { exact: true }).selectOption("cancelled")
  await expect(page.locator("button.booking-row")).toHaveCount(1)
})

test("Services, team, hours and persisted settings", async ({ page }) => {
  await page.goto("/#services")
  const form = dialog(page)
  await button(page, "Добавить услугу").click()
  await form.getByLabel("Название").fill("Демо услуга")
  await form.getByLabel("Стоимость").fill("500")
  await form.getByLabel("Длительность").fill("45")
  await submit(page)
  await page.getByText("Демо услуга").click()
  await form.getByLabel("Доступна для записи").uncheck()
  await submit(page)
  await expect(page.locator(".catalog-item").filter({ hasText: "Демо услуга" })).toContainText(
    "Отключена",
  )
  await page.getByRole("link", { name: "Сотрудники" }).click()
  await button(page, "Добавить сотрудника").click()
  await form.getByLabel("Имя и фамилия").fill("Тест Мастер")
  await form.getByLabel("Телефон").fill("+7 (000) 121-12-12")
  await form.getByLabel("Должность").fill("Барбер")
  await form.getByLabel("Мужская стрижка").check()
  await form.getByLabel("Начало работы").fill("10:00")
  await button(page, "Вт").click()
  await submit(page)
  await page.getByText("Тест Мастер").click()
  await expect(form.getByLabel("Начало работы")).toHaveValue("10:00")
  await form.getByLabel("Должность").fill("Топ-барбер")
  await submit(page)
  await page.getByRole("link", { name: "Настройки" }).click()
  await page.getByLabel("Название организации").fill("Тестовая студия")
  await page.getByLabel("Шаг сетки").selectOption("15")
  await page.getByLabel("Вид по умолчанию").selectOption("week")
  await page.getByLabel("Компактные таблицы").check()
  await button(page, "Сохранить настройки").click()
  await expect(page.locator("header")).toContainText("Тестовая студия")
  await page.reload()
  await page.getByRole("link", { name: "Календарь" }).click()
  await expect(page.locator(".calendar-column")).toHaveCount(7)
  await expect(page.locator(".hours div")).toHaveCount(48)
})

test("Period picker and analytics totals match stored visits", async ({ page }) => {
  await page.goto("/")
  await button(page, "За 30 дней").click()
  await button(page, "За 7 дней").click()
  await button(page, "Динамика выручки").click()
  await button(page, "Активность записей").click()
  await page.getByLabel("Интервал графика").selectOption("7")
  await page.getByRole("link", { name: "Аналитика" }).click()
  const today = businessDate()
  const { bookings } = await state(page)
  const done = bookings.filter(
    (b) => b.status === "completed" && b.date >= addDays(today, -6) && b.date <= today,
  )
  const total = done.reduce((sum, b) => sum + b.price, 0)
  const values = (await page.locator(".metric strong").allTextContents()).map((s) =>
    Number(s.replace(/\D/g, "")),
  )
  expect(values.slice(0, 3)).toEqual([total, done.length, Math.round(total / done.length)])
  await button(page, "За 7 дней").click()
  await page.locator('input[name="from"]').fill(today)
  await page.locator('input[name="to"]').fill(today)
  await button(page, "Применить").click()
  await expect(button(page, "Сегодня")).toBeVisible()
})

test("Demo reset and reseed only in the isolated test database", async ({ page }) => {
  await page.goto("/#settings")
  await button(page, "Демоданные").click()
  await button(page, "Очистить демобазу").click()
  await submit(page)
  await expect(dialog(page)).toHaveCount(0)
  expect((await state(page)).clients).toHaveLength(0)
  await page.getByRole("link", { name: "Обзор" }).click()
  await expect(page.locator(".recent").filter({ hasText: "Последние записи" })).toContainText(
    "Записи не найдены",
  )
  await page.locator(".demo").click()
  await button(page, "Заполнить заново").click()
  await submit(page)
  await expect(page.locator(".recent .booking-row").first()).toBeVisible()
  expect((await state(page)).clients).toHaveLength(186)
})

test("Agenda opens a visit and carries the chosen day into new bookings and the calendar", async ({
  page,
}) => {
  await page.goto("/")
  const agenda = page.locator(".agenda")
  const entry = agenda.locator(".appointment").first()
  const time = await entry.locator("time").innerText()
  await entry.click()
  await expect(dialog(page).locator('input[type="time"]')).toHaveValue(time)
  await page.keyboard.press("Escape")
  const date = addDays(businessDate(), 28)
  for (let i = 0; i < 4; i++) await button(page, "Следующая неделя").click()
  await agenda.getByRole("button", { name: "Добавить запись" }).click()
  await expect(dialog(page).locator('input[type="date"]')).toHaveValue(date)
  await page.keyboard.press("Escape")
  await button(page, "Расписание").click()
  await expect(page.getByLabel("Перейти к дате")).toHaveValue(date)
  await button(page, "День").click()
  const other = page.locator(".date-line [aria-pressed=false]").first()
  const label = await other.locator("b").innerText()
  await other.click()
  await expect(page.locator(".date-line [aria-pressed=true] b")).toHaveText(label)
  await expect(page.getByLabel("Перейти к дате")).not.toHaveValue(date)
})

test("Chart inspection, status shares and revenue from the current database", async ({ page }) => {
  await page.goto("/")
  const { bookings, orders } = await state(page)
  const day = businessDate()
  const rows = bookings.filter((b) => b.date >= addDays(day, -29) && b.date <= day)
  const completed = rows.filter((b) => b.status === "completed")
  const recentOrders = orders.filter((o) => o.created >= addDays(day, -29) && o.created <= day)
  await expect(page.locator(".donut strong")).toHaveText(String(recentOrders.length))
  await page.locator(".mix-key .processing").hover()
  await expect(page.locator(".donut strong")).toHaveText(
    String(recentOrders.filter((o) => o.status === "processing").length),
  )
  const sales = orders
    .filter((o) => o.completed && o.completed >= addDays(day, -29) && o.completed <= day)
    .reduce((total, o) => total + o.price, 0)
  const sum = completed.reduce((acc, b) => acc + b.price, sales)
  expect(Number((await page.locator(".income strong").innerText()).replace(/\D/g, ""))).toBe(sum)
  await page.locator(".breakdown .completed").click()
  await expect(page.locator(".status-total")).toContainText(
    Math.round((100 * completed.length) / rows.length) + "%",
  )
  await button(page, "Динамика выручки").click()
  await button(page, "Активность записей").click()
  await expect(page.locator(".column.hot")).toHaveCount(1)
  const graph = page.locator(".plot")
  await graph.focus()
  await expect(graph.locator(".tooltip div")).toHaveCount(2)
  for (let i = 0; i < 30; i++) await page.keyboard.press("ArrowRight")
  await expect(graph.locator(".tooltip b").first()).toHaveText(
    String(rows.filter((b) => b.date === day).length),
  )
  await page.keyboard.press("ArrowLeft")
  await expect(graph.locator(".tooltip b").first()).toHaveText(
    String(rows.filter((b) => b.date === addDays(day, -1)).length),
  )
  await page.locator(".metric-sales .hero-label").click()
  await expect(page.locator(".page-finance .plot")).toHaveCount(1)
})

test("Booking shortcuts, client segments and visit history drawer", async ({ page }) => {
  await page.goto("/#bookings")
  await button(page, "Ближайшие 7 дней").click()
  const dates = page.locator(".filters input[type=date]")
  await expect(dates.first()).toHaveValue(businessDate())
  await expect(dates.last()).toHaveValue(addDays(businessDate(), 6))
  await button(page, "Сбросить").click()
  await expect(dates.first()).toHaveValue("")
  await page.getByRole("link", { name: "Клиенты" }).click()
  await page.getByRole("button", { name: /^Без визитов/ }).click()
  await expect(page.locator("button .visit-count").first()).toHaveText("0")
  await page.getByRole("button", { name: /^Повторные/ }).click()
  await page.locator("button.client-row").first().click()
  await expect(dialog(page)).toHaveClass(/drawer/)
  await expect(dialog(page).locator(".history").nth(1)).toBeVisible()
  await page.keyboard.press("Escape")
  await button(page, "Уведомления").click()
  await expect(dialog(page).locator(".event").first()).toBeVisible()
})

test("Mobile touch controls and reduced motion", async ({ browser, baseURL }) => {
  const page = await browser.newPage({
    baseURL,
    locale: "ru-RU",
    hasTouch: true,
    viewport: { width: 320, height: 780 },
    reducedMotion: "reduce",
  })
  try {
    await page.goto("/")
    await expect(page.locator(".series-line")).toHaveCSS("animation-name", "none")
    await page.locator(".chart-name").tap()
    const menu = page.locator(".chart .menu")
    await expect(menu).toBeVisible()
    expect(await menu.evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight)).toBe(true)
    await page.keyboard.press("Escape")
    await expect(page.locator(".chart-name")).toBeFocused()
    await button(page, "Столбцы").tap()
    await expect(page.locator(".plot .column").first()).toBeVisible()
    await button(page, "Линия").tap()
    await page.locator(".plot").tap()
    await expect(page.locator(".tooltip")).toBeVisible()
    await page.locator(".breakdown .pending").tap()
    await expect(page.locator(".status-total")).toContainText("Ожидают")
    await page.locator(".period").tap()
    await page.locator(".period-menu").getByRole("button", { name: "За 7 дней" }).tap()
    const amount = page.locator(".income strong")
    await expect(amount).toHaveText((await amount.getAttribute("aria-label"))!)
    await button(page, "Демо").tap()
    await expect(dialog(page)).toContainText("Демонстрационные данные")
    await expect(dialog(page)).toHaveCSS("animation-name", "none")
  } finally {
    await page.close()
  }
})

for (const width of [320, 360, 390, 768, 1024, 1440, 1920]) {
  test("Sections and responsive layout at " + width, async ({ page }) => {
    test.slow() // Ten routes, including a cold start of the entire application.
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(error.message))
    page.on("console", (msg) => {
      if (msg.type() === "error" || msg.type() === "warning") errors.push(msg.text())
    })
    await page.setViewportSize({ width, height: 820 })
    for (const section of [
      "dashboard",
      "orders",
      "finance",
      "bookings",
      "clients",
      "services",
      "employees",
      "calendar",
      "analytics",
      "settings",
    ]) {
      await page.goto("/#" + section)
      await expect(page.locator("main.page-" + section + " h1")).toBeVisible({ timeout: 15000 })
      await expect(page.locator("nav a[aria-current]")).toHaveAttribute("href", "#" + section)
      await page.evaluate(async () => {
        await document.fonts.ready
        await new Promise(requestAnimationFrame)
      })
      expect(
        await page
          .locator(".heading .btn")
          .evaluateAll((els) => els.every((el) => el.scrollWidth <= el.clientWidth + 1)),
        section,
      ).toBe(true)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        section,
      ).toBeLessThanOrEqual(width)
    }
    if (width <= 768) {
      await button(page, "Открыть меню").click()
      await page.getByRole("link", { name: "Обзор" }).click()
      await button(page, "Новая запись").click()
      await expect(dialog(page)).toBeVisible()
      expect(await dialog(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
    }
    expect(errors).toEqual([])
  })
}

test("Mobile order workflow, dates, sort, search and reversing completed revenue", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/#orders")
  const orderName = "Набор для автотеста"
  await button(page, "Новый заказ").click()
  const form = dialog(page)
  const find = form.getByPlaceholder("Найти по имени или телефону")
  await find.fill((await state(page)).clients[0].name)
  await find.press("Enter")
  await form.getByLabel("Название заказа").fill(orderName)
  await form.getByLabel("Сумма, ₽").fill("7300")
  expect(await form.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  await submit(page)
  await expect(form).toHaveCount(0)
  await page.reload()
  await page.getByLabel("Сортировка заказов").selectOption("price")
  await page.getByLabel("Статус заказа").selectOption("new")
  await page.getByPlaceholder("Заказ, клиент или телефон").fill(orderName)
  const result = page.locator("button.order-line").filter({ hasText: orderName })
  await result.click()
  await form.getByLabel("Статус заказа").selectOption("completed")
  await expect(form.getByLabel("Дата выполнения")).toHaveValue(businessDate())
  await submit(page)
  await expect(result).toHaveCount(0)
  await page.goto("/#finance")
  const search = page.getByPlaceholder("Операция, категория или клиент")
  await search.fill(orderName)
  const movement = page.locator("button.cash-line")
  await expect(movement).toHaveCount(1)
  await movement.click()
  await form.getByLabel("Статус заказа").selectOption("processing")
  await submit(page)
  await expect(form).toContainText("вычтена из выручки")
  await submit(page)
  await expect(movement).toHaveCount(0)
  const saved = (await state(page)).orders.find((o) => o.title === orderName)
  expect(saved?.status).toBe("processing")
  expect(saved?.completed).toBeNull()
})

test("Expenses change profit and can be found, edited and deleted with confirmation", async ({
  page,
}) => {
  await page.goto("/#finance")
  const profit = page.locator(".metric-profit strong")
  const balance = async () => Number((await profit.getAttribute("aria-label"))!.replace(/[^\d-]/g, ""))
  const initial = await balance()
  await button(page, "Новая операция").click()
  const form = dialog(page)
  await form.getByLabel("Назначение").fill("Расход для проверки")
  await form.getByLabel("Категория").fill("Доставка")
  await form.getByLabel("Сумма, ₽").fill("290")
  await submit(page)
  await expect.poll(balance).toBe(initial - 290)
  await page.reload()
  await page.getByLabel("Тип операции").selectOption("expense")
  await page.getByPlaceholder("Операция, категория или клиент").fill("Расход для проверки")
  const row = page.locator("button.cash-line")
  await row.click()
  await form.getByLabel("Сумма, ₽").fill("425")
  await submit(page)
  await expect.poll(balance).toBe(initial - 425)
  await row.click()
  await button(page, "Удалить").click()
  await expect(form).toContainText("Удалить операцию?")
  await submit(page)
  await expect.poll(balance).toBe(initial)
  await expect(row).toHaveCount(0)
})

test("Profile and notification preferences persist, client status filters work", async ({ page }) => {
  await page.goto("/#settings")
  await page.getByLabel("Имя владельца").fill("Мария Тестова")
  await page.getByLabel("Новые и задержанные заказы").uncheck()
  await button(page, "Сохранить настройки").click()
  await expect(page.locator("header")).toContainText("Мария Тестова")
  await page.reload()
  await expect(page.getByLabel("Новые и задержанные заказы")).not.toBeChecked()
  await button(page, "Уведомления").click()
  await expect(dialog(page).locator(".attention")).not.toContainText("Новый заказ")
  await page.keyboard.press("Escape")
  await page.getByRole("link", { name: "Клиенты" }).click()
  await page.getByLabel("Статус клиента").selectOption("vip")
  const clients = page.locator("button.client-row")
  await expect(clients.first()).toContainText("VIP")
  await clients.first().click()
  await button(page, "Изменить").click()
  await dialog(page).getByLabel("Статус клиента").selectOption("regular")
  await submit(page)
  await expect(dialog(page)).toContainText("Постоянный")
})
