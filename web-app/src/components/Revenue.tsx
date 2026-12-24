import { useEffect, useRef, useState } from "react"
import { ArrowUpRight, ArrowDownRight } from "lucide-react"
import { number, money } from "../lib"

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
    <strong
      aria-label={format(value)}
      className={Math.abs(value) >= 10000000 ? "large-amount" : undefined}
    >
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
  const diff = prior ? ((value - prior) / Math.abs(prior)) * 100 : null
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
