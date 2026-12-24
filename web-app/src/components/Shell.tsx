import { useEffect, useRef, useState, type ReactNode } from "react"
import {
  Bell,
  ChevronDown,
  FlaskConical,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings2,
  X,
  ChevronRight,
  Store,
  History,
} from "lucide-react"
import { pages, useCRM, type Page } from "../lib"
import { alertsFor } from "./Alerts"
import { Sign, Emblem } from "./Identity"
import { Popover } from "./ui"

// Embedded previews may deny storage. React state still works for the open tab.
function loadPreference(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function savePreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Persistence is optional for sidebar layout and notification badges.
  }
}

export function Shell({ page, children }: { page: Page; children: ReactNode }) {
  const { data, go, period, open } = useCRM()
  const { settings } = data
  const [fold, collapse] = useState(() => loadPreference("fold") === "1")
  const [mobile, show] = useState(false)
  const [read, seen] = useState(() => loadPreference("read"))
  const latest = alertsFor(data, period)
    .map((a) => a.id)
    .join(",")
  const drawer = useRef<HTMLElement>(null)
  const menu = useRef<HTMLButtonElement>(null)
  const pending = data.orders.filter((o) => o.status === "new").length
  useEffect(() => {
    if (!mobile) return
    const trigger = menu.current
    drawer.current?.querySelector("button")?.focus()
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") show(false)
    }
    const desktop = matchMedia("(min-width:1001px)")
    const hide = () => {
      if (desktop.matches) show(false)
    }
    desktop.addEventListener("change", hide)
    window.addEventListener("keydown", escape)
    return () => {
      desktop.removeEventListener("change", hide)
      window.removeEventListener("keydown", escape)
      trigger?.focus()
    }
  }, [mobile])
  const nav = (keys: Page[]) =>
    keys.map((k) => (
      <a
        href={"#" + k}
        key={k}
        title={pages[k]}
        onClick={() => show(false)}
        aria-current={page === k ? "page" : undefined}
      >
        <Sign name={k} />
        <span>{pages[k]}</span>{" "}
        {k === "orders" && pending > 0 && <small title="Новые заказы">{pending}</small>}
      </a>
    ))
  return (
    <div
      className={
        "shell" +
        (fold ? " folded" : "") +
        (mobile ? " mobile" : "") +
        (settings.compact ? " compact" : "")
      }
    >
      {mobile && <button className="shade" aria-label="Закрыть меню" onClick={() => show(false)} />}
      <aside ref={drawer}>
        <div className="brand">
          <img src="/forma.svg" width={34} height={34} alt="Forma" />
          <b>Forma</b>
          <span>CRM</span>
          <button className="mobile-only icon" aria-label="Закрыть" onClick={() => show(false)}>
            <X />
          </button>
        </div>
        <nav aria-label="Разделы">
          <h4>Основное</h4>
          {nav(["dashboard", "clients", "orders", "bookings", "calendar"])}
          <h4>Управление</h4>
          {nav(["finance", "analytics", "services", "employees"])}
          <div className="aside-bottom">
            {nav(["settings"])}
            <button
              className="demo"
              title="Деморежим"
              onClick={() => {
                show(false)
                open({ kind: "demo" })
              }}
            >
              <FlaskConical size={18} />
              <span>
                <b>Деморежим</b>
                <small>Управление данными</small>
              </span>
              <ChevronRight size={14} />
            </button>
          </div>
        </nav>
      </aside>
      <div className="workspace" inert={mobile}>
        <header>
          <button
            ref={menu}
            className="mobile-only icon"
            aria-label="Открыть меню"
            aria-expanded={mobile}
            onClick={() => show(true)}
          >
            <Menu />
          </button>
          <button
            className="icon fold"
            title={fold ? "Развернуть меню" : "Свернуть меню"}
            onClick={() => {
              collapse(!fold)
              savePreference("fold", fold ? "0" : "1")
            }}
          >
            {fold ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
          </button>
          <Popover
            className="business"
            align="left"
            label={
              <>
                <span className="studio-mark">
                  <Store size={17} />
                </span>
                <b>{settings.name}</b>
                <ChevronDown size={15} />
              </>
            }
          >
            {(close) => (
              <>
                <div className="business-info">
                  <strong>{settings.name}</strong>
                  <p>{settings.address}</p>
                  <p>{settings.phone}</p>
                  <p>{settings.email}</p>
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
              className="global-search"
              title="Поиск по CRM"
              aria-keyshortcuts="Control+k Meta+k"
              onClick={() => open({ kind: "search" })}
            >
              <Search size={17} />
              <span>Поиск по CRM</span> <kbd>Ctrl K</kbd>
            </button>
            <button
              className="icon bell"
              aria-label="Уведомления"
              onClick={() => {
                seen(latest)
                savePreference("read", latest)
                open({ kind: "alerts" })
              }}
            >
              <Bell size={20} />
              {latest && latest !== read && <i />}
            </button>
            <Popover
              className="account"
              title="Профиль"
              label={
                <>
                  <Emblem />
                  <span>
                    <b>{settings.owner}</b> <small>{settings.ownerRole}</small>
                  </span>
                  <ChevronDown size={15} />
                </>
              }
            >
              {(close) => (
                <>
                  <div className="business-info">
                    <b>{settings.owner}</b>
                    <p>{settings.ownerEmail}</p>
                  </div>
                  <button
                    onClick={() => {
                      close()
                      go("settings")
                    }}
                  >
                    <Settings2 size={16} />
                    Настройки профиля
                  </button>
                  <button
                    onClick={() => {
                      close()
                      open({ kind: "events" })
                    }}
                  >
                    <History size={16} />
                    История действий
                  </button>
                </>
              )}
            </Popover>
          </div>
        </header>
        <main key={page} className={"page-" + page}>
          {children}
        </main>
      </div>
    </div>
  )
}
