import { addDays, dayCount, type Data, type Period, type Booking } from "./model.ts"
export const within = (date: string, p: Period) => date >= p.from && date <= p.to
export const previous = (p: Period) => ({ from: addDays(p.from, -dayCount(p)), to: addDays(p.from, -1) })
export function totals(bookings: Booking[]) {
  const completed = bookings.filter((b) => b.status === "completed")
  const revenue = completed.reduce((sum, b) => sum + b.price, 0)
  return {
    revenue,
    count: bookings.length,
    done: completed.length,
    average: completed.length ? Math.round(revenue / completed.length) : 0,
    cancelled: bookings.filter((b) => b.status === "cancelled").length,
  }
}
export function summary(data: Data, p: Period) {
  const bookings = data.bookings.filter((b) => within(b.date, p))
  const clients = data.clients.filter((c) => c.created <= p.to)
  return {
    ...totals(bookings),
    bookings,
    clients: clients.length,
    fresh: clients.filter((c) => c.created >= p.from).length,
  }
}
export function series(data: Data, p: Period, step: number) {
  const points = Array.from({ length: Math.ceil(dayCount(p) / step) }, (_, i) => ({
    date: addDays(p.from, i * step),
    revenue: 0,
    average: 0,
    done: 0,
    count: 0,
    clients: 0,
    fresh: 0,
    cancelled: 0,
  }))
  const index = (d: string) => Math.floor((Date.parse(d) - Date.parse(p.from)) / 86400000 / step)
  for (const b of data.bookings) {
    if (!within(b.date, p)) continue
    const point = points[index(b.date)]
    point.count++
    if (b.status === "completed") {
      point.revenue += b.price
      point.done++
    }
    if (b.status === "cancelled") point.cancelled++
  }
  let total = 0
  for (const c of data.clients) {
    if (c.created < p.from) total++
    else if (within(c.created, p)) points[index(c.created)].fresh++
  }
  for (const point of points) {
    total += point.fresh
    point.clients = total
    point.average = point.done ? Math.round(point.revenue / point.done) : 0
  }
  return points
}
