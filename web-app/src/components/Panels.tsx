import { useState } from "react"
import { type Panel, useCRM, matches, dateTime, emptyText, money } from "../lib"
import { Modal, Form, SearchBox, Empty } from "./ui"
import { ClientEditor, ServiceEditor, EmployeeEditor, BookingEditor, Profile } from "./Editors"
import { Demo } from "../pages/Settings"
import { Activity } from "../pages/Dashboard"

function Search() {
  const [q, set] = useState("")
  const { data, open } = useCRM()
  const clients = data.clients.filter((c) => matches(c, q))
  const employees = data.employees.filter((e) => matches(e, q))
  const services = data.services.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()))
  const bookings = data.bookings.filter(
    (b) =>
      clients.some((c) => c.id === b.clientId) ||
      employees.some((e) => e.id === b.employeeId) ||
      b.serviceName.toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <Modal title="Поиск по CRM" wide>
      <SearchBox placeholder="Имя, телефон или услуга" autoFocus value={q} onChange={set} />
      <div className="search-results">
        {clients.length > 0 && <h3>Клиенты</h3>}
        {clients.slice(0, 4).map((c) => (
          <button key={c.id} onClick={() => open({ kind: "profile", item: c })}>
            {c.name}
            <span>{c.phone}</span>
          </button>
        ))}
        {bookings.length > 0 && <h3>Записи</h3>}
        {bookings.slice(0, 4).map((b) => (
          <button key={b.id} onClick={() => open({ kind: "booking", item: b })}>
            {data.clients.find((c) => c.id === b.clientId)?.name ?? emptyText} · {b.serviceName}
            <span>{dateTime(b)}</span>
          </button>
        ))}
        {employees.length > 0 && <h3>Сотрудники</h3>}
        {employees.slice(0, 4).map((e) => (
          <button key={e.id} onClick={() => open({ kind: "employee", item: e })}>
            {e.name}
            <span>{e.role}</span>
          </button>
        ))}
        {services.length > 0 && <h3>Услуги</h3>}
        {services.slice(0, 4).map((s) => (
          <button key={s.id} onClick={() => open({ kind: "service", item: s })}>
            {s.name}
            <span>{money(s.price)}</span>
          </button>
        ))}
        {!clients.length && !bookings.length && !services.length && !employees.length && (
          <Empty>Ничего не найдено</Empty>
        )}
      </div>
    </Modal>
  )
}
export function Panels({ panel: p }: { panel: Panel }) {
  switch (p.kind) {
    case "profile":
      return <Profile item={p.item} />
    case "client":
      return <ClientEditor item={p.item} pick={p.pick} />
    case "booking":
      return <BookingEditor item={p.item} initial={p.initial} />
    case "employee":
      return <EmployeeEditor item={p.item} />
    case "service":
      return <ServiceEditor item={p.item} />
    case "demo":
      return <Demo />
    case "events":
      return (
        <Modal title="Последние действия" wide drawer>
          <Activity all />
        </Modal>
      )
    case "search":
      return <Search />
    case "confirm":
      return (
        <Modal title={p.title}>
          <Form danger text={p.submit} onSave={p.action}>
            <p>{p.description}</p>
          </Form>
        </Modal>
      )
  }
}
