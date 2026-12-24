import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type FormEvent } from "react"
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Search,
  X,
} from "lucide-react"
import { presets, shortDate, useCRM } from "../lib"
import { dayCount, statusNames, type Status } from "../../shared/model"
export function Avatar({ name }: { name: string }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase()
  return (
    <span
      aria-hidden
      className={"avatar tone" + (Array.from(name).reduce((n, c) => n + c.charCodeAt(0), 0) % 6)}
    >
      {initials}
    </span>
  )
}
export function StatusTag({ status }: { status: Status }) {
  return (
    <span className={"status " + status} title={statusNames[status]}>
      <i />
      {status === "pending" ? "Ожидает" : statusNames[status]}
    </span>
  )
}
export function Empty({ children = "Нет данных" }: { children?: ReactNode }) {
  return (
    <div className="empty">
      <Inbox />
      {children}
    </div>
  )
}
export function Heading({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children?: ReactNode
}) {
  return (
    <div className="heading">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="actions">{children}</div>
    </div>
  )
}
export function SearchBox({
  value,
  onChange,
  placeholder = "Поиск",
  autoFocus = false,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  autoFocus?: boolean
}) {
  return (
    <div className="searchbox">
      <Search size={17} />
      <input
        aria-label={placeholder}
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {value && (
        <button type="button" className="icon" aria-label="Очистить поиск" onClick={() => onChange("")}>
          <X size={15} />
        </button>
      )}
    </div>
  )
}
export function Popover({
  label,
  children,
  className = "",
  align = "right",
  title,
}: {
  label: ReactNode
  children: (close: () => void) => ReactNode
  className?: string
  align?: string
  title?: string
}) {
  const [show, set] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!show) return
    const root = ref.current!
    const menu = root.querySelector<HTMLElement>(".menu")!
    function position() {
      const trigger = root.getBoundingClientRect()
      const header = document.querySelector("header")?.offsetHeight ?? 0
      const above = trigger.top - header - 15
      const below = window.innerHeight - trigger.bottom - 15
      const flip = below < menu.scrollHeight + 2 && above > below
      menu.classList.toggle("above", flip)
      menu.style.maxHeight = Math.max(120, Math.min(520, flip ? above : below)) + "px"
    }
    position()
    window.addEventListener("resize", position)
    return () => window.removeEventListener("resize", position)
  }, [show])
  useEffect(() => {
    if (!show) return
    const hide = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) set(false)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        set(false)
        ref.current?.querySelector("button")?.focus()
      }
    }
    document.addEventListener("pointerdown", hide)
    document.addEventListener("keydown", key)
    return () => {
      document.removeEventListener("pointerdown", hide)
      document.removeEventListener("keydown", key)
    }
  }, [show])
  return (
    <div ref={ref} className="pop">
      <button
        type="button"
        className={className}
        title={title}
        aria-expanded={show}
        onClick={() => set(!show)}
      >
        {label}
      </button>
      {show && <div className={"menu " + align}>{children(() => set(false))}</div>}
    </div>
  )
}
export function PeriodPicker() {
  const { period, setPeriod } = useCRM()
  const labels = Object.entries(presets())
  const showYear = period.from.slice(0, 4) !== period.to.slice(0, 4)
  const active = labels.find(([, p]) => p.from === period.from && p.to === period.to)?.[0]
  return (
    <Popover
      className="btn period"
      label={
        <>
          <CalendarDays size={17} />
          {active ?? shortDate(period.from, showYear) + " – " + shortDate(period.to, showYear)}
          <ChevronDown size={15} />
        </>
      }
    >
      {(close) => (
        <div className="period-menu">
          {labels.map(([label, p]) => (
            <button
              key={label}
              onClick={() => {
                setPeriod(p)
                close()
              }}
            >
              {label}
              {label === active && <Check size={16} />}
            </button>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              const p = { from: String(f.get("from")), to: String(f.get("to")) }
              if (dayCount(p) < 1 || dayCount(p) > 366) {
                const input = e.currentTarget.elements.namedItem("to") as HTMLInputElement
                input.setCustomValidity("Выберите период от 1 до 366 дней.")
                input.reportValidity()
                return
              }
              setPeriod(p)
              close()
            }}
          >
            <label>
              С
              <input
                type="date"
                name="from"
                min="1900-01-01"
                max="2100-12-31"
                required
                defaultValue={period.from}
                onChange={(e) => {
                  ;(e.target.form!.elements.namedItem("to") as HTMLInputElement).setCustomValidity("")
                }}
              />
            </label>
            <label>
              По
              <input
                type="date"
                min="1900-01-01"
                max="2100-12-31"
                name="to"
                required
                defaultValue={period.to}
                onChange={(e) => e.target.setCustomValidity("")}
              />
            </label>
            <button className="btn primary">Применить</button>
          </form>
        </div>
      )}
    </Popover>
  )
}
export function Paging({
  page,
  total,
  set,
  size = 12,
}: {
  page: number
  total: number
  set: (n: number) => void
  size?: number
}) {
  const count = Math.ceil(total / size)
  if (count <= 1) return null
  return (
    <div className="paging">
      <span>
        {page * size + 1}–{Math.min((page + 1) * size, total)} из {total}
      </span>
      <button aria-label="Назад" className="btn" disabled={!page} onClick={() => set(page - 1)}>
        <ChevronLeft size={16} />
      </button>
      {page + 1} / {count}
      <button
        aria-label="Далее"
        className="btn"
        disabled={page >= count - 1}
        onClick={() => set(page + 1)}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  )
}
export function More({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button className="link" onClick={onClick}>
      {children}
      <ArrowRight size={15} />
    </button>
  )
}
export function Modal({
  title,
  children,
  wide = false,
  drawer = false,
}: {
  title: string
  children: ReactNode
  wide?: boolean
  drawer?: boolean
}) {
  const { close, busy } = useCRM()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()

    return () => {
      d.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={(wide ? "wide" : "") + (drawer ? " drawer" : "")}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) close()
      }}
    >
      <div>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon" disabled={busy} aria-label="Закрыть" onClick={close}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </dialog>
  )
}
export function Form({
  children,
  onSave,
  text = "Сохранить",
  extra,
  danger = false,
  standalone = false,
  disabled = false,
}: {
  children: ReactNode
  onSave: () => Promise<unknown>
  text?: string
  extra?: ReactNode
  danger?: boolean
  standalone?: boolean
  disabled?: boolean
}) {
  const { busy, close } = useCRM()
  const [error, setError] = useState("")
  async function submit(e: FormEvent) {
    e.preventDefault()
    setError("")
    try {
      await onSave()
    } catch (err) {
      setError((err as Error).message)
    }
  }
  return (
    <form className="form" onChange={() => setError("")} onSubmit={submit}>
      {children}
      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}
      <div className="form-actions">
        {extra}
        <span style={{ flex: 1 }} />
        {!standalone && (
          <button type="button" className="btn" disabled={busy} onClick={close}>
            Назад
          </button>
        )}
        <button
          type="submit"
          className={danger ? "btn danger" : "btn primary"}
          disabled={busy || disabled}
        >
          {busy ? "Сохранение…" : text}
        </button>
      </div>
    </form>
  )
}
