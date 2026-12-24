import { z } from "zod"
import { digits, businessDate, orderStates, clientStates } from "../shared/model.ts"

const name = z
  .string()
  .trim()
  .min(2)
  .max(90)
  .regex(/[\p{L}\d]/u)
const phone = z
  .string()
  .trim()
  .max(28)
  .regex(/^\+?[\d\s()-]+$/)
  .refine((v) => digits(v).length >= 7 && digits(v).length <= 15)
const contact = { name, phone, email: z.union([z.email().max(150), z.literal("")]) }
const time = z.iso.time({ precision: -1 })
const hours = {
  open: time,
  close: time,
  days: z
    .array(z.int().min(0).max(6))
    .min(1)
    .max(7)
    .refine((a) => new Set(a).size === a.length),
}
const validHours = (h: { open: string; close: string }) => h.open < h.close
const id = z.int().positive()
export const clientSchema = z.strictObject({
  ...contact,
  status: z.enum(Object.keys(clientStates) as (keyof typeof clientStates)[]).optional(),
  notes: z.string().trim().max(2000),
})
export const employeeSchema = z
  .strictObject({
    ...contact,
    ...hours,
    role: name,
    services: z
      .array(id)
      .max(500)
      .refine((a) => new Set(a).size === a.length),
  })
  .refine(validHours, "Проверьте начало и конец рабочего дня.")
export const serviceSchema = z.strictObject({
  name,
  description: z.string().trim().max(500),
  duration: z.int().min(15).max(600),
  price: z.int().min(0).max(10000000),
  active: z.boolean(),
})
export const settingsSchema = z
  .strictObject({
    ...contact,
    ...hours,
    address: z.string().trim().max(180),
    phone: z.union([phone, z.literal("")]),
    step: z.union([z.literal(15), z.literal(30), z.literal(60)]),
    view: z.enum(["day", "week"]),
    compact: z.boolean(),
    owner: name,
    ownerEmail: z.union([z.email().max(150), z.literal("")]),
    ownerRole: name,
    notifyBookings: z.boolean(),
    notifyFinance: z.boolean(),
    notifyOrders: z.boolean(),
  })
  .refine(validHours, "Проверьте начало и конец рабочего дня.")
export const bookingSchema = z.strictObject({
  clientId: id,
  serviceId: id,
  employeeId: id,
  date: z.iso.date().refine((d) => d >= "1900-01-01" && d <= "2100-12-31"),
  time,
  status: z.enum(["pending", "confirmed", "completed", "cancelled"]),
})
export const demoSchema = z.strictObject({ action: z.enum(["clear", "seed"]), confirm: z.literal(true) })
export class Problem extends Error {
  status: number
  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

const recordedDay = z.iso
  .date()
  .refine((d) => d >= "1900-01-01" && d <= businessDate(), "Укажите дату не позднее сегодняшней.")
const amount = z.int().min(1).max(10000000)
export const orderSchema = z
  .strictObject({
    clientId: id,
    title: name,
    price: amount,
    status: z.enum(Object.keys(orderStates) as (keyof typeof orderStates)[]),
    created: recordedDay,
    completed: recordedDay.nullable(),
    notes: z.string().trim().max(2000),
  })
  .refine(
    (o) => (o.status === "completed" ? !!o.completed && o.completed >= o.created : o.completed === null),
    "Дата выполнения нужна только для выполненного заказа и должна быть не раньше даты создания.",
  )
export const entrySchema = z.strictObject({
  type: z.enum(["income", "expense"]),
  title: name,
  amount,
  date: recordedDay,
  category: name,
})
