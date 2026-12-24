import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, ArrowUpRight, Plus } from "lucide-react"
import { useCRM, emptyText, shortDate, longDate } from "../lib"
import {
  businessDate,
  businessTime,
  days,
  addDays,
  dayIndex,
  clock,
  asMinutes,
  statusNames,
} from "../../shared/model"
import { Empty } from "./ui"

export function Agenda() {
  const { data, go, open } = useCRM()
  const today = businessDate()
  const [selected, pick] = useState(today)
  const monday = addDays(selected, -dayIndex(selected))
  const dates = days.map((_, i) => addDays(monday, i))
  const entries = data.bookings
    .filter((b) => b.date === selected && b.status !== "cancelled")
    .sort((a, b) => a.time.localeCompare(b.time))
  const [time, update] = useState(businessTime)
  useEffect(() => {
    const timer = setInterval(() => update(businessTime()), 60000)
    return () => clearInterval(timer)
  }, [])
  const first =
    selected === today ? entries.findIndex((b) => clock(asMinutes(b.time) + b.duration) > time) : 0
  const list = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const target = list.current
    if (!target) return
    const visit = target.children[first < 0 ? target.children.length - 1 : first]
    if (!visit) return
    const track = new ResizeObserver(() => {
      target.scrollTop += visit.getBoundingClientRect().top - target.getBoundingClientRect().top
    })
    track.observe(visit)
    return () => track.disconnect()
  }, [selected, first, entries.length])
  return (
    <section className="card agenda">
      <div className="section-head">
        <button
          className="to-calendar"
          onClick={() => go("calendar", selected)}
          title="Перейти в календарь"
        >
          Расписание <ArrowUpRight size={17} />
        </button>
        <div className="week-controls">
          <button
            className="icon"
            aria-label="Новая запись"
            title="Новая запись"
            onClick={() => open({ kind: "booking", initial: { date: selected } })}
          >
            <Plus />
          </button>
          <button
            disabled={addDays(selected, -7) < "1900-01-01"}
            aria-label="Предыдущая неделя"
            onClick={() => pick(addDays(selected, -7))}
          >
            <ChevronLeft />
          </button>
          <button
            className="back-today"
            aria-description="Вернуться к сегодняшней дате"
            title="Вернуться к сегодняшней дате"
            onClick={() => pick(today)}
          >
            {selected === today ? "Сегодня" : shortDate(selected, true)}
          </button>
          <button
            disabled={addDays(selected, 7) > "2100-12-31"}
            aria-label="Следующая неделя"
            onClick={() => pick(addDays(selected, 7))}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="week-ribbon">
        {dates.map((d, i) => (
          <button
            key={d}
            disabled={d < "1900-01-01" || d > "2100-12-31"}
            aria-description={longDate(d)}
            title={longDate(d)}
            aria-pressed={selected === d}
            aria-current={d === today ? "date" : undefined}
            onClick={() => pick(d)}
          >
            <small>{days[i]}</small>
            <b>{+d.slice(8)}</b>
            {data.bookings.some((b) => b.date === d && b.status !== "cancelled") && <i />}
          </button>
        ))}
      </div>
      {entries.length ? (
        <div className="day-list" key={selected} ref={list} aria-label="Визиты на выбранный день">
          {entries.map((b) => {
            const staff = data.employees.find((e) => e.id === b.employeeId)
            const client = data.clients.find((c) => c.id === b.clientId)?.name ?? emptyText
            return (
              <button
                type="button"
                className={"appointment " + b.status}
                key={b.id}
                onClick={() => open({ kind: "booking", item: b })}
                title={statusNames[b.status] + " · " + staff?.name}
              >
                <time>{b.time}</time>
                <div>
                  <b>{client}</b>
                  <span>{b.serviceName}</span>
                </div>
                <ChevronRight size={15} />
              </button>
            )
          })}
        </div>
      ) : (
        <Empty>
          Свободный день
          <button
            className="link"
            onClick={() => open({ kind: "booking", initial: { date: selected } })}
          >
            <Plus size={16} />
            Добавить запись
          </button>
        </Empty>
      )}
    </section>
  )
}
