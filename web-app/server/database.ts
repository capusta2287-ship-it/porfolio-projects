import { DatabaseSync } from "node:sqlite"
import { mkdirSync } from "node:fs"
import { dirname } from "node:path"
import {
  type Data,
  type Settings,
  type EventItem,
  type BookingInput,
  type Employee,
  type Service,
  businessDate,
  businessTime,
  scheduleIssue,
  digits,
  preferences,
  orderStates,
} from "../shared/model.ts"
import {
  bookingSchema,
  clientSchema,
  employeeSchema,
  serviceSchema,
  settingsSchema,
  demoSchema,
  orderSchema,
  entrySchema,
  Problem,
} from "./validation.ts"
import { seed, seedTrade } from "./seed.ts"

const defaults: Settings = {
  ...preferences,
  name: "FORMA Barbershop",
  phone: "+7 (000) 555-20-20",
  email: "studio@example.com",
  address: "Демо-город, ул. Садовая, 12",
  open: "09:00",
  close: "21:00",
  days: [0, 1, 2, 3, 4, 5, 6],
  step: 30,
  view: "day",
  compact: false,
}

export function connect(file: string) {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true })
  const db = new DatabaseSync(file, { timeout: 5000 })
  db.exec(`
 PRAGMA foreign_keys=ON;
 PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS config(id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, settings TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS clients(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT NOT NULL, phoneKey TEXT UNIQUE NOT NULL, email TEXT NOT NULL, notes TEXT NOT NULL, created TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS services(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, description TEXT NOT NULL, price INTEGER NOT NULL CHECK(price>=0), duration INTEGER NOT NULL CHECK(duration>0), active INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS employees(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL, role TEXT NOT NULL, open TEXT NOT NULL, close TEXT NOT NULL, days TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS skills(employeeId INTEGER REFERENCES employees(id),serviceId INTEGER REFERENCES services(id),PRIMARY KEY(employeeId,serviceId));
 CREATE TABLE IF NOT EXISTS bookings(id INTEGER PRIMARY KEY AUTOINCREMENT,clientId INTEGER REFERENCES clients(id) ON DELETE SET NULL,employeeId INTEGER NOT NULL REFERENCES employees(id),serviceId INTEGER NOT NULL REFERENCES services(id),date TEXT NOT NULL,time TEXT NOT NULL,status TEXT CHECK(status IN ('pending','confirmed','completed','cancelled')) NOT NULL,serviceName TEXT NOT NULL,price INTEGER NOT NULL,duration INTEGER NOT NULL,created INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS booking_date ON bookings(date,time);
 CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT,kind TEXT NOT NULL,title TEXT NOT NULL,detail TEXT NOT NULL,at INTEGER NOT NULL,clientId INTEGER REFERENCES clients(id) ON DELETE CASCADE);
 `)
  transaction(db, () => {
    const legacy = !db.prepare("SELECT 1 FROM pragma_table_info('clients') WHERE name='status'").get()
    if (legacy)
      db.exec(
        "ALTER TABLE clients ADD COLUMN status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','regular','vip','inactive'))",
      )
    db.exec(`
      CREATE TABLE IF NOT EXISTS orders(
        id INTEGER PRIMARY KEY AUTOINCREMENT, clientId INTEGER REFERENCES clients(id) ON DELETE SET NULL,
        title TEXT NOT NULL,price INTEGER NOT NULL CHECK(price>0),
        status TEXT NOT NULL CHECK(status IN ('new','processing','completed','cancelled')),
        created TEXT NOT NULL, completed TEXT, notes TEXT NOT NULL,
        CHECK((status='completed' AND completed IS NOT NULL AND completed>=created) OR (status!='completed' AND completed IS NULL))
      );
      CREATE INDEX IF NOT EXISTS orders_date ON orders(created);
      CREATE TABLE IF NOT EXISTS entries(
        id INTEGER PRIMARY KEY AUTOINCREMENT,type TEXT NOT NULL CHECK(type IN ('income','expense')),
        title TEXT NOT NULL,category TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount>0),date TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS entries_date ON entries(date);
    `)
    const config = db.prepare("SELECT revision FROM config").get()
    if (!config) {
      db.prepare("INSERT INTO config VALUES(1,1,?)").run(JSON.stringify(defaults))
      seed(db)
    } else if (legacy) {
      // Only expand an untouched sample. Edited databases gain empty tables.
      if (
        config.revision === 1 &&
        db.prepare("SELECT count(*) n FROM clients WHERE email LIKE 'client%@example.com'").get()?.n ===
          186
      )
        seedTrade(db)
      db.exec("UPDATE config SET revision=revision+1")
    }
  })
  return db
}
export function transaction<T>(db: DatabaseSync, fn: () => T) {
  db.exec("BEGIN IMMEDIATE")
  try {
    const result = fn()
    db.exec("COMMIT")
    return result
  } catch (e) {
    db.exec("ROLLBACK")
    throw e
  }
}
export function loadData(db: DatabaseSync): Data {
  const config = db.prepare("SELECT * FROM config").get()!
  return {
    revision: Number(config.revision),
    settings: { ...preferences, ...JSON.parse(String(config.settings)) },
    orders: db.prepare("SELECT * FROM orders ORDER BY created DESC,id DESC").all() as Data["orders"],
    entries: db.prepare("SELECT * FROM entries ORDER BY date DESC,id DESC").all() as Data["entries"],
    clients: db
      .prepare("SELECT id,name,email,phone,notes,created,status FROM clients ORDER BY id DESC")
      .all() as Data["clients"],
    services: db
      .prepare("SELECT * FROM services ORDER BY id")
      .all()
      .map((row) => ({ ...row, active: !!row.active })) as Service[],
    employees: db
      .prepare(
        "SELECT *, (SELECT json_group_array(serviceId) FROM skills WHERE employeeId=employees.id) services FROM employees ORDER BY id",
      )
      .all()
      .map((row) => ({
        ...row,
        days: JSON.parse(String(row.days)),
        services: JSON.parse(String(row.services)),
      })) as Employee[],
    bookings: db
      .prepare("SELECT * FROM bookings ORDER BY created DESC,id DESC")
      .all() as Data["bookings"],
    events: db.prepare("SELECT * FROM events ORDER BY id DESC LIMIT 100").all() as EventItem[],
  }
}
function find<T extends { id: number }>(rows: T[], id: number) {
  const item = rows.find((x) => x.id === id)
  if (!item) throw new Problem("Объект не найден.", 404)
  return item
}
function bookingDetails(data: Data, b: BookingInput, id?: number) {
  const old = id ? find(data.bookings, id) : undefined
  if (old?.clientId === null) throw new Problem("Архивная запись доступна только для чтения.")
  const client = find(data.clients, b.clientId)
  const employee = find(data.employees, b.employeeId)
  const service = find(data.services, b.serviceId)
  const sameService = old?.serviceId === service.id
  const unchanged =
    sameService &&
    old.employeeId === b.employeeId &&
    old.date === b.date &&
    old.time === b.time &&
    old.clientId === b.clientId &&
    old.status !== "cancelled"
  const snapshot = sameService
    ? { price: old.price, duration: old.duration, name: old.serviceName }
    : service
  if (b.status !== "cancelled" && !unchanged) {
    if (!service.active) throw new Problem("Услуга отключена. Выберите другую услугу.")
    if (!employee.services.includes(b.serviceId)) throw new Problem("Сотрудник не оказывает эту услугу.")
    const issue = scheduleIssue(data, employee, b, snapshot.duration, id)
    if (issue) throw new Problem(issue, 409)
  }
  if (b.status === "completed" && b.date + b.time > businessDate() + businessTime())
    throw new Problem("Нельзя завершить будущую запись.")
  return { client, snapshot }
}

export function change(
  db: DatabaseSync,
  revision: number,
  resource: string,
  body: unknown,
  id?: number,
  remove = false,
) {
  return transaction(db, () => {
    const data = loadData(db)
    if (data.revision !== revision)
      throw new Problem("Данные изменились. Обновите страницу и повторите действие.", 412)
    function log(
      kind: EventItem["kind"],
      title: string,
      detail: string,
      clientId: number | null = null,
    ) {
      db.prepare("INSERT INTO events(kind,title,detail,at,clientId) VALUES(?,?,?,?,?)").run(
        kind,
        title,
        detail,
        Date.now(),
        clientId,
      )
    }
    switch (resource) {
      case "orders": {
        const old = id ? find(data.orders, id) : undefined
        if (old?.clientId === null) throw new Problem("Архивный заказ доступен только для чтения.")
        const input = orderSchema.parse(body)
        const client = find(data.clients, input.clientId)
        const values = [
          input.clientId,
          input.title,
          input.price,
          input.status,
          input.created,
          input.completed,
          input.notes,
        ]
        if (id)
          db.prepare(
            "UPDATE orders SET clientId=?,title=?,price=?,status=?,created=?,completed=?,notes=? WHERE id=?",
          ).run(...values, id)
        else
          db.prepare(
            "INSERT INTO orders(clientId,title,price,status,created,completed,notes) VALUES(?,?,?,?,?,?,?)",
          ).run(...values)
        log(
          "orders",
          !old
            ? "Новый заказ"
            : old.status !== input.status
              ? "Заказ · " + orderStates[input.status]
              : "Заказ изменён",
          client.name + " · " + input.title,
          client.id,
        )
        break
      }
      case "entries": {
        const old = id ? find(data.entries, id) : undefined
        if (remove && old) {
          db.prepare("DELETE FROM entries WHERE id=?").run(old.id)
          log("finance", "Операция удалена", old.title)
          break
        }
        const t = entrySchema.parse(body)
        const values = [t.type, t.title, t.category, t.amount, t.date]
        if (id)
          db.prepare("UPDATE entries SET type=?,title=?,category=?,amount=?,date=? WHERE id=?").run(
            ...values,
            id,
          )
        else
          db.prepare("INSERT INTO entries(type,title,category,amount,date) VALUES(?,?,?,?,?)").run(
            ...values,
          )
        log(
          "finance",
          id ? "Операция изменена" : t.type === "income" ? "Добавлен доход" : "Добавлен расход",
          t.title + " · " + t.amount.toLocaleString("ru-RU") + " ₽",
        )
        break
      }
      case "clients": {
        if (id) find(data.clients, id)
        if (remove && id) {
          db.prepare(
            "UPDATE bookings SET status='cancelled' WHERE clientId=? AND status IN ('pending','confirmed')",
          ).run(id)
          db.prepare(
            "UPDATE orders SET notes='',status=CASE WHEN status='completed' THEN status ELSE 'cancelled' END WHERE clientId=?",
          ).run(id)
          db.prepare("DELETE FROM clients WHERE id=?").run(id)
          log("clients", "Клиент удалён", "История обезличена")
          break
        }
        const editing = !!id
        const c = clientSchema.parse(body)
        const key = digits(c.phone).replace(/^8(?=\d{10}$)/, "7")
        if (db.prepare("SELECT id FROM clients WHERE phoneKey=? AND id<>?").get(key, id ?? 0))
          throw new Problem("Клиент с таким телефоном уже есть.", 409)
        const values = [c.name, c.phone, key, c.email, c.notes]
        if (id)
          db.prepare("UPDATE clients SET name=?,phone=?,phoneKey=?,email=?,notes=? WHERE id=?").run(
            ...values,
            id,
          )
        else
          id = Number(
            db
              .prepare(
                "INSERT INTO clients(name,phone,phoneKey,email,notes,created) VALUES(?,?,?,?,?,?)",
              )
              .run(...values, businessDate()).lastInsertRowid,
          )
        if (c.status) db.prepare("UPDATE clients SET status=? WHERE id=?").run(c.status, id)
        log("clients", editing ? "Данные клиента изменены" : "Новый клиент", c.name, id)
        break
      }
      case "services": {
        const s = serviceSchema.parse(body)
        const values = [s.name, s.description, s.price, s.duration, Number(s.active)]
        if (id) {
          find(data.services, id)
          db.prepare(
            "UPDATE services SET name=?,description=?,price=?,duration=?,active=? WHERE id=?",
          ).run(...values, id)
        } else
          db.prepare(
            "INSERT INTO services(name,description,price,duration,active) VALUES(?,?,?,?,?)",
          ).run(...values)
        log("services", id ? "Услуга изменена" : "Новая услуга", s.name)
        break
      }
      case "employees": {
        const e = employeeSchema.parse(body)
        for (const sid of e.services) find(data.services, sid)
        const values = [e.name, e.phone, e.email, e.role, e.open, e.close, JSON.stringify(e.days)]
        let employeeId = id
        if (employeeId) {
          find(data.employees, employeeId)
          db.prepare(
            "UPDATE employees SET name=?,phone=?,email=?,role=?,open=?,close=?,days=? WHERE id=?",
          ).run(...values, employeeId)
          db.prepare("DELETE FROM skills WHERE employeeId=?").run(employeeId)
        } else
          employeeId = Number(
            db
              .prepare(
                "INSERT INTO employees(name,phone,email,role,open,close,days) VALUES(?,?,?,?,?,?,?)",
              )
              .run(...values).lastInsertRowid,
          )
        for (const sid of e.services) db.prepare("INSERT INTO skills VALUES(?,?)").run(employeeId, sid)
        log("employees", id ? "Профиль обновлён" : "Новый сотрудник", e.name)
        break
      }
      case "bookings": {
        const b = bookingSchema.parse(body)
        const { client, snapshot: s } = bookingDetails(data, b, id)
        const values = [
          b.clientId,
          b.employeeId,
          b.serviceId,
          b.date,
          b.time,
          b.status,
          s.name,
          s.price,
          s.duration,
        ]
        if (id)
          db.prepare(
            "UPDATE bookings SET clientId=?,employeeId=?,serviceId=?,date=?,time=?,status=?,serviceName=?,price=?,duration=? WHERE id=?",
          ).run(...values, id)
        else
          db.prepare(
            "INSERT INTO bookings(clientId,employeeId,serviceId,date,time,status,serviceName,price,duration,created) VALUES(?,?,?,?,?,?,?,?,?,?)",
          ).run(...values, Date.now())
        const kind = b.status === "cancelled" || b.status === "completed" ? b.status : "bookings"
        log(
          kind,
          kind === "cancelled"
            ? "Запись отменена"
            : kind === "completed"
              ? "Визит завершён"
              : id
                ? "Запись изменена"
                : "Новая запись",
          client.name + " · " + s.name,
          b.clientId,
        )
        break
      }
      case "settings": {
        const settings = settingsSchema.parse(body)
        db.prepare("UPDATE config SET settings=?").run(JSON.stringify(settings))
        log("settings", "Настройки обновлены", settings.name)
        break
      }
      case "demo": {
        const { action } = demoSchema.parse(body)
        db.exec(
          "DELETE FROM events; DELETE FROM orders; DELETE FROM entries; DELETE FROM bookings; DELETE FROM skills; DELETE FROM employees; DELETE FROM services; DELETE FROM clients;",
        )
        if (action === "seed") {
          db.prepare("UPDATE config SET settings=?").run(JSON.stringify(defaults))
          seed(db)
        }
        break
      }
      default:
        throw new Problem("Неизвестный раздел.", 404)
    }
    db.exec("UPDATE config SET revision=revision+1")
    return loadData(db)
  })
}
