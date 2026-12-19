import { useEffect, useRef, useState, type PointerEvent } from "react"
import { ArrowUpRight, ArrowDownRight } from "lucide-react"
import { number, money, useCRM } from "../lib"
import { previous, summary } from "../../shared/stats"

// Animate only changes. First paint and assistive text always use the current value.
export function Figure({ value, currency = false }: { value: number; currency?: boolean }) {
  const [display, set] = useState(value)
  const last = useRef(value)
  useEffect(() => {
    const from = last.current
    if (from === value) return
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      set(value)
      last.current = value
      return
    }
    const start = performance.now()
    let frame = 0
    function paint(now: number) {
      const elapsed = Math.min(1, Math.max(0, (now - start) / 400))
      last.current = Math.round(from + (value - from) * (1 - (1 - elapsed) ** 3))
      set(last.current)
      if (elapsed < 1) frame = requestAnimationFrame(paint)
    }
    frame = requestAnimationFrame(paint)
    return () => cancelAnimationFrame(frame)
  }, [value])
  const format = currency ? money : number
  return (
    <strong aria-label={format(value)} className={value >= 10000000 ? "large-amount" : undefined}>
      {format(display)}
    </strong>
  )
}
export function Delta({
  value,
  prior,
  inverse = false,
}: {
  value: number
  prior: number
  inverse?: boolean
}) {
  const diff = prior ? ((value - prior) / prior) * 100 : null
  const good = (diff ?? 0) * (inverse ? -1 : 1) > 0
  return (
    <span
      className={"delta " + (!diff ? "neutral" : good ? "up" : "down")}
      title={"Предыдущий период — " + number(prior)}
    >
      {!!diff &&
        (diff > 0 ? <ArrowUpRight aria-label="Рост" /> : <ArrowDownRight aria-label="Снижение" />)}
      {diff === null ? "—" : Math.abs(diff).toLocaleString("ru-RU", { maximumFractionDigits: 1 }) + "%"}
    </span>
  )
}
function Sculpture() {
  const ref = useRef<HTMLImageElement>(null)
  function follow(event: PointerEvent<HTMLDivElement>) {
    if (
      !ref.current ||
      event.pointerType !== "mouse" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width - 0.5
    const y = (event.clientY - bounds.top) / bounds.height - 0.5
    ref.current.style.transform =
      "translate3d(" + x * 14 + "px," + y * 10 + "px,0) rotate(" + x * 9 + "deg)"
  }
  return (
    <div
      className="sculpture"
      aria-hidden="true"
      onPointerMove={follow}
      onPointerLeave={() => {
        if (ref.current) ref.current.style.transform = ""
      }}
    >
      <img src="/forma-loop.webp" ref={ref} alt="" draggable="false" fetchPriority="high" />
    </div>
  )
}
export function Revenue() {
  const { data, period, go } = useCRM()
  const now = summary(data, period),
    before = summary(data, previous(period))
  return (
    <section className="revenue">
      <Sculpture />
      <div className="income">
        <button className="hero-label" onClick={() => go("analytics")} title="Открыть аналитику">
          Выручка за период <ArrowUpRight size={17} />
        </button>
        <Figure value={now.revenue} currency />
        <div>
          <Delta value={now.revenue} prior={before.revenue} />к прошлому периоду
        </div>
      </div>
      <div className="hero-stats">
        {(
          [
            ["clients", "Всего клиентов"],
            ["fresh", "Новые клиенты"],
          ] as const
        ).map(([field, label]) => (
          <div key={field}>
            <span>{label}</span>
            <div>
              <Figure value={now[field]} />
              <Delta value={now[field]} prior={before[field]} />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
