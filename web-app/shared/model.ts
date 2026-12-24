export type Status = "pending" | "confirmed" | "completed" | "cancelled"
export const statusNames = {
  confirmed: "Подтверждена",
  pending: "Ожидает подтверждения",
  completed: "Завершена",
  cancelled: "Отменена",
}
export const days = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]
export type Hours = { open: string; close: string; days: number[] }
export type Settings = Hours &
  typeof preferences & {
    name: string
    phone: string
    email: string
    address: string
    step: number
    view: "day" | "week"
    compact: boolean
  }
export type Contact = { name: string; phone: string; email: string }
export type Client = Contact & {
  id: number
  notes: string
  created: string
  status: keyof typeof clientStates
}
export type Employee = Contact & Hours & { id: number; role: string; services: number[] }
export type Service = {
  id: number
  name: string
  description: string
  duration: number
  price: number
  active: boolean
}
export type BookingInput = {
  clientId: number
  employeeId: number
  serviceId: number
  date: string
  time: string
  status: Status
}
export type Booking = Omit<BookingInput, "clientId"> & {
  clientId: number | null
  id: number
  duration: number
  price: number
  serviceName: string
  created: number
}
export type EventItem = {
  id: number
  kind:
    | "orders"
    | "finance"
    | "clients"
    | "bookings"
    | "employees"
    | "services"
    | "settings"
    | "cancelled"
    | "completed"
  title: string
  detail: string
  at: number
  clientId: number | null
}
export type Data = {
  revision: number
  settings: Settings
  clients: Client[]
  services: Service[]
  employees: Employee[]
  bookings: Booking[]
  events: EventItem[]
  orders: Order[]
  entries: Entry[]
}
export type Period = { from: string; to: string }
export const asMinutes = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3))
export const clock = (n: number) =>
  String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0")
export const addDays = (date: string, n: number) =>
  new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10)
export const dayIndex = (date: string) => (new Date(date).getUTCDay() + 6) % 7
export const dayCount = (p: Period) => 1 + Math.round((Date.parse(p.to) - Date.parse(p.from)) / 86400000)
export const businessDate = (at = Date.now()) => new Date(at + 3 * 3600000).toISOString().slice(0, 10)
export const businessTime = (at = Date.now()) => new Date(at + 3 * 3600000).toISOString().slice(11, 16)
export const digits = (s: string) => s.replace(/\D/g, "")
export function works(h: Hours, date: string, start: number, end: number) {
  return h.days.includes(dayIndex(date)) && start >= asMinutes(h.open) && end <= asMinutes(h.close)
}
export function scheduleIssue(
  data: Pick<Data, "bookings" | "settings">,
  employee: Employee,
  b: BookingInput,
  duration: number,
  id?: number,
) {
  const start = asMinutes(b.time),
    end = start + duration
  if (!works(data.settings, b.date, start, end)) return "Визит выходит за рабочее время организации."
  if (!works(employee, b.date, start, end)) return "Сотрудник не работает в выбранное время."
  const conflict = data.bookings.find(
    (x) =>
      x.id !== id &&
      x.status !== "cancelled" &&
      x.date === b.date &&
      (x.employeeId === b.employeeId || x.clientId === b.clientId) &&
      asMinutes(x.time) < end &&
      asMinutes(x.time) + x.duration > start,
  )
  if (conflict)
    return (
      (conflict.employeeId === b.employeeId ? "Сотрудник занят" : "У клиента уже есть запись") +
      " с " +
      conflict.time +
      " до " +
      clock(asMinutes(conflict.time) + conflict.duration) +
      ". Выберите другое время."
    )
}

export const clientStates = { new: "Новый", regular: "Постоянный", vip: "VIP", inactive: "Неактивный" }
export const orderStates = {
  new: "Новый",
  processing: "В работе",
  completed: "Выполнен",
  cancelled: "Отменён",
}
export type OrderState = keyof typeof orderStates
export type OrderInput = {
  clientId: number
  title: string
  price: number
  status: OrderState
  created: string
  completed: string | null
  notes: string
}
export type Order = Omit<OrderInput, "clientId"> & { id: number; clientId: number | null }
export type EntryInput = {
  type: "income" | "expense"
  date: string
  title: string
  category: string
  amount: number
}
export type Entry = EntryInput & { id: number }
export const preferences = {
  owner: "Алексей Волков",
  ownerEmail: "owner@example.com",
  ownerRole: "Владелец",
  notifyBookings: true,
  notifyOrders: true,
  notifyFinance: true,
}
