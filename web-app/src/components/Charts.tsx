import { type PointerEvent, useId, useMemo, useLayoutEffect, useRef, useState } from "react"
import { ChevronDown, ArrowUpRight } from "lucide-react"
import { Delta, Figure } from "./Revenue"
import { series, summary, previous } from "../../shared/stats"
import { dayCount, type Status } from "../../shared/model"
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
export function Metrics() {
  const { data, period } = useCRM()
  const now = summary(data, period),
    before = summary(data, previous(period))
  const steps = series(data, period, Math.ceil(dayCount(period) / 14))
  const cards = [
    ["revenue", "Выручка"],
    ["done", "Выполнено услуг"],
    ["average", "Средний чек"],
    ["cancelled", "Отмены"],
  ] as const
  return (
    <div className="card finance-metrics">
      {cards.map(([key, title]) => (
        <article key={key} className={"metric metric-" + key}>
          <span>{title}</span>
          <Figure currency={key === "average" || key === "revenue"} value={now[key]} />
          <div>
            <Delta value={now[key]} prior={before[key]} inverse={key === "cancelled"} />
            {steps.length > 1 && <Spark values={steps.map((s) => s[key])} />}
          </div>
        </article>
      ))}
    </div>
  )
}
function Column({
  x,
  y,
  base,
  width,
  active,
}: {
  x: number
  y: number
  base: number
  width: number
  active: boolean
}) {
  const depth = Math.min(5, width * 0.32)
  if (y >= base) return null
  const shift = depth * 0.76
  const left = x - width / 2,
    right = x + width / 2
  return (
    <g className={"column" + (active ? " hot" : "")}>
      <rect x={left} y={y} width={width} height={base - y} fill="var(--front)" />
      <path
        d={
          "M" +
          left +
          " " +
          y +
          "l" +
          depth +
          " " +
          -shift +
          "h" +
          width +
          "l" +
          -depth +
          " " +
          shift +
          "Z"
        }
        fill="var(--top)"
      />
      <path
        d={
          "M" +
          right +
          " " +
          y +
          "l" +
          depth +
          " " +
          -shift +
          "V" +
          (base - shift) +
          "l" +
          -depth +
          " " +
          shift +
          "Z"
        }
        fill="var(--edge)"
      />
    </g>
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
  const [current, past] = useMemo(
    () => [series(data, period, step), series(data, previous(period), step)],
    [data, period, step],
  )
  const max = niceMax(Math.max(...[...current, ...past].map((s) => s[metric])))
  const columns = metric === "count"
  const top = 24,
    h = height - top - 30,
    left = metric === "count" ? 43 : 54,
    right = width - (columns ? 25 : 15),
    len = current.length
  const x = (i: number) => (len === 1 ? (left + right) / 2 : left + (i * (right - left)) / (len - 1))
  const y = (v: number) => top + h - (h * v) / max
  const columnWidth = Math.min(36, ((right - left) / len) * 0.56)
  const points = (s: typeof current): Point[] => s.map((v, i) => [x(i), y(v[metric])])
  const labels = Math.min(len, Math.max(2, Math.floor((right - left) / 75) + 1))
  const labelSet = new Set(
    Array.from({ length: labels }, (_, i) => Math.round((i * (len - 1)) / (labels - 1 || 1))),
  )
  const tick = (v: number) =>
    v >= 1e9
      ? number(v / 1e9) + " млрд"
      : v >= 1e6
        ? number(v / 1e6) + " млн"
        : v >= 1000
          ? number(v / 1000) + " тыс."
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
  const fmt = metric === "count" ? number : money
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
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <line
              x1={left}
              x2={right}
              y1={y((i * max) / 4)}
              y2={y((i * max) / 4)}
              stroke="#e7e6e2"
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
                height={h + top - y(s[metric])}
                y={y(s[metric])}
                rx="5"
                fill={i ? (columns ? "var(--ink)" : "var(--signal)") : "#c4c4bf"}
              />
            ))}
          </>
        ) : (
          <>
            {columns ? (
              current.map((item, i) => (
                <Column
                  key={item.date}
                  x={x(i)}
                  y={y(item.count)}
                  base={y(0)}
                  width={columnWidth}
                  active={tip === i}
                />
              ))
            ) : (
              <path
                fill={"url(#" + id + ")"}
                d={curve(points(current)) + "L" + right + " " + (h + top) + "H" + left + "Z"}
              />
            )}
            <path
              fill="none"
              d={curve(points(past))}
              stroke="#b6b6b0"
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
          style={{ left: Math.max(0, Math.min(width - 170, x(tip) - 85)) }}
        >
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
    <section className={"card chart chart-" + mode}>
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
      <Plot key={mode + step + period.from + period.to} metric={mode} step={step} />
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
