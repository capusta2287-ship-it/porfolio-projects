import { useId, useLayoutEffect, useRef, useState } from "react"
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarCheck2,
  ChevronDown,
  UsersRound,
  UserRoundPlus,
  Wallet,
  ChartNoAxesCombined,
  CheckCheck,
} from "lucide-react"
import { series, summary, previous } from "../../shared/stats"
import { dayCount, statusNames, type Status } from "../../shared/model"
import { money, number, shortDate, useCRM } from "../lib"
import { Popover } from "./ui"

type Point = [number, number]
function curve(points: Point[]) {
  return points
    .map(([x, y], i) => {
      if (i === 0) return "M" + x + "," + y
      const [px, py] = points[i - 1]
      const dx = (x - px) * 0.43
      return "C" + [px + dx, py, x - dx, y, x, y].join(",")
    })
    .join(" ")
}
function Spark({ values }: { values: number[] }) {
  const id = useId()
  const min = Math.min(...values),
    range = Math.max(...values) - min
  const coords: Point[] = values.map((v, i) => [
    (i * 100) / (values.length - 1 || 1),
    range ? 35 - (31 * (v - min)) / range : 27,
  ])
  const d = curve(coords)
  return (
    <svg className="spark" viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".23" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
        </linearGradient>
      </defs>
      <path d={d + " L100 44 H0Z"} fill={"url(#" + id + ")"} />
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
      />
    </svg>
  )
}
export function Metrics({ finance = false }: { finance?: boolean }) {
  const { data, period } = useCRM()
  const now = summary(data, period),
    before = summary(data, previous(period))
  const steps = series(data, period, Math.ceil(dayCount(period) / 14))
  const cards = finance
    ? ([
        ["revenue", "Выручка", Wallet, "violet"],
        ["done", "Выполнено услуг", CheckCheck, "blue"],
        ["average", "Средний чек", ChartNoAxesCombined, "mint"],
        ["cancelled", "Отмены", CalendarCheck2, "orange"],
      ] as const)
    : ([
        ["revenue", "Выручка", Wallet, "violet"],
        ["count", "Записи", CalendarCheck2, "blue"],
        ["clients", "Всего клиентов", UsersRound, "mint"],
        ["fresh", "Новые клиенты", UserRoundPlus, "orange"],
      ] as const)
  return (
    <div className="metrics">
      {cards.map(([key, title, Icon, tone]) => {
        const diff = before[key] ? ((now[key] - before[key]) / before[key]) * 100 : null
        const good = (diff ?? 0) * (key === "cancelled" ? -1 : 1) >= 0
        const values = steps.map((s) => s[key])
        return (
          <article key={key} className={"card metric " + tone}>
            <div className="metric-name">
              <span className="tile">
                <Icon size={19} />
              </span>
              {title}
            </div>
            <strong>
              {key === "revenue" || key === "average" ? money(now[key]) : number(now[key])}
            </strong>
            <div className="delta-row" title={"За предыдущий период — " + number(before[key])}>
              <span className={"change " + (!diff ? "neutral" : good ? "up" : "down")}>
                {!!diff && (diff > 0 ? <ArrowUpRight /> : <ArrowDownRight />)}
                {diff === null
                  ? "—"
                  : Math.abs(diff).toLocaleString("ru-RU", { maximumFractionDigits: 1 }) + "%"}
              </span>
            </div>
            {values.length > 1 && <Spark values={values} />}
          </article>
        )
      })}
    </div>
  )
}
function niceMax(value: number) {
  if (value <= 4) return 4
  const quantum = 10 ** Math.floor(Math.log10(value / 4))
  return Math.ceil(value / 4 / quantum) * quantum * 4
}
function Plot({ metric, step }: { metric: "count" | "revenue"; step: number }) {
  const { data, period } = useCRM()
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(600)
  const [hover, setHover] = useState<number | null>(null)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)))
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  const current = series(data, period, step),
    past = series(data, previous(period), step)
  const max = niceMax(Math.max(...[...current, ...past].map((s) => s[metric])))
  const h = 184,
    top = 12,
    left = metric === "count" ? 29 : 54,
    right = width - 15,
    len = current.length
  const x = (i: number) => (len === 1 ? (left + right) / 2 : left + (i * (right - left)) / (len - 1))
  const y = (v: number) => top + h - (h * v) / max
  const points = (s: typeof current): Point[] => s.map((v, i) => [x(i), y(v[metric])])
  const labels = Math.min(len, Math.max(2, Math.floor((right - left) / 75) + 1))
  const labelSet = new Set(
    Array.from({ length: labels }, (_, i) => Math.round((i * (len - 1)) / (labels - 1 || 1))),
  )
  const tick = (v: number) =>
    v >= 1e6 ? number(v / 1e6) + " млн" : v >= 1000 ? number(v / 1000) + " тыс." : number(v)
  const tip = hover === null ? null : Math.min(len - 1, Math.max(0, hover))
  const fmt = metric === "count" ? number : money
  const id = useId()
  return (
    <div
      className="plot"
      ref={ref}
      onPointerLeave={() => setHover(null)}
      onPointerMove={(e) => {
        const offset = e.clientX - e.currentTarget.getBoundingClientRect().left
        setHover(Math.round(((offset - left) / (right - left)) * (len - 1)))
      }}
    >
      <svg
        role="img"
        aria-label="Сравнение с предыдущим периодом"
        viewBox={"0 0 " + width + " 230"}
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="var(--primary)" stopOpacity=".22" />
            <stop offset="1" stopColor="var(--primary)" stopOpacity=".015" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <line
              x1={left}
              x2={right}
              y1={y((i * max) / 4)}
              y2={y((i * max) / 4)}
              stroke="#e8eaf2"
              strokeDasharray={i ? "4 4" : ""}
            />
            <text x={left - 11} y={y((i * max) / 4) + 4} textAnchor="end">
              {tick((i * max) / 4)}
            </text>
          </g>
        ))}
        {current.map(
          (s, i) =>
            labelSet.has(i) && (
              <text key={i} x={x(i)} y={222} textAnchor={i === len - 1 && len > 1 ? "end" : "middle"}>
                {shortDate(s.date)}
              </text>
            ),
        )}
        {len === 1 ? (
          <>
            {[past[0], current[0]].map((s, i) => (
              <rect
                key={i}
                x={x(0) - 52 + i * 56}
                width="48"
                height={h + top - y(s[metric])}
                y={y(s[metric])}
                rx="5"
                fill={i ? "var(--primary)" : "#c6c1fc"}
              />
            ))}
          </>
        ) : (
          <>
            <path
              fill={"url(#" + id + ")"}
              d={curve(points(current)) + "L" + right + " " + (h + top) + "H" + left + "Z"}
            />
            <path
              fill="none"
              d={curve(points(past))}
              stroke="#bdb6fa"
              strokeWidth="2.2"
              strokeDasharray="5 6"
              strokeLinecap="round"
            />
            <path
              fill="none"
              d={curve(points(current))}
              stroke="var(--primary)"
              strokeWidth="3"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {tip !== null && (
              <line
                x1={x(tip)}
                x2={x(tip)}
                y1={top}
                y2={top + h}
                stroke="var(--primary)"
                opacity=".4"
                strokeDasharray="3 3"
              />
            )}
            <circle
              cx={x(tip ?? len - 1)}
              cy={y(current[tip ?? len - 1][metric])}
              r={5}
              fill="var(--primary)"
              stroke="white"
              strokeWidth={2}
            />
          </>
        )}
      </svg>
      {tip !== null && (
        <div className="tooltip" style={{ left: Math.max(0, Math.min(width - 158, x(tip) - 76)) }}>
          {[current[tip], past[tip]].map((s) => (
            <div key={s.date}>
              <span>{shortDate(s.date)}</span>
              <b>{fmt(s[metric])}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
export function Trend({ fixed }: { fixed?: "count" | "revenue" }) {
  const [mode, set] = useState<"count" | "revenue">(fixed ?? "revenue")
  const { period } = useCRM()
  const [group, select] = useState(1)
  const step = Math.max(dayCount(period) > 100 ? 7 : 1, group)
  const names = { revenue: "Динамика выручки", count: "Активность записей" }
  return (
    <section className="card chart">
      <div className="section-head">
        {fixed ? (
          <h2>{names[mode]}</h2>
        ) : (
          <Popover
            className="chart-name"
            align="left"
            label={
              <>
                {names[mode]}
                <ChevronDown size={16} />
              </>
            }
          >
            {(close) => (
              <>
                {(["revenue", "count"] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      set(m)
                      close()
                    }}
                  >
                    {names[m]}
                  </button>
                ))}
              </>
            )}
          </Popover>
        )}
        <select
          aria-label="Интервал графика"
          className="small"
          value={step}
          onChange={(e) => select(+e.target.value)}
        >
          <option value="1" disabled={dayCount(period) > 100}>
            По дням
          </option>
          <option value="7">По неделям</option>
        </select>
      </div>
      <div className="legend">
        <span>Текущий период</span>
        <span>Предыдущий период</span>
      </div>
      <Plot metric={mode} step={step} />
    </section>
  )
}
export function Donut() {
  const { data, period } = useCRM()
  const { count, bookings } = summary(data, period)
  const [hover, set] = useState<Status | null>(null)
  const items = (["completed", "confirmed", "pending", "cancelled"] as const).map((status) => ({
    status,
    n: bookings.filter((b) => b.status === status).length,
  }))
  let offset = 0
  const active = items.find((i) => i.status === hover)
  return (
    <section className="card donut-card">
      <h2>Статусы записей</h2>
      <div className="donut-area">
        <div className="donut">
          <svg viewBox="0 0 160 160" aria-label="Распределение записей по статусам" role="img">
            {!count && <circle cx="80" cy="80" r="67" fill="none" stroke="#f0f1f8" strokeWidth="19" />}
            {items.map(({ status, n }) => {
              if (!n) return null
              const size = (100 * n) / count,
                gap = size === 100 ? 0 : Math.min(size / 3, 0.65)
              const start = offset
              offset += size
              return (
                <circle
                  key={status}
                  className={status}
                  cx="80"
                  cy="80"
                  r="67"
                  fill="none"
                  stroke="var(--dot)"
                  strokeWidth={hover === status ? 23 : 19}
                  transform="rotate(-90 80 80)"
                  strokeDasharray={size - gap + " " + (100 - size + gap)}
                  strokeDashoffset={-start - gap / 2}
                  pathLength={100}
                  onPointerEnter={() => set(status)}
                  onPointerLeave={() => set(null)}
                />
              )
            })}
          </svg>
          <div>
            <b>{active ? number(active.n) : number(count)}</b>
            <span>
              {active && count ? number(Math.round((active.n / count) * 100)) + "%" : "Всего записей"}
            </span>
          </div>
        </div>
        <div className="status-list">
          {items.map(({ status, n }) => (
            <div
              key={status}
              className={status}
              onPointerEnter={() => set(status)}
              onPointerLeave={() => set(null)}
            >
              <i />
              {status === "pending" ? "Ожидают" : statusNames[status].slice(0, -1) + "ы"}
              <b>{number(n)}</b>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
