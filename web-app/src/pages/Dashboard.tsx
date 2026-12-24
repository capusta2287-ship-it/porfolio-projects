import { useEffect, useState } from "react"
import {
  CalendarPlus,
  Check,
  Plus,
  ShoppingBag,
  Wallet,
  ChevronDown,
  UserPlus,
  Scissors,
  CalendarX2,
  Settings,
  UsersRound,
} from "lucide-react"
import { useCRM, relativeTime, longDate, number, money, shortDate } from "../lib"
import { businessDate } from "../../shared/model"
import { financials } from "../../shared/finance"
import { Delta } from "../components/Revenue"
import { summary, totals, previous } from "../../shared/stats"
import { Heading, PeriodPicker, More, Empty, Avatar, Popover } from "../components/ui"
import { OrderMix } from "../components/OrderMix"
import { OrderRows } from "./Orders"
import { Attention } from "../components/Alerts"
import { Agenda } from "../components/Agenda"
import { Metrics, Trend, StatusRail } from "../components/Charts"
import { BookingRows } from "./Lists"

const eventIcons = {
  bookings: CalendarPlus,
  orders: ShoppingBag,
  finance: Wallet,
  clients: UserPlus,
  employees: UsersRound,
  services: Scissors,
  settings: Settings,
  cancelled: CalendarX2,
  completed: Check,
}
export function Activity({ all = false }: { all?: boolean }) {
  const { data } = useCRM()
  const [, tick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => tick((v) => v + 1), 60000)
    return () => clearInterval(timer)
  }, [])
  return (
    <div className="events">
      {!data.events.length ? (
        <Empty>Действий пока нет</Empty>
      ) : (
        data.events.slice(0, all ? 100 : 5).map((e) => {
          const Icon = eventIcons[e.kind]
          return (
            <div className={"event event-" + e.kind} key={e.id}>
              <span className="tile">
                <Icon size={16} />
              </span>
              <div>
                <b>{e.title}</b>
                <span>{e.detail}</span>
              </div>
              <time title={new Date(e.at).toLocaleString("ru-RU", { timeZone: "Europe/Moscow" })}>
                {relativeTime(e.at)}
              </time>
            </div>
          )
        })
      )}
    </div>
  )
}
export function Dashboard() {
  const { data, go, open } = useCRM()
  return (
    <>
      <Heading title="Обзор бизнеса" subtitle={longDate(businessDate())}>
        <PeriodPicker />
        <div className="quick">
          <button className="btn primary" onClick={() => open({ kind: "order" })}>
            <Plus />
            Новый заказ
          </button>
          <Popover className="btn primary" title="Быстрые действия" label={<ChevronDown size={16} />}>
            {(close) => (
              <>
                {(
                  [
                    ["booking", "Новая запись", CalendarPlus],
                    ["client", "Добавить клиента", UserPlus],
                    ["entry", "Новая операция", Wallet],
                  ] as const
                ).map(([kind, label, Icon]) => (
                  <button
                    key={kind}
                    onClick={() => {
                      close()
                      open({ kind })
                    }}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                ))}
              </>
            )}
          </Popover>
        </div>
      </Heading>
      <Metrics variant="dashboard" />
      <div className="dashboard-grid">
        <Trend />
        <OrderMix />
        <section className="card recent">
          <div className="section-head">
            <h2>Последние заказы</h2>
            <More onClick={() => go("orders")}>Все заказы</More>
          </div>
          <OrderRows short rows={data.orders.slice(0, 5)} />
        </section>
        <section className="card activity">
          <div className="section-head">
            <h2>Последние действия</h2>
            <More onClick={() => open({ kind: "events" })}>Все</More>
          </div>
          <Activity />
        </section>
        <section className="card recent">
          <div className="section-head">
            <h2>Последние записи</h2>
            <More onClick={() => go("bookings")}>Все записи</More>
          </div>
          <BookingRows rows={data.bookings.slice(0, 5)} short />
        </section>
        <Agenda />
        <StatusRail />
        <section className="card padded">
          <div className="section-head">
            <h2>Требуют внимания</h2>
            <More onClick={() => open({ kind: "alerts" })}>Все</More>
          </div>
          <Attention />
        </section>
      </div>
    </>
  )
}
function Comparison() {
  const { data, period } = useCRM()
  const measures = [
    ["sales", "Выручка", money],
    ["income", "Все доходы", money],
    ["expenses", "Расходы", money],
    ["profit", "Прибыль", money],
    ["orders", "Создано заказов", number],
    ["fresh", "Новые клиенты", number],
    ["clients", "Клиенты на конец периода", number],
  ] as const
  const [now, before] = [period, previous(period)].map((p) => ({
    ...summary(data, p),
    ...financials(data, p),
    range:
      p.from === p.to
        ? shortDate(p.to, true)
        : shortDate(p.from, p.from.slice(0, 4) !== p.to.slice(0, 4)) + " — " + shortDate(p.to, true),
  }))
  return (
    <section className="card padded comparison" aria-labelledby="period-comparison">
      <h2 id="period-comparison">Сравнение периодов</h2>
      <div className="compare-row">
        <span>Показатель</span>
        <span>{now.range}</span>
        <span>{before.range}</span>
        <span>Изменение</span>
      </div>
      {measures.map(([key, title, format]) => (
        <div key={key} className="compare-row">
          <b>{title}</b>
          <strong>{format(now[key])}</strong>
          <span>{format(before[key])}</span>
          <Delta value={now[key]} prior={before[key]} inverse={key === "expenses"} />
        </div>
      ))}
    </section>
  )
}

export function Analytics() {
  const { data, period } = useCRM()
  const { bookings, revenue } = summary(data, period)
  const byService = data.services
    .map((s) => ({ ...s, ...totals(bookings.filter((b) => b.serviceId === s.id)) }))
    .filter((s) => s.done)
    .sort((a, b) => b.done - a.done)
  return (
    <>
      <Heading title="Аналитика" subtitle="Визиты, продажи и результаты по периодам">
        <PeriodPicker />
      </Heading>
      <Metrics />
      <div className="two-col">
        <Trend fixed="revenue" />
        <Trend fixed="count" />
      </div>
      <Comparison />
      <div className="two-col">
        <section className="card padded report">
          <h2>Популярные услуги</h2>
          {!byService.length ? (
            <Empty>Нет завершённых визитов</Empty>
          ) : (
            byService.map((s, index) => (
              <div key={s.id} className="rank">
                <div>
                  <b>
                    <small>{String(index + 1).padStart(2, "0")}</small>
                    {s.name}
                  </b>
                  <span>
                    {s.done} · {money(s.revenue)}
                  </span>
                </div>
                <progress aria-label={s.name} value={s.done} max={byService[0].done} />
              </div>
            ))
          )}
        </section>
        <section className="card padded report">
          <h2>Эффективность сотрудников</h2>
          <div className="scroll" tabIndex={0} role="region" aria-label="Результаты по сотрудникам">
            <table>
              <thead>
                <tr>
                  <th>Сотрудник</th>
                  <th>Визиты</th>
                  <th>Выручка</th>
                  <th>Доля</th>
                </tr>
              </thead>
              <tbody>
                {data.employees
                  .map((e) => ({ ...e, ...totals(bookings.filter((b) => b.employeeId === e.id)) }))
                  .sort((a, b) => b.revenue - a.revenue)
                  .map((e) => (
                    <tr key={e.id}>
                      <td>
                        <div className="person">
                          <Avatar name={e.name} />
                          {e.name}
                        </div>
                      </td>
                      <td>
                        {e.done} из {e.count}
                      </td>
                      <td>{money(e.revenue)}</td>
                      <td>
                        <span
                          className="share"
                          style={{
                            backgroundSize: (revenue ? (100 * e.revenue) / revenue : 0) + "% 3px",
                          }}
                        >
                          {revenue ? number(Math.round((100 * e.revenue) / revenue)) : 0}%
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          {!data.employees.length && <Empty />}
        </section>
      </div>
    </>
  )
}
