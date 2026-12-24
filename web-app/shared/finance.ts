import { within } from "./stats.ts"
import {
  addDays,
  dayCount,
  type Data,
  type Period,
  type Entry,
  type Order,
  type Booking,
} from "./model.ts"

export type Movement = {
  source: Entry | Order | Booking
  key: string
  date: string
  title: string
  category: string
  amount: number
  kind: "visit" | "order" | "income" | "expense"
}

// Automatic movements are projections, never copies. Reopening or cancelling
// a sale therefore also reverses its contribution to the statement.
export function ledger(data: Data, p: Period): Movement[] {
  const rows: Movement[] = []
  for (const b of data.bookings) {
    if (b.status === "completed" && within(b.date, p))
      rows.push({
        kind: "visit",
        source: b,
        key: "b" + b.id,
        date: b.date,
        title: b.serviceName,
        category: "Услуги",
        amount: b.price,
      })
  }
  for (const o of data.orders) {
    if (o.completed && within(o.completed, p))
      rows.push({
        kind: "order",
        source: o,
        key: "o" + o.id,
        date: o.completed,
        title: o.title,
        category: "Заказы",
        amount: o.price,
      })
  }
  for (const t of data.entries) {
    if (within(t.date, p))
      rows.push({
        kind: t.type,
        source: t,
        key: "e" + t.id,
        date: t.date,
        title: t.title,
        category: t.category,
        amount: t.type === "expense" ? -t.amount : t.amount,
      })
  }
  return rows
}
export function financialSeries(data: Data, p: Period, step: number) {
  const points = Array.from({ length: Math.ceil(dayCount(p) / step) }, (_, i) => ({
    date: addDays(p.from, i * step),
    sales: 0,
    income: 0,
    expenses: 0,
    profit: 0,
    orders: 0,
    orderSales: 0,
    visits: 0,
  }))
  function bucket(date: string) {
    return points[Math.floor((Date.parse(date) - Date.parse(p.from)) / 86400000 / step)]
  }
  for (const row of ledger(data, p)) {
    const v = bucket(row.date)
    if (row.kind === "visit") v.visits += row.amount
    if (row.kind === "order") v.orderSales += row.amount
    if (row.kind === "order" || row.kind === "visit") v.sales += row.amount
    if (row.kind === "expense") v.expenses -= row.amount
    else v.income += row.amount
    v.profit += row.amount
  }
  for (const o of data.orders) if (within(o.created, p)) bucket(o.created).orders++
  return points
}
export const financials = (data: Data, p: Period) => financialSeries(data, p, dayCount(p))[0]
