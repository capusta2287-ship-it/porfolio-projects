import { useState } from "react"
import { CalendarPlus, Check, Plus, Trash2, Pencil, X } from "lucide-react"
import {
  type Hours,
  type Client,
  type Contact,
  type BookingInput,
  type Employee,
  type Service,
  type Booking,
  days,
  businessDate,
  businessTime,
  asMinutes,
  clock,
  statusNames,
  clientStates,
  orderStates,
  scheduleIssue,
} from "../../shared/model"
import { totals } from "../../shared/stats"
import { bookingInput, dateTime, emptyText, matches, money, shortDate, useCRM } from "../lib"
import { Avatar, Empty, Form, Modal, StatusTag } from "./ui"

export function ContactFields<T extends Contact>({
  value,
  set,
  company = false,
}: {
  value: T
  set: (v: T) => void
  company?: boolean
}) {
  return (
    <>
      <label>
        {company ? "Название организации" : "Имя и фамилия"}
        <input
          required
          minLength={2}
          maxLength={90}
          value={value.name}
          onChange={(e) => set({ ...value, name: e.target.value })}
        />
      </label>
      <div className="pair">
        <label>
          Телефон
          <input
            type="tel"
            required={!company}
            maxLength={28}
            placeholder="+7 (000) 000-00-00"
            value={value.phone}
            onChange={(e) => set({ ...value, phone: e.target.value })}
          />
        </label>
        <label>
          Эл. почта
          <input
            type="email"
            placeholder="name@example.com"
            maxLength={150}
            value={value.email}
            onChange={(e) => set({ ...value, email: e.target.value.trim() })}
          />
        </label>
      </div>
    </>
  )
}
function toggle(list: number[], n: number) {
  return list.includes(n) ? list.filter((x) => x !== n) : [...list, n].sort((a, b) => a - b)
}
export function HoursFields<T extends Hours>({ value, set }: { value: T; set: (v: T) => void }) {
  return (
    <>
      <div className="pair">
        <label>
          Начало работы
          <input
            required
            type="time"
            value={value.open}
            onChange={(e) => set({ ...value, open: e.target.value })}
          />
        </label>
        <label>
          Конец работы
          <input
            required
            type="time"
            value={value.close}
            onChange={(e) => set({ ...value, close: e.target.value })}
          />
        </label>
      </div>
      <div className="weekdays">
        {days.map((d, i) => (
          <button
            type="button"
            className={value.days.includes(i) ? "selected" : ""}
            aria-pressed={value.days.includes(i)}
            key={d}
            onClick={() => set({ ...value, days: toggle(value.days, i) })}
          >
            {d}
          </button>
        ))}
      </div>
      <p className="help">Время московское. Изменения графика сохраняют существующие записи.</p>
    </>
  )
}

export function Profile({ item }: { item: Client }) {
  const { data, open, save, dismiss } = useCRM()
  const c = data.clients.find((c) => c.id === item.id) ?? item
  const history = data.bookings
    .filter((b) => b.clientId === c.id)
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
  const stats = totals(history)
  const orders = data.orders.filter((o) => o.clientId === c.id)
  const purchases = orders.reduce((sum, o) => sum + (o.completed ? o.price : 0), 0)
  return (
    <Modal title="Карточка клиента" wide drawer>
      <div className="profile">
        <div className="person">
          <Avatar name={c.name} />
          <div>
            <h2>{c.name}</h2>
            <p>{c.phone}</p>
            <p>{c.email}</p>
            <small>{clientStates[c.status]}</small>
          </div>
        </div>
        <div className="actions">
          <button className="btn" onClick={() => open({ kind: "client", item: c })}>
            <Pencil />
            Изменить
          </button>
          <button
            className="btn primary"
            onClick={() => open({ kind: "booking", initial: { clientId: c.id } })}
          >
            <CalendarPlus />
            Новая запись
          </button>
          <button className="btn" onClick={() => open({ kind: "order", clientId: c.id })}>
            <Plus />
            Новый заказ
          </button>
          <button
            className="btn red"
            aria-label="Удалить клиента"
            onClick={() =>
              open({
                kind: "confirm",
                title: "Удалить клиента?",
                description:
                  c.name +
                  ". Контакты и заметки будут удалены, открытые заказы и записи отменены. Завершённые заказы и визиты останутся без имени клиента.",
                submit: "Удалить",
                action: async () => {
                  await save("clients/" + c.id, {}, "Клиент удалён", "DELETE")
                  dismiss()
                },
              })
            }
          >
            <Trash2 />
          </button>
        </div>
        <p>
          Клиент с {shortDate(c.created, true)} · Визиты — {stats.done} · Общая сумма{" "}
          {money(stats.revenue + purchases)}
        </p>
        <div className="notice">
          <b>Заметки</b>
          <p>{c.notes || "Пока нет заметок"}</p>
        </div>
        <h3>Заказы · {orders.length}</h3>
        {orders.map((o) => (
          <button key={o.id} className="history" onClick={() => open({ kind: "order", item: o })}>
            <div>
              <b>{o.title}</b>
              <p>
                {shortDate(o.created, true)} · {orderStates[o.status]}
              </p>
            </div>
            <b>{money(o.price)}</b>
          </button>
        ))}
        {!orders.length && <p>Пока нет заказов</p>}
        <h3>История посещений и записи</h3>
        {!history.length && <Empty>Пока нет записей</Empty>}
        {history.map((b) => (
          <button className="history" key={b.id} onClick={() => open({ kind: "booking", item: b })}>
            <div>
              <b>{b.serviceName}</b>
              <p>
                {dateTime(b)} · {data.employees.find((e) => e.id === b.employeeId)?.name}
              </p>
            </div>
            <StatusTag status={b.status} />
            <b>{money(b.price)}</b>
          </button>
        ))}
      </div>
    </Modal>
  )
}
export function ClientEditor({ item, pick }: { item?: Client; pick?: (c: Client) => void }) {
  const { save, close } = useCRM()
  const [v, set] = useState({
    name: item?.name ?? "",
    phone: item?.phone ?? "",
    email: item?.email ?? "",
    notes: item?.notes ?? "",
    status: item?.status ?? "new",
  })
  return (
    <Modal title={item ? "Редактирование клиента" : "Новый клиент"}>
      <Form
        text={item ? "Сохранить" : "Добавить клиента"}
        onSave={async () => {
          const data = await save(
            item ? "clients/" + item.id : "clients",
            v,
            item ? "Клиент обновлён" : "Клиент добавлен",
          )
          pick?.(data.clients[0])
          close()
        }}
      >
        <ContactFields value={v} set={set} />
        <label>
          Статус клиента
          <select
            value={v.status}
            onChange={(e) => set({ ...v, status: e.target.value as Client["status"] })}
          >
            {Object.entries(clientStates).map(([k, n]) => (
              <option key={k} value={k}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          Заметки
          <textarea
            maxLength={2000}
            rows={4}
            value={v.notes}
            onChange={(e) => set({ ...v, notes: e.target.value })}
          />
        </label>
      </Form>
    </Modal>
  )
}
export function ServiceEditor({ item }: { item?: Service }) {
  const { save, close } = useCRM()
  const [v, set] = useState({
    name: item?.name ?? "",
    description: item?.description ?? "",
    price: item?.price.toString() ?? "",
    duration: item?.duration.toString() ?? "60",
    active: item?.active ?? true,
  })
  return (
    <Modal title={item ? "Редактирование услуги" : "Новая услуга"}>
      <Form
        onSave={async () => {
          await save(
            item ? "services/" + item.id : "services",
            { ...v, price: +v.price, duration: +v.duration },
            "Услуга сохранена",
          )
          close()
        }}
      >
        <label>
          Название
          <input
            required
            minLength={2}
            maxLength={90}
            value={v.name}
            onChange={(e) => set({ ...v, name: e.target.value })}
          />
        </label>
        <label>
          Описание
          <textarea
            maxLength={500}
            rows={3}
            value={v.description}
            onChange={(e) => set({ ...v, description: e.target.value })}
          />
        </label>
        <div className="pair">
          <label>
            Стоимость, ₽
            <input
              type="number"
              required
              min={0}
              max={10000000}
              value={v.price}
              onChange={(e) => set({ ...v, price: e.target.value })}
            />
          </label>
          <label>
            Длительность, мин
            <input
              type="number"
              required
              min={15}
              max={600}
              value={v.duration}
              onChange={(e) => set({ ...v, duration: e.target.value })}
            />
          </label>
        </div>
        <label className="check toggle">
          <input
            type="checkbox"
            checked={v.active}
            onChange={(e) => set({ ...v, active: e.target.checked })}
          />
          Доступна для записи
        </label>
        <p className="help">
          Назначьте услугу в профиле сотрудника. Стоимость и время уже созданных записей сохранятся.
        </p>
      </Form>
    </Modal>
  )
}
export function EmployeeEditor({ item }: { item?: Employee }) {
  const { data, save, close } = useCRM()
  const { open, close: end, days } = data.settings
  const [v, set] = useState({
    name: item?.name ?? "",
    phone: item?.phone ?? "",
    email: item?.email ?? "",
    role: item?.role ?? "",
    open: item?.open ?? open,
    close: item?.close ?? end,
    days: item?.days ?? days,
    services: item?.services ?? ([] as number[]),
  })
  return (
    <Modal drawer title={item ? "Профиль сотрудника" : "Новый сотрудник"} wide>
      <Form
        onSave={async () => {
          await save(item ? "employees/" + item.id : "employees", v, "Профиль сохранён")
          close()
        }}
      >
        <ContactFields value={v} set={set} />
        <label>
          Должность
          <input
            minLength={2}
            maxLength={90}
            required
            value={v.role}
            onChange={(e) => set({ ...v, role: e.target.value })}
          />
        </label>
        <h3>Рабочее расписание</h3>
        <HoursFields value={v} set={set} />
        <h3>Доступные услуги</h3>
        <div className="pair">
          {data.services.map((s) => (
            <label className="check" key={s.id}>
              <input
                type="checkbox"
                checked={v.services.includes(s.id)}
                onChange={() => set({ ...v, services: toggle(v.services, s.id) })}
              />
              {s.name}
              {!s.active && " (отключена)"}
            </label>
          ))}
        </div>
        {!data.services.length && <p>После создания услуг их можно будет выбрать здесь.</p>}
      </Form>
    </Modal>
  )
}
export function ClientSelect({ id, pick }: { id: number; pick: (c?: Client) => void }) {
  const { data, open } = useCRM()
  const [q, set] = useState("")
  const [show, toggle] = useState(false)
  const client = data.clients.find((c) => c.id === id)
  const options = data.clients.filter((c) => matches(c, q)).slice(0, 30)
  return (
    <div
      className="selector"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) toggle(false)
      }}
    >
      <div className="section-head">
        <label htmlFor="client">Клиент</label>
        <button type="button" className="link" onClick={() => open({ kind: "client", pick })}>
          <Plus size={15} />
          Новый клиент
        </button>
      </div>
      {client ? (
        <div className="picked">
          <span>
            {client.name} · {client.phone}
          </span>
          <button
            aria-label="Изменить клиента"
            type="button"
            className="icon"
            onClick={() => {
              pick()
              set("")
            }}
          >
            <X size={15} />
          </button>
        </div>
      ) : (
        <>
          <input
            id="client"
            autoComplete="off"
            placeholder="Найти по имени или телефону"
            value={q}
            onFocus={() => toggle(true)}
            onChange={(e) => {
              set(e.target.value)
              toggle(true)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && options.length) {
                e.preventDefault()
                pick(options[0])
                toggle(false)
              }
            }}
          />
          {show && (
            <div className="menu">
              {options.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    pick(c)
                    toggle(false)
                  }}
                >
                  {c.name}
                  <span>{c.phone}</span>
                </button>
              ))}
              {!options.length && <p>Совпадений нет</p>}
            </div>
          )}
        </>
      )}
    </div>
  )
}
export function BookingEditor({ item, initial }: { item?: Booking; initial?: Partial<BookingInput> }) {
  const { data, open, save, close, go } = useCRM()
  const step = data.settings.step,
    today = businessDate()
  const time = Math.max(
    asMinutes(data.settings.open),
    Math.ceil(asMinutes(businessTime()) / step) * step,
  )
  const [v, set] = useState<BookingInput>(
    item
      ? bookingInput(item)
      : {
          clientId: 0,
          serviceId: 0,
          employeeId: 0,
          date: today,
          time: clock(time >= asMinutes(data.settings.close) ? asMinutes(data.settings.open) : time),
          status: "confirmed",
          ...initial,
        },
  )
  const service = data.services.find((s) => s.id === v.serviceId)
  const employee = data.employees.find((e) => e.id === v.employeeId)
  const snapshot = item && service?.id === item.serviceId ? item : service
  const issue =
    v.date && v.time && snapshot && employee && v.status !== "cancelled"
      ? scheduleIssue(data, employee, v, snapshot.duration, item?.id)
      : null
  const suggestions: string[] = []
  if (issue && employee && snapshot && service?.active && employee.services.includes(service.id)) {
    const day = { settings: data.settings, bookings: data.bookings.filter((b) => b.date === v.date) }
    const start = Math.max(asMinutes(employee.open), asMinutes(day.settings.open))
    const end = Math.min(asMinutes(employee.close), asMinutes(day.settings.close))
    for (let t = start; t + snapshot.duration <= end; t += step) {
      const time = clock(t)
      if (!scheduleIssue(day, employee, { ...v, time }, snapshot.duration, item?.id))
        suggestions.push(time)
    }
    const distance = (t: string) => Math.abs(asMinutes(t) - asMinutes(v.time))
    suggestions.sort((a, b) => distance(a) - distance(b))
  }
  const missing = !data.services.some((s) => s.active)
    ? "services"
    : !data.employees.some((e) =>
          e.services.some((id) => data.services.find((s) => s.id === id)?.active),
        )
      ? "employees"
      : null
  if (item?.clientId === null)
    return (
      <Modal title="Архивная запись">
        <div className="profile">
          <h3>{emptyText}</h3>
          {dateTime(item)} · {item.serviceName} · {money(item.price)}
          <div>
            <StatusTag status={item.status} />
          </div>
        </div>
      </Modal>
    )
  if (!item && missing)
    return (
      <Modal title="Новая запись">
        <p className="notice">
          {missing === "services"
            ? "Добавьте или включите услугу."
            : "Назначьте активную услугу хотя бы одному сотруднику."}
        </p>
        <button className="btn primary" onClick={() => go(missing)}>
          {missing === "services" ? "К услугам" : "К сотрудникам"}
        </button>
      </Modal>
    )
  const available = data.employees.filter(
    (e) =>
      !v.serviceId ||
      e.services.includes(v.serviceId) ||
      (e.id === item?.employeeId && item.serviceId === v.serviceId),
  )
  return (
    <Modal title={item ? "Редактирование записи" : "Новая запись"}>
      <Form
        text={item ? "Сохранить" : "Создать запись"}
        onSave={async () => {
          if (!v.clientId) throw new Error("Выберите клиента из списка.")
          await save(
            item ? "bookings/" + item.id : "bookings",
            v,
            item ? "Запись обновлена" : "Запись создана",
          )
          close()
        }}
        extra={
          item &&
          item.status !== "cancelled" && (
            <button
              type="button"
              className="link red"
              onClick={() =>
                open({
                  kind: "confirm",
                  title: "Отменить запись?",
                  description:
                    item.serviceName +
                    " · " +
                    dateTime(item) +
                    ". Время станет доступно для новых визитов.",
                  submit: "Отменить запись",
                  action: async () => {
                    await save(
                      "bookings/" + item.id,
                      { ...bookingInput(item), status: "cancelled" },
                      "Запись отменена",
                    )
                    close()
                    close()
                  },
                })
              }
            >
              Отменить запись
            </button>
          )
        }
      >
        <ClientSelect id={v.clientId} pick={(c) => set({ ...v, clientId: c?.id ?? 0 })} />
        <label>
          Услуга
          <select
            required
            value={v.serviceId || ""}
            onChange={(e) => {
              const serviceId = +e.target.value
              set({
                ...v,
                serviceId,
                employeeId: employee?.services.includes(serviceId) ? v.employeeId : 0,
              })
            }}
          >
            <option value="">Выберите услугу</option>
            {data.services
              .filter((s) => s.active || s.id === item?.serviceId)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                  {!s.active ? " (отключена)" : ""}
                </option>
              ))}
          </select>
        </label>
        <label>
          Сотрудник
          <select
            required
            value={v.employeeId || ""}
            onChange={(e) => set({ ...v, employeeId: +e.target.value })}
          >
            <option value="">
              {available.length ? "Выберите сотрудника" : "Нет сотрудников для этой услуги"}
            </option>
            {available.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </label>
        <div className="pair">
          <label>
            Дата
            <input
              type="date"
              min="1900-01-01"
              max="2100-12-31"
              required
              value={v.date}
              onChange={(e) => set({ ...v, date: e.target.value })}
            />
          </label>
          <label>
            Время (МСК)
            <input
              type="time"
              required
              value={v.time}
              onChange={(e) => set({ ...v, time: e.target.value })}
            />
          </label>
        </div>
        <label>
          Статус
          <select
            value={v.status}
            onChange={(e) => set({ ...v, status: e.target.value as BookingInput["status"] })}
          >
            {Object.entries(statusNames).map(([k, name]) => (
              <option value={k} key={k}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {snapshot && (
          <div className="notice inline">
            <Check size={16} />
            {snapshot.duration} мин · {money(snapshot.price)}
          </div>
        )}
        {issue && (
          <div className="warning">
            {issue}
            {suggestions.length > 0 && (
              <div className="suggestions">
                Свободно
                {suggestions
                  .slice(0, 4)
                  .sort()
                  .map((time) => (
                    <button type="button" className="btn" key={time} onClick={() => set({ ...v, time })}>
                      {time}
                    </button>
                  ))}
              </div>
            )}
          </div>
        )}
      </Form>
    </Modal>
  )
}
