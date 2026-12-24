import { createContext, useContext } from "react"
import type {
  Order,
  Entry,
  Data,
  Booking,
  Client,
  Service,
  Employee,
  BookingInput,
  Period,
} from "../shared/model.ts"
import { businessDate, addDays, digits } from "../shared/model.ts"
export const pages = {
  dashboard: "Обзор",
  bookings: "Записи",
  orders: "Заказы",
  finance: "Финансы",
  calendar: "Календарь",
  clients: "Клиенты",
  services: "Услуги",
  employees: "Сотрудники",
  analytics: "Аналитика",
  settings: "Настройки",
}
export type Page = keyof typeof pages
export type Panel =
  | { kind: "order"; item?: Order; clientId?: number }
  | { kind: "entry"; item?: Entry }
  | { kind: "alerts" }
  | { kind: "client"; item?: Client; pick?: (c: Client) => void }
  | { kind: "profile"; item: Client }
  | { kind: "service"; item?: Service }
  | { kind: "employee"; item?: Employee }
  | { kind: "booking"; item?: Booking; initial?: Partial<BookingInput> }
  | { kind: "events" | "search" | "demo" }
  | { kind: "confirm"; title: string; description: string; submit: string; action: () => Promise<void> }
export type Workspace = {
  data: Data
  open: (panel: Panel) => void
  close: () => void
  dismiss: () => void
  go: (page: Page, date?: string) => void
  calendarDate?: string
  save: (
    path: string,
    body: unknown,
    message: string,
    method?: "PUT" | "POST" | "DELETE",
  ) => Promise<Data>
  period: Period
  setPeriod: (p: Period) => void
  busy: boolean
}
export const Context = createContext<Workspace | null>(null)
export function useCRM() {
  return useContext(Context)!
}
export const number = (n: number) => n.toLocaleString("ru-RU")
export const money = (n: number) => number(n) + " ₽"
export const shortDate = (d: string, year = false) =>
  new Date(d)
    .toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "short",
      year: year ? "numeric" : undefined,
      timeZone: "UTC",
    })
    .replaceAll(".", "")
    .replace(" г", "")
export function longDate(d: string) {
  const s = new Date(d).toLocaleDateString("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
  return s[0].toUpperCase() + s.slice(1).replace(" г.", "")
}
export function dateTime(b: Pick<Booking, "date" | "time">) {
  return (
    (b.date === businessDate()
      ? "Сегодня"
      : b.date === addDays(businessDate(), 1)
        ? "Завтра"
        : shortDate(b.date, b.date.slice(0, 4) !== businessDate().slice(0, 4))) +
    ", " +
    b.time
  )
}
export function relativeTime(at: number) {
  const minutes = Math.floor((Date.now() - at) / 60000)
  if (minutes < 1) return "Сейчас"
  if (minutes < 60) return minutes + " мин назад"
  if (minutes < 1440) return Math.floor(minutes / 60) + " ч назад"
  return shortDate(businessDate(at))
}
export function matches(c: { name: string; phone: string }, search: string) {
  const q = search.trim().toLowerCase()
  return (
    c.name.toLowerCase().includes(q) ||
    (!!digits(q) &&
      !/[a-zа-яё]/i.test(q) &&
      digits(c.phone).includes(digits(q).replace(/^8(?=\d{10}$)/, "7")))
  )
}
export function bookingInput(b: Booking): BookingInput {
  return {
    clientId: b.clientId ?? 0,
    serviceId: b.serviceId,
    employeeId: b.employeeId,
    time: b.time,
    date: b.date,
    status: b.status,
  }
}
export const emptyText = "Клиент удалён"
export function presets() {
  const today = businessDate()
  const month = today.slice(0, 8) + "01"
  return {
    Сегодня: { from: today, to: today },
    "За 7 дней": { from: addDays(today, -6), to: today },
    "За 30 дней": { from: addDays(today, -29), to: today },
    "Этот месяц": { from: month, to: today },
    "Прошлый месяц": { from: addDays(month, -1).slice(0, 8) + "01", to: addDays(month, -1) },
    "За 90 дней": { from: addDays(today, -89), to: today },
  }
}
