import { useState } from "react"
import { Plus, ArrowUpDown, ArrowUp, ArrowDown, ChevronRight } from "lucide-react"
import { type Order, orderStates, businessDate } from "../../shared/model"
import { money, shortDate, matches, useCRM, emptyText } from "../lib"
import { Avatar, Heading, Paging, Empty, SearchBox } from "../components/ui"

export const orderNumber = (id: number) => "№" + String(id).padStart(4, "0")
const columns = {
  id: "Заказ",
  client: "Клиент",
  created: "Создан",
  completed: "Выполнен",
  price: "Сумма",
  status: "Статус",
}
type SortKey = keyof typeof columns
export function OrderRows({
  rows,
  short = false,
  sort,
  change,
}: {
  rows: Order[]
  short?: boolean
  sort?: { key: SortKey; asc: boolean }
  change?: (key: SortKey) => void
}) {
  const { data, open } = useCRM()
  const names = new Map(data.clients.map((c) => [c.id, c.name]))
  if (!rows.length) return <Empty>Заказы не найдены</Empty>
  const keys: SortKey[] = short
    ? ["id", "client", "price", "status"]
    : ["id", "client", "created", "completed", "price", "status"]
  return (
    <div className={"orders-list" + (short ? " summary-orders" : "")}>
      <div className="order-line row-head">
        {keys.map((key) => {
          const Icon = sort?.key !== key ? ArrowUpDown : sort.asc ? ArrowUp : ArrowDown
          return change ? (
            <button
              key={key}
              onClick={() => change(key)}
              title={"Сортировать по полю «" + columns[key] + "»"}
            >
              {columns[key]}
              <Icon size={13} />
            </button>
          ) : (
            <span key={key}>{columns[key]}</span>
          )
        })}
      </div>
      {rows.map((o) => {
        const name = names.get(o.clientId ?? -1) ?? emptyText
        return (
          <button key={o.id} className="order-line" onClick={() => open({ kind: "order", item: o })}>
            <span className="order-title">
              <b>{orderNumber(o.id)}</b>
              <small title={o.title}>{o.title}</small>
            </span>
            <span className="person">
              <Avatar name={name} />
              <b>{name}</b>
            </span>
            {!short && (
              <>
                <span className="created">{shortDate(o.created, true)}</span>
                <span className="finished">{o.completed ? shortDate(o.completed, true) : "—"}</span>
              </>
            )}
            <b>{money(o.price)}</b>
            <span className={"status " + o.status}>
              <i />
              {orderStates[o.status]}
            </span>
            <ChevronRight size={15} />
          </button>
        )
      })}
    </div>
  )
}
export function Orders() {
  const { data, open } = useCRM()
  const [q, setQ] = useState(""),
    [status, setStatus] = useState(""),
    [from, setFrom] = useState(""),
    [to, setTo] = useState("")
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: "created", asc: false })
  const [page, show] = useState(0)
  const clients = new Map(data.clients.map((c) => [c.id, c]))
  function customer(o: Order) {
    return clients.get(o.clientId ?? -1)
  }
  const rows = data.orders.filter((o) => {
    const c = customer(o)
    const term = q.trim().toLowerCase()
    return (
      (!status || o.status === status) &&
      (!from || o.created >= from) &&
      (!to || o.created <= to) &&
      (!term ||
        o.title.toLowerCase().includes(term) ||
        orderNumber(o.id).includes(term) ||
        (c && matches(c, term)))
    )
  })
  function value(o: Order) {
    return sort.key === "client"
      ? (customer(o)?.name ?? "")
      : sort.key === "status"
        ? orderStates[o.status]
        : (o[sort.key] ?? "")
  }
  rows.sort((a, b) => {
    const x = value(a),
      y = value(b)
    return (
      (sort.asc ? 1 : -1) *
        (typeof x === "number" && typeof y === "number"
          ? x - y
          : String(x).localeCompare(String(y), "ru")) || b.id - a.id
    )
  })
  function change(key: SortKey) {
    setSort({ key, asc: sort.key === key ? !sort.asc : key === "client" || key === "status" })
    show(0)
  }
  const current = Math.min(page, Math.max(0, Math.ceil(rows.length / 12) - 1))
  return (
    <>
      <Heading title="Заказы" subtitle={"Найдено заказов — " + rows.length}>
        <button className="btn primary" onClick={() => open({ kind: "order" })}>
          <Plus />
          Новый заказ
        </button>
      </Heading>
      <section className="card list">
        <div className="filters">
          <SearchBox
            placeholder="Заказ, клиент или телефон"
            value={q}
            onChange={(v) => {
              setQ(v)
              show(0)
            }}
          />
          <select
            aria-label="Статус заказа"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              show(0)
            }}
          >
            <option value="">Все статусы</option>
            {Object.entries(orderStates).map(([v, n]) => (
              <option key={v} value={v}>
                {n}
              </option>
            ))}
          </select>
          <label>
            С
            <input
              type="date"
              value={from}
              max={to || businessDate()}
              onChange={(e) => {
                setFrom(e.target.value)
                show(0)
              }}
            />
          </label>
          <label>
            По
            <input
              type="date"
              min={from}
              max={businessDate()}
              value={to}
              onChange={(e) => {
                setTo(e.target.value)
                show(0)
              }}
            />
          </label>
          <button
            className="link"
            onClick={() => {
              setQ("")
              setStatus("")
              setFrom("")
              setTo("")
              setSort({ key: "created", asc: false })
              show(0)
            }}
          >
            Сбросить
          </button>
        </div>
        <div className="sort-mobile">
          <select
            aria-label="Сортировка заказов"
            value={sort.key}
            onChange={(e) => change(e.target.value as SortKey)}
          >
            {Object.entries(columns).map(([v, n]) => (
              <option key={v} value={v}>
                {n}
              </option>
            ))}
          </select>
          <button className="btn" onClick={() => change(sort.key)}>
            {sort.asc ? "По возрастанию" : "По убыванию"}
            <ArrowUpDown />
          </button>
        </div>
        {from && to && to < from ? (
          <p role="alert" className="warning">
            Конец периода раньше начала.
          </p>
        ) : (
          <OrderRows rows={rows.slice(current * 12, current * 12 + 12)} change={change} sort={sort} />
        )}
        <Paging total={rows.length} page={current} set={show} />
      </section>
    </>
  )
}
