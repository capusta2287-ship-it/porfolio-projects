import { type PointerEvent, useId, useMemo, useLayoutEffect, useRef, useState } from "react"
import {
  ChevronDown,
  ArrowUpRight,
  UsersRound,
  Wallet,
  ChartNoAxesCombined,
  TrendingDown,
  Banknote,
  Clock,
  CalendarX2,
  ChartColumn,
  ChartSpline,
} from "lucide-react"
import { Delta, Figure } from "./Revenue"
import { series, summary, previous } from "../../shared/stats"
import { financialSeries, financials } from "../../shared/finance"
import { addDays, dayCount, type Status } from "../../shared/model"
import { money, number, shortDate, useCRM } from "../lib"
import { Popover } from "./ui"

type Point = [number, number]
const slope = (a: number, b: number) => (a * b <= 0 ? 0 : (2 * a * b) / (a + b))
function curve(points: Point[]) {
  return points
    .map(([x, y], i) => {
      if (i === 0) return "M" + x + "," + y
      const [px, py] = points[i - 1]
      const dx = (x - px) / 3
      // Limit tangents at local extrema so the curve never overshoots a sample.

      const delta = y - py
      const start = slope(py - (points[i - 2]?.[1] ?? py), delta)
      const finish = slope(delta, (points[i + 1]?.[1] ?? y) - y)
      return "C" + [px + dx, py + start / 3, x - dx, y - finish / 3, x, y].join(",")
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

const indicators = {
  sales: ["Выручка", Wallet],
  profit: ["Прибыль", ChartNoAxesCombined],
  expenses: ["Расходы", TrendingDown],
  clients: ["Клиенты", UsersRound],
  income: ["Доходы", Banknote],
  revenue: ["Выручка услуг", Wallet],
  done: ["Выполнено услуг", Clock],
  average: ["Средний чек", Banknote],
  cancelled: ["Отмены", CalendarX2],
} as const
const layouts = {
  dashboard: ["sales", "profit", "expenses", "clients"],
  finance: ["income", "expenses", "profit", "sales"],
  analytics: ["revenue", "done", "average", "cancelled"],
} as const
export function Metrics({ variant = "analytics" }: { variant?: keyof typeof layouts }) {
  const { data, period, go } = useCRM()
  const snapshot = (p: typeof period) => ({ ...summary(data, p), ...financials(data, p) })
  const now = snapshot(period),
    before = snapshot(previous(period))
  const interval = Math.ceil(dayCount(period) / 16)
  const cash = financialSeries(data, period, interval)
  const points = series(data, period, interval).map((v, i) => ({ ...v, ...cash[i] }))
  return (
    <section className="card finance-metrics" aria-label="Сравнение с предыдущим периодом">
      {layouts[variant].map((key) => {
        const [label, Icon] = indicators[key]
        const currency = ["sales", "profit", "expenses", "income", "revenue", "average"].includes(key)
        const destination = key === "clients" ? "clients" : "finance"
        return (
          <article key={key} className={"metric metric-" + key + (key === "sales" ? " income" : "")}>
            <span>
              <Icon size={16} />
              {label}
            </span>
            <Figure currency={currency} value={now[key]} />
            <div>
              <Delta
                value={now[key]}
                prior={before[key]}
                inverse={key === "cancelled" || key === "expenses"}
              />
              {points.length > 1 && <Spark values={points.map((v) => v[key])} />}
            </div>
            {variant === "dashboard" && (
              <button
                className="hero-label"
                aria-label={"Подробнее · " + label}
                onClick={() => go(destination)}
              />
            )}
          </article>
        )
      })}
    </section>
  )
}
const modes = {
  sales: "Динамика выручки",
  income: "Динамика доходов",
  profit: "Динамика прибыли",
  expenses: "Динамика расходов",
  orders: "Количество заказов",
  count: "Активность записей",
  revenue: "Выручка от услуг",
}
type Metric = keyof typeof modes
function niceMax(value: number) {
  if (value <= 4) return 4
  const quantum = 10 ** Math.floor(Math.log10(value / 4))
  return Math.ceil(value / 4 / quantum) * quantum * 4
}
function Plot({ metric, step, columns }: { metric: Metric; step: number; columns: boolean }) {
  const { data, period } = useCRM()
  const ref = useRef<HTMLDivElement>(null)
  const [{ width, height }, resize] = useState({ width: 600, height: 230 })
  const [hover, setHover] = useState<number | null>(null)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([{ contentRect }]) => {
      resize({
        width: Math.max(160, Math.floor(contentRect.width)),
        height: Math.max(120, Math.floor(contentRect.height)),
      })
    })
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  const [current, past] = useMemo(() => {
    return [period, previous(period)].map((p) => {
      const cash = financialSeries(data, p, step)
      return series(data, p, step).map((v, i) => ({ ...v, ...cash[i] }))
    })
  }, [data, period, step])
  const values = [...current, ...past].map((s) => s[metric])
  const min = Math.min(0, ...values)
  const span = niceMax(Math.max(0, ...values) - min)
  const lower = min < 0 ? Math.floor(min / (span / 4)) * (span / 4) : 0
  const divisions = lower + span < Math.max(...values) ? 5 : 4
  const max = (divisions * span) / 4
  const count = metric === "count" || metric === "orders"
  const top = 30,
    h = height - top - 33,
    left = count ? 30 : width < 360 ? 48 : 60,
    right = width - (columns ? 22 : 14),
    len = current.length
  const x = (i: number) => (len === 1 ? (left + right) / 2 : left + (i * (right - left)) / (len - 1))
  const y = (v: number) => top + h - (h * (v - lower)) / max
  const columnWidth = Math.min(32, ((right - left) / len) * 0.6)
  const points = (s: typeof current): Point[] => s.map((v, i) => [x(i), y(v[metric])])
  const labels = Math.min(len, Math.max(2, Math.floor((right - left) / 75) + 1))
  const labelSet = new Set(
    Array.from({ length: labels }, (_, i) => Math.round((i * (len - 1)) / (labels - 1 || 1))),
  )
  const tick = (v: number): string =>
    v < 0
      ? "−" + tick(-v)
      : v >= 1e9
        ? number(v / 1e9) + " млрд"
        : v >= 1e6
          ? number(v / 1e6) + " млн"
          : v >= 1000
            ? number(+(v / 1000).toFixed(1)) + " тыс."
            : number(v)
  const focus = current.reduce((best, p, i) => (p[metric] > current[best][metric] ? i : best), 0)
  const tip =
    hover === null
      ? len > 1 && current[focus][metric] > 0
        ? focus
        : null
      : Math.min(len - 1, Math.max(0, hover))
  function inspect(e: PointerEvent<HTMLDivElement>) {
    const offset = e.clientX - e.currentTarget.getBoundingClientRect().left
    setHover(Math.round(((offset - left) / (right - left)) * (len - 1)))
  }
  const fmt = count ? number : money
  function bucketLabel(date: string, end: string) {
    const last = addDays(date, step - 1)
    return step === 1 || date === end
      ? shortDate(date)
      : shortDate(date) + " – " + shortDate(last > end ? end : last)
  }
  const id = useId()
  return (
    <div
      className="plot"
      tabIndex={0}
      role="group"
      aria-label="График. Стрелки вправо и влево меняют дату."
      onFocus={() => setHover((index) => index ?? focus)}
      onBlur={() => setHover(null)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault()
          setHover(Math.max(0, Math.min(len - 1, (tip ?? 0) + (e.key === "ArrowLeft" ? -1 : 1))))
        }
      }}
      ref={ref}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") setHover(null)
      }}
      onPointerMove={inspect}
      onPointerDown={inspect}
    >
      <svg
        role="img"
        aria-label="Сравнение с предыдущим периодом"
        viewBox={"0 0 " + width + " " + height}
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="var(--signal)" stopOpacity=".17" />
            <stop offset="1" stopColor="var(--signal)" stopOpacity=".015" />
          </linearGradient>
        </defs>
        {Array.from({ length: divisions + 1 }, (_, i) => i).map((i) => (
          <g key={i}>
            <line
              x1={left}
              x2={right}
              y1={y(lower + (i * span) / 4)}
              y2={y(lower + (i * span) / 4)}
              stroke="#e3e8ec"
              strokeDasharray={lower + (i * span) / 4 ? "4 4" : ""}
            />
            <text x={left - 11} y={y(lower + (i * span) / 4) + 4} textAnchor="end">
              {tick(lower + (i * span) / 4)}
            </text>
          </g>
        ))}
        {current.map(
          (s, i) =>
            labelSet.has(i) && (
              <text
                key={i}
                x={x(i)}
                y={height - 6}
                textAnchor={i === len - 1 && len > 1 ? "end" : "middle"}
              >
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
                height={Math.abs(y(0) - y(s[metric]))}
                y={Math.min(y(0), y(s[metric]))}
                rx="5"
                fill={i ? "var(--signal)" : "#bbc7d7"}
              />
            ))}
          </>
        ) : (
          <>
            {columns ? (
              current.map((item, i) => (
                <rect
                  key={item.date}
                  className={"column" + (tip === i ? " hot" : "")}
                  x={x(i) - columnWidth / 2}
                  width={columnWidth}
                  y={Math.min(y(0), y(item[metric]))}
                  height={Math.abs(y(0) - y(item[metric]))}
                  rx={Math.min(columnWidth / 3, 4)}
                  fill="var(--signal)"
                  opacity={tip === i ? 1 : 0.6}
                />
              ))
            ) : (
              <path
                fill={"url(#" + id + ")"}
                d={curve(points(current)) + "L" + right + " " + y(0) + "H" + left + "Z"}
              />
            )}
            <path
              fill="none"
              d={curve(points(past))}
              stroke="#aab7ca"
              strokeWidth="1.7"
              strokeDasharray="5 5"
              strokeLinecap="round"
            />
            {!columns && (
              <>
                <path
                  fill="none"
                  d={curve(points(current))}
                  stroke="var(--signal)"
                  className="series-line"
                  strokeWidth="2.7"
                  pathLength={1}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {tip !== null && (
                  <line
                    x1={x(tip)}
                    x2={x(tip)}
                    y1={top}
                    y2={top + h}
                    stroke="var(--signal)"
                    opacity=".4"
                    strokeDasharray="3 3"
                  />
                )}
                <circle
                  cx={x(tip ?? len - 1)}
                  cy={y(current[tip ?? len - 1][metric])}
                  r={5}
                  fill="var(--signal)"
                  stroke="white"
                  strokeWidth={2.5}
                />
              </>
            )}
          </>
        )}
      </svg>
      {tip !== null && hover === null && (
        <span
          className="peak"
          style={{
            left: "clamp(43px," + (x(tip) / width) * 100 + "%,100% - 43px)",
            top: (y(current[tip][metric]) / height) * 100 + "%",
          }}
        >
          {fmt(current[tip][metric])}
        </span>
      )}
      {tip !== null && hover !== null && (
        <div
          role="status"
          className="tooltip"
          style={{ left: Math.max(0, Math.min(width - 225, x(tip) - 112)) }}
        >
          {[current[tip], past[tip]].map((s, i) => (
            <div key={s.date}>
              <span>{bucketLabel(s.date, i === 0 ? period.to : previous(period).to)}</span>
              <b>{fmt(s[metric])}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
export function Trend({ fixed, start = "sales" }: { fixed?: Metric; start?: Metric }) {
  const [mode, set] = useState<Metric>(fixed ?? start)
  const { period } = useCRM()
  const [group, select] = useState(1)
  const [chart, style] = useState<"line" | "bars" | null>(null)
  const step = Math.max(dayCount(period) > 100 ? 7 : 1, group)
  const columns = chart ? chart === "bars" : mode === "count" || mode === "orders"
  return (
    <section className={"card chart chart-" + mode}>
      <div className="section-head">
        {fixed ? (
          <h2>{modes[mode]}</h2>
        ) : (
          <Popover
            className="chart-name"
            align="left"
            label={
              <>
                {modes[mode]}
                <ChevronDown size={16} />
              </>
            }
          >
            {(close) => (
              <>
                {(Object.keys(modes) as Metric[]).map((m) => (
                  <button
                    key={m}
                    aria-pressed={mode === m}
                    onClick={() => {
                      set(m)
                      style(null)
                      close()
                    }}
                  >
                    {modes[m]}
                  </button>
                ))}
              </>
            )}
          </Popover>
        )}
        <div className="inline plot-tools">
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
          {dayCount(period) > step && (
            <div className="segmented">
              <button
                aria-pressed={!columns}
                aria-label="Линия"
                className={!columns ? "selected" : ""}
                onClick={() => style("line")}
              >
                <ChartSpline size={16} />
              </button>
              <button
                aria-pressed={columns}
                aria-label="Столбцы"
                className={columns ? "selected" : ""}
                onClick={() => style("bars")}
              >
                <ChartColumn size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="legend">
        <span>Текущий период</span>
        <span>Предыдущий период</span>
      </div>
      <Plot key={mode + step + period.from + period.to} metric={mode} step={step} columns={columns} />
    </section>
  )
}

const statusLabels = {
  completed: "Завершены",
  confirmed: "Подтверждены",
  pending: "Ожидают",
  cancelled: "Отменены",
}
export function StatusRail() {
  const { data, period, go } = useCRM()
  const { count, bookings } = summary(data, period)
  const prior = summary(data, previous(period))
  const [hover, set] = useState<Status | null>(null)
  const items = (Object.keys(statusLabels) as Status[]).map((status) => ({
    status,
    n: bookings.filter((b) => b.status === status).length,
  }))
  const highlight = items.find((i) => i.status === hover)
  return (
    <section className="card status-card">
      <div className="section-head">
        <h2>Записи</h2>
        <button
          className="icon"
          title="Открыть все записи"
          aria-label="Перейти к записям"
          onClick={() => go("bookings")}
        >
          <ArrowUpRight size={19} />
        </button>
      </div>
      <div className="status-total">
        <Figure value={count} />
        <Delta value={count} prior={prior.count} />
        {highlight && count > 0 && (
          <span>
            {Math.round((highlight.n / count) * 100)}% · {statusLabels[highlight.status]}
          </span>
        )}
      </div>
      <div className="rail" role="img" aria-label="Доли записей по статусам">
        {items.map(({ status, n }) => (
          <div
            key={status}
            className={status}
            onPointerEnter={() => set(status)}
            onPointerLeave={() => set(null)}
            style={{
              width: (count ? n / count : 0) * 100 + "%",
              opacity: hover && hover !== status ? 0.28 : 1,
            }}
          />
        ))}
      </div>
      <div className="breakdown">
        {items.map(({ status, n }) => (
          <button
            type="button"
            key={status}
            className={status}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") set(status)
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") set(null)
            }}
            onFocus={() => set(status)}
            onBlur={() => set(null)}
            onClick={() => set(status)}
            title={statusLabels[status] + " · " + (count ? Math.round((n / count) * 100) : 0) + "%"}
          >
            <i />
            {statusLabels[status]}
            <b>{number(n)}</b>
          </button>
        ))}
      </div>
    </section>
  )
}
