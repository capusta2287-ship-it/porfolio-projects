import { CalendarClock, Package, TrendingDown, ChevronRight, Bell } from "lucide-react"
import { businessDate, addDays, type Data, type Period } from "../../shared/model"
import { financials } from "../../shared/finance"
import { type Panel, money, useCRM, emptyText, shortDate, dateTime } from "../lib"
import { Empty, Modal } from "./ui"

export function alertsFor(data: Data, period: Period) {
  const { settings } = data,
    today = businessDate()
  const alerts: { id: string; title: string; description: string; panel?: Panel; Icon: typeof Bell }[] =
    []
  const names = new Map(data.clients.map((c) => [c.id, c.name]))
  if (settings.notifyFinance) {
    const balance = financials(data, period)
    if (balance.profit < 0)
      alerts.push({
        id: "loss" + period.from + period.to + balance.profit,
        title: "Расходы выше доходов",
        description:
          shortDate(period.from) + " – " + shortDate(period.to) + " · " + money(-balance.profit),
        Icon: TrendingDown,
      })
  }
  if (settings.notifyBookings) {
    for (const b of data.bookings
      .filter((b) => b.status === "pending" && b.date >= today && b.date <= addDays(today, 1))
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))) {
      alerts.push({
        id: "b" + b.id + b.date + b.time,
        title: "Подтвердите визит · " + dateTime(b),
        description: (names.get(b.clientId ?? 0) ?? emptyText) + " · " + b.serviceName,
        panel: { kind: "booking", item: b },
        Icon: CalendarClock,
      })
    }
  }
  if (settings.notifyOrders) {
    for (const o of data.orders.filter(
      (o) => o.status === "new" || (o.status === "processing" && o.created <= addDays(today, -7)),
    )) {
      alerts.push({
        id: "o" + o.id + o.status,
        title: (o.status === "new" ? "Новый заказ №" : "В работе от 7 дней · №") + o.id,
        description: o.title + " · " + money(o.price),
        panel: { kind: "order", item: o },
        Icon: Package,
      })
    }
  }
  return alerts
}
export function Attention({ all = false }: { all?: boolean }) {
  const { data, period, open, go } = useCRM()
  const alerts = alertsFor(data, period)
  return (
    <div className="attention">
      {!alerts.length ? (
        <Empty>Срочных задач нет</Empty>
      ) : (
        alerts.slice(0, all ? undefined : 4).map(({ id, Icon, title, description, panel }) => (
          <button key={id} onClick={() => (panel ? open(panel) : go("finance"))}>
            <Icon size={18} />
            <span>
              <b>{title}</b>
              <small>{description}</small>
            </span>
            <ChevronRight size={15} />
          </button>
        ))
      )}
    </div>
  )
}
export function Alerts({ children }: { children: React.ReactNode }) {
  return (
    <Modal title="Уведомления" drawer wide>
      <div className="profile">
        <h3>Требуют внимания</h3>
        <Attention all />
        <h3>Последние действия</h3>
        {children}
      </div>
    </Modal>
  )
}
