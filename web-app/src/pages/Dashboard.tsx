import { useEffect, useState } from "react"
import {
  CalendarPlus,
  Check,
  Plus,
  UserPlus,
  Scissors,
  CalendarX2,
  Settings,
  UsersRound,
} from "lucide-react"
import { useCRM, relativeTime, longDate, number, money } from "../lib"
import { businessDate } from "../../shared/model"
import { summary, totals } from "../../shared/stats"
import { Heading, PeriodPicker, More, Empty, Avatar } from "../components/ui"
import { Revenue } from "../components/Revenue"
import { Agenda } from "../components/Agenda"
import { Metrics, Trend, StatusRail } from "../components/Charts"
import { BookingRows } from "./Lists"

const eventIcons = {
  bookings: CalendarPlus,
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
        <button className="btn primary" onClick={() => open({ kind: "booking" })}>
          <Plus />
          Новая запись
        </button>
      </Heading>
      <div className="dashboard-grid">
        <div className="overview-lane">
          <Revenue />
          <Trend />
        </div>
        <div className="day-lane">
          <Agenda />
          <StatusRail />
        </div>
        <section className="card recent">
          <div className="section-head">
            <h2>Последние записи</h2>
            <More onClick={() => go("bookings")}>Все записи</More>
          </div>
          <BookingRows rows={data.bookings.slice(0, 5)} short />
        </section>
        <section className="card activity">
          <div className="section-head">
            <h2>Последние действия</h2>
            <More onClick={() => open({ kind: "events" })}>Все</More>
          </div>
          <Activity />
        </section>
      </div>
    </>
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
      <Heading title="Аналитика" subtitle="В выручку входят только завершённые визиты">
        <PeriodPicker />
      </Heading>
      <Metrics />
      <div className="two-col">
        <Trend fixed="revenue" />
        <Trend fixed="count" />
      </div>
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
                <progress value={s.done} max={byService[0].done} />
              </div>
            ))
          )}
        </section>
        <section className="card padded report">
          <h2>Эффективность сотрудников</h2>
          <div className="scroll">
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
