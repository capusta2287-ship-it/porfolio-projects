import { test } from "node:test"
import assert from "node:assert/strict"
import { once } from "node:events"
import { mkdtempSync, rmSync } from "node:fs"
import { join } from "node:path"
import { appFor } from "../server/app.ts"
import { connect, change, loadData } from "../server/database.ts"
import {
  dayIndex,
  addDays,
  businessDate,
  scheduleIssue,
  type Data,
  type BookingInput,
} from "../shared/model.ts"
import { series, summary, previous } from "../shared/stats.ts"
import { financials, financialSeries, ledger } from "../shared/finance.ts"

async function setup() {
  const db = connect(":memory:")
  const server = appFor(db).listen(0, "127.0.0.1")
  await once(server, "listening")
  const address = server.address()
  if (typeof address !== "object" || !address) throw new Error()
  const url = "http://127.0.0.1:" + address.port + "/api/"
  let data: Data = (await fetch(url + "data").then((r) => r.json())) as Data
  async function send(
    path: string,
    body: unknown,
    status = 200,
    method = path.includes("/") || path === "settings" ? "PUT" : "POST",
    revision = data.revision,
  ) {
    const res = await fetch(url + path, {
      method,
      headers: { "Content-Type": "application/json", "X-Forma": "1", "If-Match": String(revision) },
      body: JSON.stringify(body),
    })
    const value = (await res.json()) as Data & { error?: string }
    assert.equal(res.status, status, method + " " + path + " " + value.error)
    if (res.ok) data = value
    return value
  }
  return {
    get data() {
      return data
    },
    url,
    send,
    close() {
      server.close()
      db.close()
    },
  }
}
const contact = {
  name: "Тест Клиент",
  phone: "+7 (000) 100-00-07",
  email: "test@example.com",
  notes: "первый визит",
}

test("Strict JSON, input validation, IDs and optimistic concurrency", async (t) => {
  const app = await setup()
  t.after(app.close)
  const { send, url } = app
  assert.equal((await fetch(url + "clients", { method: "POST", body: "{}" })).status, 403)
  assert.equal((await fetch(url + "data?unexpected=1")).status, 400)
  assert.equal(
    (
      await fetch(url + "clients", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forma": "1" },
        body: "{",
      })
    ).status,
    400,
  )
  await send("clients", { ...contact, name: " " }, 400)
  await send("clients", { ...contact, phone: "abc" }, 400)
  await send("clients", { ...contact, admin: true }, 400)
  await send("services/1", {}, 405, "DELETE")
  await send("clients/99999", contact, 404)
  await send("settings", { ...app.data.settings, open: "22:00" }, 400)
  const version = app.data.revision
  await send("clients", contact)
  await send("clients", { ...contact, phone: "80001000007" }, 409)
  await send("clients", { ...contact, phone: "70001000008" }, 412, "POST", version)
  assert.equal(app.data.revision, version + 1)
  assert.equal(app.data.clients[0].notes, contact.notes)
  await send("clients/" + app.data.clients[0].id, { ...contact, name: "Новое Имя" })
  assert.equal(app.data.clients[0].name, "Новое Имя")
})

test("All seed visits fit shifts and don't overlap", () => {
  const db = connect(":memory:")
  const data = loadData(db)
  for (const b of data.bookings) {
    const e = data.employees.find((e) => e.id === b.employeeId)!
    assert(e.services.includes(b.serviceId))
    assert.equal(scheduleIssue(data, e, { ...b, clientId: b.clientId! }, b.duration, b.id), undefined)
  }
  db.close()
})
function sample(data: Data): BookingInput {
  const employee = data.employees[0]
  let date = addDays(businessDate(), -100)
  while (!employee.days.includes(dayIndex(date))) date = addDays(date, -1)
  return {
    date,
    time: "10:00",
    employeeId: employee.id,
    serviceId: employee.services[0],
    clientId: data.clients.at(-1)!.id,
    status: "confirmed",
  }
}
test("Conflicts for staff and clients, boundaries, cancellation and rebooking", async (t) => {
  const app = await setup()
  t.after(app.close)
  const { send, data } = app
  const b = sample(data)
  const another = data.employees.find((e) => e.id !== b.employeeId && e.days.includes(dayIndex(b.date)))!
  await send("bookings", { ...b, date: "2025-02-29" }, 400)
  await send("bookings", { ...b, status: "unexpected" }, 400)
  await send("bookings", { ...b, time: "08:45" }, 409)
  await send("bookings", { ...b, time: "20:30" }, 409)
  await send("bookings", { ...b, time: "25:30" }, 400)
  await send("bookings", { ...b, serviceId: 999 }, 404)
  await send("bookings", { ...b, date: addDays(businessDate(), 30), status: "completed" }, 400)
  await send("bookings", { ...b, status: "pending" })
  const id = app.data.bookings[0].id
  const other = { ...b, clientId: data.clients.at(-2)!.id }
  await send("bookings", { ...other, time: "09:45" }, 409)
  await send("bookings", { ...b, employeeId: another.id, time: "10:59" }, 409)
  await send("bookings/" + id, b)
  await send("bookings", { ...other, time: "11:00" })
  await send("bookings/" + id, { ...b, time: "10:30" }, 409)
  await send("bookings/" + id, { ...b, status: "cancelled" })
  await send("bookings", other)
  await send("bookings/" + id, b, 409)
  await send("settings", { ...data.settings, days: [(dayIndex(b.date) + 1) % 7] })
  await send("bookings", { ...b, time: "12:00" }, 409)
})

test("Revenue snapshots, service changes and anonymized history", async (t) => {
  const app = await setup()
  t.after(app.close)
  const { send, data } = app
  const b = sample(data)
  const period = { from: b.date, to: b.date }
  await send("bookings", { ...b, status: "completed" })
  const old = data.services[0]
  const service = { name: old.name, price: 5000, description: "", duration: 30, active: true }
  await send("services/" + old.id, service)
  await send("bookings", { ...b, time: "11:00", status: "completed" })
  await send("bookings", { ...b, time: "12:00" })
  await send("bookings", { ...b, time: "13:00", status: "cancelled" })
  await send("services/" + old.id, { ...service, active: false })
  await send("bookings", { ...b, time: "15:00" }, 400)
  const before = summary(app.data, period)
  assert.equal(before.count, 4)
  assert.equal(before.revenue, old.price + 5000)
  assert.equal(before.done, 2)
  assert.equal(before.cancelled, 1)
  assert.equal(before.average, 3600)
  assert.equal(summary(app.data, previous(period)).revenue, 0)
  assert.equal(series(app.data, period, 1)[0].revenue, 7200)
  await send("clients/" + b.clientId, {}, 200, "DELETE")
  const after = summary(app.data, period)
  assert.equal(after.revenue, before.revenue)
  assert.equal(after.cancelled, 2)
  assert(after.bookings.every((v) => v.clientId === null))
  assert(!app.data.events.some((e) => e.clientId === b.clientId))
})

test("A cleared file stays empty on restart, custom services and shifts persist, demo can be restored", () => {
  const dir = mkdtempSync("data-test-")
  const file = join(dir, "test.sqlite")
  try {
    let db = connect(file)
    const write = (r: string, v: unknown, id?: number) => change(db, loadData(db).revision, r, v, id)
    assert.throws(() => write("demo", { action: "clear" }))
    write("demo", { action: "clear", confirm: true })
    db.close()
    db = connect(file)
    assert.equal(loadData(db).clients.length, 0)
    const serviceId = write("services", {
      name: "Стрижка",
      price: 1250,
      duration: 45,
      active: true,
      description: "",
    }).services[0].id
    const employee = {
      name: contact.name,
      phone: contact.phone,
      email: "",
      role: "Мастер",
      days: [0, 1],
      open: "11:00",
      close: "14:00",
      services: [serviceId],
    }
    write("employees", employee)
    const data = write("clients", contact)
    const b = sample(data)
    assert.throws(() => write("bookings", b), /Сотрудник не работает/)
    write("employees", { ...employee, services: [] }, b.employeeId)
    assert.throws(() => write("bookings", { ...b, time: "11:00" }), /не оказывает/)
    write("employees", employee, b.employeeId)
    write("bookings", { ...b, time: "11:00" })
    db.close()
    db = connect(file)
    assert.equal(loadData(db).bookings[0].price, 1250)
    const demo = write("demo", { action: "seed", confirm: true })
    assert.equal(demo.clients.length, 186)
    assert(demo.bookings.length > 800)
    db.close()
  } finally {
    rmSync(dir, { recursive: true })
  }
})

test("Only fulfilled orders contribute to sales, on completion day, exactly once", async (t) => {
  const app = await setup()
  t.after(app.close)
  const { send } = app
  await send("demo", { action: "clear", confirm: true })
  await send("clients", { ...contact, status: "vip" })
  const clientId = app.data.clients[0].id
  assert.equal(app.data.clients[0].status, "vip")
  const to = businessDate(),
    from = addDays(to, -1)
  const order = {
    clientId,
    price: 3400,
    title: "Набор",
    created: from,
    completed: null,
    status: "processing",
    notes: "Упаковать",
  }
  const done = { ...order, completed: to, status: "completed" }
  await send("orders", { ...order, status: "unknown" }, 400)
  await send("orders", { ...order, clientId: 99999 }, 404)
  await send("orders", { ...order, status: "completed" }, 400)
  await send("orders", { ...done, created: addDays(to, 1) }, 400)
  await send("orders", { ...done, completed: addDays(to, 1) }, 400)
  await send("orders", { ...done, completed: addDays(from, -1) }, 400)
  await send("orders", { ...order, completed: to }, 400)
  await send("orders", order)
  const id = app.data.orders[0].id
  const path = "orders/" + id
  const total = () => financials(app.data, { from, to })
  assert.equal(total().sales, 0)
  await send(path, done)
  assert.deepEqual(
    financialSeries(app.data, { from, to }, 1).map((v) => [v.orders, v.sales]),
    [
      [1, 0],
      [0, 3400],
    ],
  )
  await send(path, { ...done, price: 4700 })
  assert.equal(total().profit, 4700)
  await send(path, order)
  assert.equal(total().sales, 0)
  await send(path, done)
  await send("orders", order)
  await send("clients/" + clientId, {}, 200, "DELETE")
  assert.equal(total().sales, 3400)
  assert.equal(app.data.orders[0].status, "cancelled")
  assert.ok(app.data.orders.every((o) => o.clientId === null && !o.notes))
  await send(path, order, 400)
  assert.ok(!JSON.stringify(app.data.events).includes(contact.name))
})

test("Manual income and costs affect the ledger, not sales, and support corrections", async (t) => {
  const app = await setup()
  t.after(app.close)
  const { send } = app
  await send("demo", { action: "clear", confirm: true })
  const date = businessDate(),
    period = { from: date, to: date }
  const total = () => financials(app.data, period)
  const cost = { type: "expense", amount: 1100, title: "Крем", category: "Материалы", date }
  for (const amount of [-1, 0, 1.1, 10000001, "1200"]) await send("entries", { ...cost, amount }, 400)
  await send("entries", { ...cost, date: addDays(date, 1) }, 400)
  await send("entries", cost)
  const path = "entries/" + app.data.entries[0].id
  assert.equal(total().profit, -1100)
  await send("entries", { ...cost, type: "income", title: "Сдача места", amount: 1500 })
  await send(path, { ...cost, amount: 900 })
  assert.deepEqual(total(), {
    date,
    income: 1500,
    expenses: 900,
    profit: 600,
    visits: 0,
    sales: 0,
    orderSales: 0,
    orders: 0,
  })
  assert.equal(ledger(app.data, period).length, 2)
  await send(path, {}, 412, "DELETE", app.data.revision - 1)
  await send(path, { amount: 900 }, 400, "DELETE")
  await send(path, {}, 200, "DELETE")
  assert.equal(total().profit, 1500)
  assert.equal(total().expenses, 0)
})

test("Old edited databases migrate once and retain profile, contacts, visits and settings", () => {
  const dir = mkdtempSync("data-test-")
  const file = join(dir, "database.sqlite")
  let db = connect(file)
  try {
    const { revision } = loadData(db)
    const prior = change(db, revision, "clients", contact)
    db.exec(
      "DROP TABLE orders; DROP TABLE entries; ALTER TABLE clients DROP COLUMN status; UPDATE config SET settings=json_remove(settings,'$.owner','$.notifyOrders')",
    )
    db.close()
    db = connect(file)
    const data = loadData(db)
    assert.equal(data.clients[0].notes, contact.notes)
    assert.deepEqual(data.bookings, prior.bookings)
    assert.deepEqual(data.settings, prior.settings)
    assert.equal(data.orders.length, 0)
    assert.equal(data.entries.length, 0)
    const settings = { ...data.settings, owner: "Имя владельца", notifyOrders: false }
    const saved = change(db, data.revision, "settings", settings)
    db.close()
    db = connect(file)
    assert.deepEqual(loadData(db), saved)
  } finally {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
