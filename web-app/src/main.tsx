import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import {
  Bell,
  CalendarDays,
  CalendarCheck2,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  FlaskConical,
  LayoutGrid,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings2,
  Settings as Gear,
  Store,
  UsersRound,
  ContactRound,
  X,
  Scissors,
  ArrowRight,
} from "lucide-react"
import "@fontsource-variable/inter/index.css"
import "./style.css"
import { Context, pages, presets, useCRM, type Page, type Panel, type Workspace } from "./lib"
import type { Data } from "../shared/model"
import { Dashboard, Analytics } from "./pages/Dashboard"
import { Bookings, Clients, Employees, Services } from "./pages/Lists"
import { Calendar } from "./pages/Calendar"
import { Settings } from "./pages/Settings"
import { Popover, Avatar } from "./components/ui"
import { Panels } from "./components/Panels"

const routes = {
  dashboard: Dashboard,
  bookings: Bookings,
  calendar: Calendar,
  clients: Clients,
  services: Services,
  employees: Employees,
  analytics: Analytics,
  settings: Settings,
}
const icons = {
  dashboard: LayoutGrid,
  bookings: CalendarCheck2,
  calendar: CalendarDays,
  clients: UsersRound,
  services: Scissors,
  employees: ContactRound,
  analytics: ChartNoAxesCombined,
  settings: Gear,
}
function route() {
  const key = location.hash.slice(1)
  return (Object.hasOwn(routes, key) ? key : "dashboard") as Page
}
function Shell({ page, children }: { page: Page; children: React.ReactNode }) {
  const { data, open, go } = useCRM()
  const [fold, collapse] = useState(localStorage.getItem("fold") === "1")
  const [mobile, show] = useState(false)
  const [read, seen] = useState(localStorage.getItem("read"))
  const latest = String(data.events[0]?.id)
  function events() {
    open({ kind: "events" })
    seen(latest)
    localStorage.setItem("read", latest)
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") show(false)
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [])
  const nav = (keys: Page[]) =>
    keys.map((k) => {
      const Icon = icons[k]
      return (
        <a
          key={k}
          href={"#" + k}
          title={pages[k]}
          aria-current={k === page ? "page" : undefined}
          onClick={() => show(false)}
        >
          <Icon />
          <span>{pages[k]}</span>
        </a>
      )
    })
  return (
    <div
      className={
        "shell" +
        (fold ? " folded" : "") +
        (mobile ? " mobile" : "") +
        (data.settings.compact ? " compact" : "")
      }
    >
      {mobile && <button className="shade" aria-label="Закрыть меню" onClick={() => show(false)} />}
      <aside>
        <div className="brand">
          <img src="/forma.svg" width="36" alt="Forma" />
          <b>Forma</b>
          <span>CRM</span>
          <button className="mobile-only icon" aria-label="Закрыть" onClick={() => show(false)}>
            <X />
          </button>
        </div>
        <nav>
          <h4>Главное</h4>
          {nav(["dashboard", "bookings", "calendar", "clients"])}
          <h4>Управление</h4>
          {nav(["services", "employees", "analytics", "settings"])}
        </nav>
        <div className="aside-bottom">
          <button
            className="demo"
            title="Деморежим"
            onClick={() => {
              show(false)
              open({ kind: "demo" })
            }}
          >
            <span>
              <FlaskConical size={18} />
              <b>Деморежим</b>
            </span>
            <small>
              Управление данными <ArrowRight size={13} />
            </small>
            <svg viewBox="0 0 220 92" preserveAspectRatio="none" aria-hidden>
              {Array.from({ length: 14 }, (_, i) => (
                <path
                  key={i}
                  d={
                    "M" +
                    (48 + i * 7) +
                    " 120 Q" +
                    (200 - i * 3) +
                    " " +
                    (103 - i * 2) +
                    " " +
                    (237 - i * 2) +
                    " " +
                    (-28 + i * 4)
                  }
                />
              ))}
            </svg>
          </button>
          <button
            className="fold"
            title={fold ? "Развернуть меню" : "Свернуть меню"}
            onClick={() => {
              collapse(!fold)
              localStorage.setItem("fold", fold ? "0" : "1")
            }}
          >
            {fold ? <PanelLeftOpen /> : <PanelLeftClose />}
            <span>Свернуть меню</span>
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header>
          <button aria-label="Открыть меню" className="mobile-only icon" onClick={() => show(true)}>
            <Menu />
          </button>
          <Popover
            className="business"
            align="left"
            label={
              <>
                <Store size={19} />
                <b>{data.settings.name}</b>
                <ChevronDown size={15} />
              </>
            }
          >
            {(close) => (
              <>
                <div className="business-info">
                  <strong>{data.settings.name}</strong>
                  <p>{data.settings.address}</p>
                  <p>{data.settings.phone}</p>
                  <p>{data.settings.email}</p>
                </div>
                <button
                  onClick={() => {
                    close()
                    go("settings")
                  }}
                >
                  <Settings2 size={16} />
                  Настройки бизнеса
                </button>
              </>
            )}
          </Popover>
          <div className="header-right">
            <button className="demo-mobile" onClick={() => open({ kind: "demo" })}>
              Демо
            </button>
            <button
              aria-label="Поиск"
              className="global-search"
              onClick={() => open({ kind: "search" })}
            >
              <Search size={17} />
              <span>Поиск</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button className="icon bell" aria-label="Уведомления" onClick={events}>
              <Bell size={20} />
              {!!data.events.length && latest !== read && <i />}
            </button>
            <div className="account">
              <Avatar name="Алексей Волков" />
              <div>
                <b>Алексей Волков</b>
                <small>Владелец</small>
              </div>
            </div>
          </div>
        </header>
        <main key={page}>{children}</main>
      </div>
    </div>
  )
}
async function request(path: string, options?: RequestInit): Promise<Data> {
  let response
  try {
    response = await fetch("/api/" + path, options)
  } catch {
    throw new Error("Сервер недоступен. Проверьте соединение.")
  }
  const value = await response.json().catch(() => ({ error: "Не удалось прочитать ответ сервера." }))
  if (!response.ok || value.error) throw new Error(value.error || "Ошибка сервера.")
  return value
}
function App() {
  const [page, setPage] = useState(route)
  const [data, setData] = useState<Data>()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [toast, notify] = useState("")
  const [panels, stack] = useState<Panel[]>([])
  const [period, setPeriod] = useState(presets()["За 30 дней"])
  const open = (p: Panel) => stack((list) => [...list, p])
  const close = () => stack((list) => list.slice(0, -1))
  const dismiss = () => stack([])
  function go(p: Page) {
    dismiss()
    location.hash = p
  }
  useEffect(() => {
    request("data")
      .then(setData)
      .catch((e) => setError(e.message))
    const hash = () => {
      setPage(route())
      dismiss()
      window.scrollTo(0, 0)
    }
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        if (!document.querySelector("dialog[open]")) open({ kind: "search" })
      }
    }
    window.addEventListener("hashchange", hash)
    window.addEventListener("keydown", key)
    return () => {
      window.removeEventListener("hashchange", hash)
      window.removeEventListener("keydown", key)
    }
  }, [])
  useEffect(() => {
    document.title = pages[page] + " · Forma CRM"
  }, [page])
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => notify(""), 3200)
      return () => clearTimeout(id)
    }
  }, [toast])
  if (error)
    return (
      <div className="loading">
        {error}
        <button className="btn" onClick={() => location.reload()}>
          Повторить
        </button>
      </div>
    )
  if (!data)
    return (
      <div className="loading">
        <img src="/forma.svg" width={42} alt="Загрузка" />
      </div>
    )
  const save: Workspace["save"] = async (path, body, message, method) => {
    setBusy(true)
    try {
      const next = await request(path, {
        method: method ?? (path.includes("/") || path === "settings" ? "PUT" : "POST"),
        headers: {
          "Content-Type": "application/json",
          "X-Forma": "1",
          "If-Match": String(data.revision),
        },
        body: JSON.stringify(body),
      })
      setData(next)
      notify(message)
      return next
    } finally {
      setBusy(false)
    }
  }
  const PageView = routes[page]
  return (
    <Context.Provider value={{ data, open, close, dismiss, go, save, period, setPeriod, busy }}>
      <Shell page={page}>
        <PageView
          key={
            page === "settings"
              ? JSON.stringify(data.settings)
              : page === "calendar"
                ? data.employees.map((e) => e.id).join("-")
                : page
          }
        />
      </Shell>
      {panels.map((panel, i) => (
        <Panels panel={panel} key={i} />
      ))}
      {toast && (
        <div className="toast" role="status">
          <Check size={18} />
          {toast}
        </div>
      )}
    </Context.Provider>
  )
}
createRoot(document.getElementById("root")!).render(<App />)
