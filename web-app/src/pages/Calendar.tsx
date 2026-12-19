import { useState, useEffect } from "react"
import { ChevronLeft, ChevronRight, Plus } from "lucide-react"
import {
  addDays,
  asMinutes,
  businessDate,
  businessTime,
  clock,
  dayIndex,
  days,
  works,
  type Employee,
  type Booking,
} from "../../shared/model"
import { shortDate, useCRM, emptyText } from "../lib"
import { Heading, Empty, Avatar } from "../components/ui"

export function Calendar() {
  const { data, open, calendarDate } = useCRM()
  const { settings, employees } = data
  const [now, tick] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])
  const today = businessDate(now)
  const currentMinute = asMinutes(businessTime(now))
  const [date, setDate] = useState(calendarDate ?? today)
  const [view, setView] = useState(settings.view)
  const [filter, choose] = useState(0)
  const week = view === "week"
  const start = week ? addDays(date, -dayIndex(date)) : date
  const end = week ? addDays(start, 6) : date
  const staff = employees.filter((e) => !filter || e.id === filter)
  const selected = staff[0]
  const bookings = data.bookings.filter(
    (b) =>
      b.status !== "cancelled" &&
      b.date >= start &&
      b.date <= end &&
      ((!week && !filter) || b.employeeId === selected?.id),
  )
  const step = settings.step
  const first =
    Math.floor(Math.min(asMinutes(settings.open), ...bookings.map((b) => asMinutes(b.time))) / step) *
    step
  const last =
    Math.ceil(
      Math.max(asMinutes(settings.close), ...bookings.map((b) => asMinutes(b.time) + b.duration)) / step,
    ) * step
  const slots = Array.from({ length: (last - first) / step }, (_, i) => first + i * step)
  const unit = step === 15 ? 32 : step === 30 ? 43 : 70
  const height = slots.length * unit
  const pixels = (min: number) => ((min - first) / step) * unit
  const cols = week
    ? Array.from({ length: 7 }, (_, i) => ({ date: addDays(start, i), employee: selected }))
    : staff.map((employee) => ({ date, employee }))
  function shift(n: number) {
    const next = addDays(date, n * (week ? 7 : 1))
    if (next >= "1900-01-01" && next <= "2100-12-31") setDate(next)
  }
  function changeView(next: "day" | "week") {
    if (next === "week" && !filter) choose(selected?.id ?? 0)
    setView(next)
  }
  function column(d: string, e: Employee) {
    const visits = bookings
      .filter((b) => b.date === d && b.employeeId === e.id)
      .sort((a, b) => a.time.localeCompare(b.time))
    function visit(b: Booking) {
      const visitHeight = (b.duration * unit) / step - 2
      const size = visitHeight < 36 ? " mini" : visitHeight < 63 ? " brief" : ""
      const c = data.clients.find((c) => c.id === b.clientId)?.name ?? emptyText
      const range = b.time + "–" + clock(asMinutes(b.time) + b.duration)
      return (
        <button
          key={b.id}
          className={"visit " + b.status + size}
          style={{ top: pixels(asMinutes(b.time)) + 1, height: visitHeight }}
          aria-label={range + " · " + c + " · " + b.serviceName}
          title={range + " · " + c + " · " + b.serviceName}
          onClick={() => open({ kind: "booking", item: b })}
        >
          <b>{range}</b>
          <span>{c}</span>
          <span>{b.serviceName}</span>
        </button>
      )
    }
    return (
      <div key={d + "-" + e.id} className="calendar-column" style={{ height }}>
        {d === today && currentMinute >= first && currentMinute < last && (
          <div className="now-line" style={{ top: pixels(currentMinute) }} />
        )}
        {slots.map((t) => {
          const from = Math.max(t, asMinutes(settings.open), asMinutes(e.open))
          const to = Math.min(t + step, asMinutes(settings.close), asMinutes(e.close))
          const active = from < to && works(e, d, from, to) && works(settings, d, from, to)
          const free: { from: number; to: number }[] = []
          let cursor = from
          if (active) {
            for (const visit of visits) {
              const start = asMinutes(visit.time),
                end = start + visit.duration
              if (start >= to || end <= cursor) continue
              if (start > cursor) free.push({ from: cursor, to: start })
              cursor = Math.max(cursor, end)
            }
            if (cursor < to) free.push({ from: cursor, to })
          }
          return (
            <div className="slot" key={t} style={{ height: unit }}>
              {free.map((span) => (
                <button
                  key={span.from}
                  style={{
                    top: ((span.from - t) * unit) / step,
                    height: ((span.to - span.from) * unit) / step,
                  }}
                  title={"Создать запись · " + e.name + " · " + clock(span.from)}
                  aria-label={e.name + " " + d + " " + clock(span.from)}
                  onClick={() =>
                    open({
                      kind: "booking",
                      initial: { employeeId: e.id, time: clock(span.from), date: d },
                    })
                  }
                >
                  <Plus size={14} />
                  {clock(span.from)}
                </button>
              ))}
            </div>
          )
        })}
        {visits.map(visit)}
      </div>
    )
  }
  return (
    <>
      <Heading title="Календарь" subtitle={"Записей в расписании — " + bookings.length + " · МСК"}>
        <button
          className="btn primary"
          onClick={() =>
            open({ kind: "booking", initial: { date, employeeId: filter || (week ? selected?.id : 0) } })
          }
        >
          <Plus />
          Новая запись
        </button>
      </Heading>
      <section className="card schedule">
        <div className="filters">
          <button className="btn" onClick={() => setDate(today)}>
            Сегодня
          </button>
          <div className="inline">
            <button className="icon" aria-label="Предыдущая дата" onClick={() => shift(-1)}>
              <ChevronLeft size={18} />
            </button>
            <label className="date-nav">
              {week
                ? shortDate(start) + " – " + shortDate(end, true)
                : days[dayIndex(date)] + ", " + shortDate(date, true)}
              <input
                type="date"
                aria-label="Перейти к дате"
                min="1900-01-01"
                max="2100-12-31"
                value={date}
                onClick={(e) => e.currentTarget.showPicker?.()}
                onChange={(e) => {
                  if (e.target.value && e.target.validity.valid) setDate(e.target.value)
                }}
              />
            </label>
            <button className="icon" aria-label="Следующая дата" onClick={() => shift(1)}>
              <ChevronRight size={18} />
            </button>
          </div>
          <span style={{ flex: 1 }} />
          <select
            value={week ? (selected?.id ?? "") : filter}
            aria-label="Сотрудник"
            onChange={(e) => choose(+e.target.value)}
          >
            {!week && <option value={0}>Все сотрудники</option>}
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
          <div className="segmented">
            <button className={!week ? "selected" : ""} onClick={() => changeView("day")}>
              День
            </button>
            <button className={week ? "selected" : ""} onClick={() => changeView("week")}>
              Неделя
            </button>
          </div>
        </div>
        {!week && (
          <div className="date-line">
            {days.map((name, i) => {
              const d = addDays(date, i - dayIndex(date))
              const count = data.bookings.filter(
                (b) => b.date === d && b.status !== "cancelled" && (!filter || b.employeeId === filter),
              ).length
              return (
                <button
                  key={d}
                  disabled={d < "1900-01-01" || d > "2100-12-31"}
                  aria-pressed={d === date}
                  onClick={() => setDate(d)}
                  title={shortDate(d, true) + " · Визиты: " + count}
                >
                  <small>{name}</small>
                  <b>{+d.slice(8)}</b>
                  <span>{count}</span>
                </button>
              )
            })}
          </div>
        )}
        <div className="cal-key">
          <span className="confirmed">
            <i />
            Подтверждена
          </span>
          <span className="pending">
            <i />
            Ожидает
          </span>
          <span className="completed">
            <i />
            Завершена
          </span>
          <span className="free">
            <i />
            Свободно
          </span>
          <span className="closed">
            <i />
            Нерабочее время
          </span>
        </div>
        {!selected ? (
          <Empty>Сначала добавьте сотрудников</Empty>
        ) : (
          <div className="calendar-scroll">
            <div
              className="calendar-grid"
              style={{
                gridTemplateColumns:
                  "64px repeat(" + cols.length + ",minmax(" + (week ? 130 : 175) + "px,1fr))",
              }}
            >
              <div className="cal-head corner">МСК</div>
              {cols.map(({ date: d, employee: e }) => (
                <button
                  key={e.id + "-" + d}
                  className={"cal-head" + (week && d === today ? " current" : "")}
                  onClick={() => {
                    choose(e.id)
                    setDate(d)
                    setView(week ? "day" : "week")
                  }}
                >
                  {week ? (
                    <>
                      {days[dayIndex(d)]}, {shortDate(d)}
                    </>
                  ) : (
                    <>
                      <Avatar name={e.name} />
                      {e.name}
                    </>
                  )}
                </button>
              ))}
              <div className="hours">
                {slots.map((t) => (
                  <div key={t} style={{ height: unit }}>
                    {clock(t)}
                  </div>
                ))}
              </div>
              {cols.map(({ date: d, employee: e }) => column(d, e))}
            </div>
          </div>
        )}
      </section>
    </>
  )
}
