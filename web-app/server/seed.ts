import type { DatabaseSync } from "node:sqlite"
import {
  businessDate,
  businessTime,
  addDays,
  clock,
  dayIndex,
  digits,
  asMinutes,
  type Status,
} from "../shared/model.ts"

const catalog: [string, string, number, number][] = [
  ["Мужская стрижка", "Консультация, мытьё головы, стрижка и укладка.", 2200, 60],
  ["Стрижка и борода", "Стрижка с оформлением бороды и усов.", 3400, 90],
  ["Оформление бороды", "Моделирование формы, окантовка и уход.", 1400, 30],
  ["Стрижка машинкой", "Стрижка под одну или две насадки.", 1200, 30],
  ["Королевское бритьё", "Горячее полотенце, бритьё и уход за кожей.", 1800, 45],
  ["Детская стрижка", "Стрижка и укладка для гостей до 12 лет.", 1600, 45],
  ["Камуфляж седины", "Мягкое тонирование и выравнивание оттенка.", 1900, 60],
  ["Укладка", "Подбор средства и укладка по форме стрижки.", 800, 30],
]
const team: [string, string, number[], number[]][] = [
  ["Никита Орлов", "Топ-барбер", [0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 4, 5, 6]],
  ["Кирилл Белов", "Барбер", [0, 1, 2, 3, 5, 7], [0, 2, 3, 4, 5, 6]],
  ["Алина Соколова", "Старший барбер", [0, 1, 2, 3, 4, 6, 7], [0, 1, 2, 3, 4, 5]],
  ["Марк Лебедев", "Барбер", [0, 1, 2, 3, 4, 5, 7], [1, 2, 3, 4, 5, 6]],
]
const first =
  "Артём Дмитрий Роман Максим Даниил Иван Глеб Сергей Матвей Андрей Илья Виктор Егор Антон Владислав Павел Алексей Михаил Тимур Денис Олег Фёдор Савелий Арсений Константин Вадим Захар Виталий Борис Руслан".split(
    " ",
  )
const last =
  "Морозов Ковалёв Кузнецов Громов Зайцев Титов Смирнов Волков Данилов Васильев Шаров Власов Новиков Егоров Фролов Жуков Николаев Макаров Попов Романов Гусев Сидоров Комаров Котов Петров Мельников".split(
    " ",
  )
const phone = (i: number) =>
  "+7 (000) 000-" + String(Math.floor(i / 100)).padStart(2, "0") + "-" + String(i % 100).padStart(2, "0")

export function seed(db: DatabaseSync) {
  const now = Date.now(),
    today = businessDate(now),
    minute = asMinutes(businessTime(now))
  const services = catalog.map((s) =>
    Number(
      db
        .prepare("INSERT INTO services(name,description,price,duration,active) VALUES(?,?,?,?,1)")
        .run(...s).lastInsertRowid,
    ),
  )
  const employees = team.map(([name, role, skills, days], i) => {
    const id = Number(
      db
        .prepare("INSERT INTO employees(name,phone,email,role,open,close,days) VALUES(?,?,?,?,?,?,?)")
        .run(
          name,
          phone(i + 1),
          "barber" + i + "@example.com",
          role,
          "09:00",
          "21:00",
          JSON.stringify(days),
        ).lastInsertRowid,
    )
    for (const sid of skills) db.prepare("INSERT INTO skills VALUES(?,?)").run(id, services[sid])
    return id
  })
  const signups = [
    29, 28, 26, 26, 25, 24, 24, 22, 21, 21, 21, 20, 19, 17, 17, 16, 15, 14, 14, 13, 13, 12, 11, 10, 9, 9,
    9, 8, 7, 6, 5, 4, 4, 4, 3, 2, 2, 1, 0,
  ]
  const clients = Array.from({ length: 186 }, (_, i) => {
    const name = first[i % first.length] + " " + last[(i * 7 + Math.floor(i / 30)) % last.length]
    const created = addDays(today, i < 120 ? -220 + i : i < 147 ? -60 + i - 120 : -signups[i - 147])
    const tel = phone(i + 100)
    const notes = [
      "Предпочитает утренние визиты.",
      "Укладка матовой пастой. Длину сверху сохранять.",
      "",
      "Перед визитом удобнее напомнить по телефону.",
      "Обычно выбирает выходные дни.",
    ][i % 5]
    const id = Number(
      db
        .prepare("INSERT INTO clients(name,phone,phoneKey,email,notes,created) VALUES(?,?,?,?,?,?)")
        .run(name, tel, digits(tel), "client" + i + "@example.com", notes, created).lastInsertRowid,
    )
    return { id, name, created }
  })
  const insert = db.prepare(
    "INSERT INTO bookings(clientId,employeeId,serviceId,date,time,status,serviceName,price,duration,created) VALUES(?,?,?,?,?,?,?,?,?,?)",
  )
  // Fixed patterns give a repeatable, conflict-free spread of visits across shifts.
  const volumes = [
    8, 10, 9, 7, 10, 14, 12, 10, 9, 12, 14, 10, 8, 7, 11, 13, 16, 14, 12, 10, 12, 11, 14, 16, 13, 12, 14,
    16, 15, 12,
  ]
  let ref = 0
  const recent: {
    c: (typeof clients)[number]
    serviceName: string
    status: Status
    id: number | bigint
  }[] = []
  for (let d = -89; d <= 10; d++) {
    const date = addDays(today, d)
    const roster = team.map((_, i) => i).filter((i) => team[i][3].includes(dayIndex(date)))
    const length = d > 0 ? Math.max(3, 12 - d) : d < -29 ? volumes[(d + 93) % 30] - 3 : volumes[d + 29]
    const pool = clients.filter((c) => c.created <= date)
    const used = new Set<number>()
    for (let i = 0; i < length; i++) {
      const j = roster[(i + date.charCodeAt(9)) % roster.length],
        skills = team[j][2]
      const count = Math.ceil((length - (i % roster.length)) / roster.length)
      const interval = Math.min(180, Math.floor(600 / Math.max(1, count - 1) / 15) * 15)
      const start = 540 + Math.floor(i / roster.length) * interval + (j % 3) * 15
      const s = i % 4 === 0 ? 0 : skills[(ref * 7 + i * 2 + 19) % skills.length]
      const [serviceName, , price, duration] = catalog[s]
      let k = (ref * 43 + 17) % pool.length
      while (used.has(k)) k = (k + 1) % pool.length
      used.add(k)
      const c = pool[k]
      const finished = d < 0 || (d === 0 && minute >= start + duration)
      const status: Status =
        ref % 13 === 0
          ? "cancelled"
          : finished && (d < -6 || ref % 5 < 3)
            ? "completed"
            : ref % 3 === 0
              ? "pending"
              : "confirmed"
      const created =
        Math.min(
          now - 3600000,
          Date.parse(date + "T" + clock(start) + ":00+03:00") - Math.max(1, d + 1) * 86400000,
        ) -
        ((ref * 71) % 480) * 60000
      const id = insert.run(
        c.id,
        employees[j],
        services[s],
        date,
        clock(start),
        status,
        serviceName,
        price,
        duration,
        created,
      ).lastInsertRowid
      if (d >= -2 && d <= 2) recent.push({ c, serviceName, status, id })
      ref++
    }
  }
  const event = db.prepare("INSERT INTO events(kind,title,detail,at,clientId) VALUES(?,?,?,?,?)")
  const newClient = clients.at(-1)!
  event.run("services", "Услуга обновлена", catalog[2][0], now - 220 * 60000, null)
  event.run("employees", "График изменён", team[1][0], now - 158 * 60000, null)
  const done = db
    .prepare(
      "SELECT clientId,serviceName FROM bookings WHERE status='completed' ORDER BY date DESC,time DESC LIMIT 1",
    )
    .get()!
  const visitor = clients.find((c) => c.id === done.clientId)!
  event.run(
    "completed",
    "Визит завершён",
    visitor.name + " · " + done.serviceName,
    now - 97 * 60000,
    visitor.id,
  )
  const lastFew = ["confirmed", "pending", "completed", "cancelled", "confirmed"] as const
  lastFew.forEach((status, i) => {
    const index = recent.findLastIndex((r) => r.status === status)
    const [b] = recent.splice(index, 1)
    db.prepare("UPDATE bookings SET created=? WHERE id=?").run(
      now - [4, 24, 80, 150, 210][i] * 60000,
      b.id,
    )
    if (i === 3)
      event.run(
        "cancelled",
        "Запись отменена",
        b.c.name + " · " + b.serviceName,
        now - 48 * 60000,
        b.c.id,
      )
  })
  event.run("clients", "Новый клиент", newClient.name, now - 12 * 60000, newClient.id)
  const latest = db
    .prepare("SELECT clientId,serviceName FROM bookings ORDER BY created DESC LIMIT 1")
    .get()!
  event.run(
    "bookings",
    "Новая запись",
    clients.find((c) => c.id === latest.clientId)!.name + " · " + latest.serviceName,
    now - 4 * 60000,
    latest.clientId,
  )
  seedTrade(db)
}

// Product orders are independent of chair time. Demo figures are generated once.
export function seedTrade(db: DatabaseSync) {
  const today = businessDate()
  const clients = db.prepare("SELECT id,created FROM clients ORDER BY id").all()
  if (!clients.length) return
  const products: [string, number][] = [
    ["Матовая паста для волос", 1450],
    ["Набор для ухода за бородой", 3600],
    ["Подарочный сертификат", 5000],
    ["Масло для бороды", 1250],
    ["Шампунь для волос", 1800],
    ["Глина для укладки", 1600],
    ["Набор для бритья", 4200],
    ["Спрей с морской солью", 1350],
    ["Бальзам после бритья", 2100],
  ]
  const order = db.prepare(
    "INSERT INTO orders(clientId,title,price,status,created,completed,notes) VALUES(?,?,?,?,?,?,'')",
  )
  const entry = db.prepare(
    "INSERT INTO entries(type,title,category,amount,date) VALUES('expense',?,?,?,?)",
  )
  for (let d = 89; d >= 0; d--) {
    const day = addDays(today, -d)
    const pool = clients.filter((c) => String(c.created) <= day)
    const n = 2 + ((d * 5 + Math.floor(d / 4)) % 4) + (d < 30 ? 1 : 0)
    for (let i = 0; i < n && pool.length; i++) {
      const [title, price] = products[(d * 5 + i * 7) % products.length]
      const client = pool[(d * 11 + i * 23 + 19) % pool.length]
      const pick = (d * 13 + i * 7) % 17
      const status =
        pick === 2
          ? "cancelled"
          : d < 5 && pick % 3 === 0
            ? "new"
            : d < 12 && pick % 4 === 1
              ? "processing"
              : "completed"
      order.run(
        client.id,
        title,
        price,
        status,
        day,
        status === "completed" ? addDays(day, Math.min(d, pick % 3)) : null,
      )
    }
    if (d % 7 === 5) entry.run("Выплаты команде", "Оплата труда", 58000 + (d % 5) * 2800, day)
    if (d % 30 === 22) entry.run("Аренда студии", "Аренда", 95000, day)
    if (d % 5 === 1) entry.run("Косметика и расходники", "Материалы", 8700 + (d % 8) * 850, day)
    if (d % 4 === 0) entry.run("Продвижение студии", "Маркетинг", 2500 + (d % 9) * 200, day)
    if (d % 3 === 0) entry.run("Стирка полотенец", "Обслуживание", 1450, day)
  }
  db.exec(
    "UPDATE clients SET status=CASE WHEN id%17=0 THEN 'vip' WHEN id%13=0 THEN 'inactive' ELSE 'regular' END WHERE id IN (SELECT clientId FROM bookings WHERE status='completed' GROUP BY clientId HAVING COUNT(*)>=2)",
  )
}
