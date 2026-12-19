import { useState } from "react"
import { ChevronRight, Pencil, Plus, Scissors, UserPlus, Clock3, ArrowUpDown } from "lucide-react"
import { useCRM, matches, dateTime, shortDate, money, emptyText } from "../lib"
import { statusNames, digits, type Booking, days } from "../../shared/model"
import { totals } from "../../shared/stats"
import { Avatar, StatusTag, Empty, Heading, SearchBox, Paging } from "../components/ui"

export function BookingRows({ rows, short = false }: { rows: Booking[]; short?: boolean }) {
  const { data, open } = useCRM()
  if (!rows.length) return <Empty>Записи не найдены</Empty>
  return (
    <div className={"booking-rows" + (short ? " short" : "")}>
      <div className="booking-row row-head">
        <span>Клиент</span>
        <span>Услуга</span>
        <span>Дата и время</span>
        {!short && (
          <>
            <span>Сотрудник</span>
            <span>Цена</span>
          </>
        )}
        <span>Статус</span>
      </div>
      {rows.map((b) => {
        const client = data.clients.find((c) => c.id === b.clientId)?.name ?? emptyText
        return (
          <button key={b.id} className="booking-row" onClick={() => open({ kind: "booking", item: b })}>
            <span className="person">
              <Avatar name={client} />
              <b>{client}</b>
            </span>
            <span>{b.serviceName}</span>
            <span>{dateTime(b)}</span>
            {!short && (
              <>
                <span>{data.employees.find((e) => e.id === b.employeeId)?.name}</span>
                <span>{money(b.price)}</span>
              </>
            )}
            <StatusTag status={b.status} />
          </button>
        )
      })}
    </div>
  )
}
export function Bookings() {
  const { data, open } = useCRM()
  const initial = { q: "", status: "", employee: "", service: "", from: "", to: "" }
  const [f, set] = useState(initial)
  const [page, show] = useState(0),
    [sort, order] = useState("added")
  function filter(k: keyof typeof f, v: string) {
    set({ ...f, [k]: v })
    show(0)
  }
  const clients = new Map(data.clients.map((c) => [c.id, c]))
  const employees = new Map(data.employees.map((e) => [e.id, e.name]))
  const rows = data.bookings.filter((b) => {
    const c = b.clientId && clients.get(b.clientId)
    return (
      (!f.status || b.status === f.status) &&
      (!f.service || b.serviceId === +f.service) &&
      (!f.employee || b.employeeId === +f.employee) &&
      (!f.from || b.date >= f.from) &&
      (!f.to || b.date <= f.to) &&
      (!f.q ||
        (c && matches(c, f.q)) ||
        [b.serviceName, employees.get(b.employeeId)].join(" ").toLowerCase().includes(f.q.toLowerCase()))
    )
  })
  if (sort !== "added")
    rows.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time) * (sort === "asc" ? 1 : -1))
  const current = Math.min(page, Math.max(0, Math.ceil(rows.length / 12) - 1))
  return (
    <>
      <Heading title="Записи" subtitle={"Найдено записей — " + rows.length}>
        <button className="btn primary" onClick={() => open({ kind: "booking" })}>
          <Plus />
          Новая запись
        </button>
      </Heading>
      <section className="card list">
        <div className="filters">
          <SearchBox
            placeholder="Клиент, телефон или услуга"
            value={f.q}
            onChange={(v) => filter("q", v)}
          />
          <select
            aria-label="Статус"
            value={f.status}
            onChange={(e) => filter("status", e.target.value)}
          >
            <option value="">Все статусы</option>
            {Object.entries(statusNames).map(([v, n]) => (
              <option key={v} value={v}>
                {n}
              </option>
            ))}
          </select>
          <select
            aria-label="Сотрудник"
            value={f.employee}
            onChange={(e) => filter("employee", e.target.value)}
          >
            <option value="">Все сотрудники</option>
            {data.employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Услуга"
            value={f.service}
            onChange={(e) => filter("service", e.target.value)}
          >
            <option value="">Все услуги</option>
            {data.services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <label>
            С
            <input
              type="date"
              value={f.from}
              max={f.to}
              onChange={(e) => filter("from", e.target.value)}
            />
          </label>
          <label>
            По
            <input
              type="date"
              value={f.to}
              min={f.from}
              onChange={(e) => filter("to", e.target.value)}
            />
          </label>
          <select
            aria-label="Сортировка"
            value={sort}
            onChange={(e) => {
              order(e.target.value)
              show(0)
            }}
          >
            <option value="added">Сначала новые</option>
            <option value="asc">По дате ↑</option>
            <option value="desc">По дате ↓</option>
          </select>
          <button
            className="link"
            onClick={() => {
              set(initial)
              order("added")
              show(0)
            }}
          >
            Сбросить
          </button>
        </div>
        <BookingRows rows={rows.slice(current * 12, current * 12 + 12)} />
        <Paging total={rows.length} page={current} set={show} />
      </section>
    </>
  )
}
export function Clients() {
  const { data, open } = useCRM()
  const [q, set] = useState(""),
    [page, show] = useState(0),
    [sorted, sort] = useState(false)
  const rows = data.clients.filter((c) => matches(c, q))
  if (sorted) rows.sort((a, b) => a.name.localeCompare(b.name, "ru"))
  const current = Math.min(page, Math.max(0, Math.ceil(rows.length / 12) - 1))
  return (
    <>
      <Heading title="Клиенты" subtitle={"Всего клиентов — " + data.clients.length}>
        <button className="btn primary" onClick={() => open({ kind: "client" })}>
          <UserPlus />
          Добавить клиента
        </button>
      </Heading>
      <section className="card list">
        <div className="filters">
          <SearchBox
            value={q}
            onChange={(v) => {
              set(v)
              show(0)
            }}
            placeholder="Поиск по имени или телефону"
          />
          <button
            className="btn"
            onClick={() => {
              sort(!sorted)
              show(0)
            }}
          >
            <ArrowUpDown />
            {sorted ? "По имени" : "Сначала новые"}
          </button>
        </div>
        <div className="client-row row-head">
          <span>Клиент</span>
          <span>Телефон</span>
          <span>Визиты</span>
          <span>Последний визит</span>
          <span>Сумма</span>
        </div>
        {rows.slice(current * 12, current * 12 + 12).map((c) => {
          const history = data.bookings.filter((b) => b.clientId === c.id && b.status === "completed")
          const last = history
            .map((b) => b.date)
            .sort()
            .at(-1)
          return (
            <button className="client-row" key={c.id} onClick={() => open({ kind: "profile", item: c })}>
              <span className="person">
                <Avatar name={c.name} />
                <b>{c.name}</b>
              </span>
              <span>{c.phone}</span>
              <span>{history.length}</span>
              <span>{last ? shortDate(last, true) : "—"}</span>
              <b>{money(totals(history).revenue)}</b>
              <ChevronRight size={17} />
            </button>
          )
        })}
        {!rows.length && <Empty>{digits(q) || q ? "Совпадений нет" : "Добавьте первого клиента"}</Empty>}
        <Paging total={rows.length} page={current} set={show} />
      </section>
    </>
  )
}
export function Services() {
  const { open, data } = useCRM()
  const [q, set] = useState("")
  const items = data.services.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <Heading
        title="Услуги"
        subtitle={"Активных услуг — " + data.services.filter((s) => s.active).length}
      >
        <button className="btn primary" onClick={() => open({ kind: "service" })}>
          <Plus />
          Добавить услугу
        </button>
      </Heading>
      <SearchBox value={q} onChange={set} placeholder="Поиск услуг" />
      <div className="catalog">
        {items.map((s) => (
          <button
            key={s.id}
            className="card padded catalog-item"
            onClick={() => open({ kind: "service", item: s })}
          >
            <div className="section-head">
              <span className="tile violet">
                <Scissors size={20} />
              </span>
              <span className={"status " + (s.active ? "completed" : "off")}>
                <i />
                {s.active ? "Активна" : "Отключена"}
              </span>
              <Pencil size={16} />
            </div>
            <h2>{s.name}</h2>
            <p>{s.description || "Без описания"}</p>
            <div className="section-head">
              <strong>{money(s.price)}</strong>
              <span className="inline">
                <Clock3 size={15} />
                {s.duration} мин
              </span>
            </div>
          </button>
        ))}
      </div>
      {!items.length && <Empty>Услуги не найдены</Empty>}
    </>
  )
}
export function Employees() {
  const { open, data } = useCRM()
  return (
    <>
      <Heading title="Сотрудники" subtitle="Статистика за всё время">
        <button className="btn primary" onClick={() => open({ kind: "employee" })}>
          <UserPlus />
          Добавить сотрудника
        </button>
      </Heading>
      <div className="catalog">
        {data.employees.map((e) => {
          const stats = totals(data.bookings.filter((b) => b.employeeId === e.id))
          return (
            <button
              key={e.id}
              className="card padded catalog-item"
              onClick={() => open({ kind: "employee", item: e })}
            >
              <div className="person">
                <Avatar name={e.name} />
                <div>
                  <h2>{e.name}</h2>
                  <p>{e.role}</p>
                </div>
                <Pencil size={16} />
              </div>
              <div>
                {e.phone}
                <p>{e.email}</p>
              </div>
              <div className="weekdays">
                {days.map((d, i) => (
                  <span className={e.days.includes(i) ? "selected" : ""} key={d}>
                    {d}
                  </span>
                ))}
              </div>
              <div className="section-head">
                <span className="inline">
                  <Clock3 size={15} />
                  {e.open} – {e.close}
                </span>
                <span>{e.services.length} услуг</span>
              </div>
              <div className="section-head">
                <span>
                  Визиты <b>{stats.done}</b>
                </span>
                <strong>{money(stats.revenue)}</strong>
              </div>
            </button>
          )
        })}
      </div>
      {!data.employees.length && <Empty>Добавьте первого сотрудника</Empty>}
    </>
  )
}
