import { useState } from "react"
import { ArrowUpRight } from "lucide-react"
import { orderStates, type OrderState } from "../../shared/model"
import { within } from "../../shared/stats"
import { number, useCRM } from "../lib"
import { Figure } from "./Revenue"

const segments: [OrderState, string][] = [
  ["completed", "Выполнены"],
  ["processing", "В работе"],
  ["new", "Новые"],
  ["cancelled", "Отменены"],
]
export function OrderMix() {
  const { data, period, go } = useCRM()
  const [selection, select] = useState<OrderState>()
  const orders = data.orders.filter((o) => within(o.created, period))
  let offset = 0
  const parts = segments.map(([key, label]) => {
    const n = orders.filter((o) => o.status === key).length
    const share = orders.length ? (100 * n) / orders.length : 0
    const part = { key, label, n, share, start: offset }
    offset += share
    return part
  })
  const focus = parts.find((p) => p.key === selection)
  return (
    <section className="card padded mix">
      <div className="section-head">
        <h2>Статусы заказов</h2>
        <button className="icon" aria-label="Перейти к заказам" onClick={() => go("orders")}>
          <ArrowUpRight size={19} />
        </button>
      </div>
      <div className="mix-body">
        <div className="donut">
          <svg viewBox="0 0 200 200" role="img" aria-label="Доли заказов по датам создания">
            {!orders.length && (
              <circle r="82" cx="100" cy="100" fill="none" stroke="var(--line)" strokeWidth="24" />
            )}
            {parts.map(({ key, share, start }) => {
              const space = share === 100 ? 0 : Math.min(0.84, share * 0.25)
              return share > 0 ? (
                <circle
                  key={key}
                  className={key}
                  fill="none"
                  stroke="var(--dot)"
                  strokeWidth={selection === key ? 30 : 24}
                  opacity={selection && selection !== key ? 0.42 : 1}
                  cx="100"
                  cy="100"
                  r="82"
                  pathLength="100"
                  transform="rotate(-90 100 100)"
                  strokeDasharray={share - space + " " + (100 - share + space)}
                  strokeDashoffset={-start - space / 2}
                  onPointerEnter={() => select(key)}
                  onPointerLeave={() => select(undefined)}
                >
                  <title>
                    {orderStates[key]} · {number(+share.toFixed(1))}%
                  </title>
                </circle>
              ) : null
            })}
          </svg>
          <div aria-live="polite">
            <Figure value={focus?.n ?? orders.length} />
            <span>{focus?.label ?? "Всего заказов"}</span>
          </div>
        </div>
        <div className="mix-key">
          {parts.map(({ key, label, n, share }) => (
            <button
              key={key}
              className={key}
              aria-pressed={key === selection}
              onClick={() => select(key)}
              onFocus={() => select(key)}
              onBlur={() => select(undefined)}
              onPointerEnter={() => select(key)}
              onPointerLeave={() => select(undefined)}
            >
              <i />
              {label}
              <b>{number(n)}</b>
              <span>{Math.round(share)}%</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
