import { useState } from "react"
import { Plus, ArrowDownLeft, ArrowUpRight, ChevronRight } from "lucide-react"
import { ledger, financials, type Movement } from "../../shared/finance"
import { Empty, Heading, Paging, PeriodPicker, SearchBox } from "../components/ui"
import { Metrics, Trend } from "../components/Charts"
import { money, shortDate, useCRM, emptyText } from "../lib"
import { orderNumber } from "./Orders"

function Operations() {
  const { data, period, open } = useCRM()
  const [q, query] = useState(""),
    [type, filter] = useState(""),
    [sort, order] = useState("new"),
    [page, show] = useState(0)
  const names = new Map(data.clients.map((c) => [c.id, c.name]))
  const client = (row: Movement) =>
    "clientId" in row.source ? (names.get(row.source.clientId ?? -1) ?? emptyText) : ""
  const ref = (row: Movement) => (row.kind === "order" ? orderNumber(row.source.id) : "")
  const rows = ledger(data, period).filter((row) => {
    if (type === "incoming" ? row.amount <= 0 : type && type !== row.kind) return false
    return [client(row), ref(row), row.category, row.title]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase())
  })
  rows.sort((a, b) =>
    sort === "amount"
      ? b.amount - a.amount
      : sort === "low"
        ? a.amount - b.amount
        : (sort === "new" ? -1 : 1) * (a.date.localeCompare(b.date) || a.source.id - b.source.id),
  )
  const current = Math.min(page, Math.max(0, Math.ceil(rows.length / 12) - 1))
  function inspect({ source }: Movement) {
    if ("employeeId" in source) open({ kind: "booking", item: source })
    else if ("clientId" in source) open({ kind: "order", item: source })
    else open({ kind: "entry", item: source })
  }
  return (
    <section className="list card">
      <div className="section-head titled">
        <h2>История операций</h2>
        <span>{rows.length}</span>
      </div>
      <div className="filters">
        <SearchBox
          value={q}
          onChange={(s) => {
            query(s)
            show(0)
          }}
          placeholder="Операция, категория или клиент"
        />
        <select
          aria-label="Тип операции"
          value={type}
          onChange={(e) => {
            filter(e.target.value)
            show(0)
          }}
        >
          <option value="">Все операции</option>
          <option value="incoming">Все доходы</option>
          <option value="expense">Расходы</option>
          <option value="income">Прочие доходы</option>
          <option value="order">Заказы</option>
          <option value="visit">Визиты</option>
        </select>
        <select
          aria-label="Сортировка операций"
          value={sort}
          onChange={(e) => {
            order(e.target.value)
            show(0)
          }}
        >
          <option value="new">Сначала новые</option>
          <option value="old">Сначала ранние</option>
          <option value="amount">Сумма по убыванию</option>
          <option value="low">Сумма по возрастанию</option>
        </select>
      </div>
      {rows.slice(current * 12, current * 12 + 12).map((row) => {
        const positive = row.kind !== "expense",
          Icon = positive ? ArrowDownLeft : ArrowUpRight
        return (
          <button key={row.key} className="cash-line" onClick={() => inspect(row)}>
            <span className={"tile " + (positive ? "received" : "sent")}>
              <Icon size={18} />
            </span>
            <span>
              <b>
                {ref(row)} {row.title}
              </b>
              <small>
                {row.category} {client(row) && " · " + client(row)}
              </small>
            </span>
            <time>{shortDate(row.date, true)}</time>
            <strong className={positive ? "positive" : ""}>
              {positive ? "+" : ""}
              {money(row.amount)}
            </strong>
            <ChevronRight size={15} />
          </button>
        )
      })}
      {!rows.length && <Empty>За этот период подходящих операций нет</Empty>}
      <Paging page={current} total={rows.length} set={show} />
    </section>
  )
}
export function Finance() {
  const { data, period, open } = useCRM()
  const totals = financials(data, period)
  const groups = new Map<string, number>()
  for (const e of ledger(data, period))
    if (e.kind === "expense") groups.set(e.category, (groups.get(e.category) ?? 0) - e.amount)
  return (
    <>
      <Heading title="Финансы" subtitle="Прибыль равна всем доходам за вычетом расходов">
        <PeriodPicker />
        <button className="btn primary" onClick={() => open({ kind: "entry" })}>
          <Plus />
          Новая операция
        </button>
      </Heading>
      <Metrics variant="finance" />
      <div className="dashboard-grid">
        <Trend start="income" />
        <section className="card padded report expenses">
          <h2>Структура расходов</h2>
          {Array.from(groups)
            .sort((a, b) => b[1] - a[1])
            .map(([category, amount]) => (
              <div key={category} className="rank">
                <div>
                  <b>{category}</b>
                  <span>{money(amount)}</span>
                </div>
                <progress aria-label={category} max={totals.expenses} value={amount} />
              </div>
            ))}
          {!groups.size && <Empty>Расходов пока нет</Empty>}
        </section>
      </div>
      <div className="card sources">
        {[
          ["Услуги", totals.visits],
          ["Заказы", totals.orderSales],
          ["Прочие доходы", totals.income - totals.sales],
        ].map(([label, n]) => (
          <span key={label}>
            {label}
            <b>{money(Number(n))}</b>
          </span>
        ))}
      </div>
      <Operations />
    </>
  )
}
