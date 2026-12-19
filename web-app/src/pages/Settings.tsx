import { useState } from "react"
import { Database, RefreshCcw, Trash2 } from "lucide-react"
import { useCRM } from "../lib"
import { Heading, Form, Modal } from "../components/ui"
import { ContactFields, HoursFields } from "../components/Editors"

export function Demo() {
  const { data, open, save, dismiss } = useCRM()
  function confirm(action: "clear" | "seed") {
    const seed = action === "seed"
    open({
      kind: "confirm",
      title: seed ? "Заполнить демобазу заново?" : "Очистить демобазу?",
      description:
        "Будут удалены все записи, клиенты, сотрудники, услуги и история действий, включая добавленные вручную. " +
        (seed
          ? "Настройки вернутся к исходным. Будут созданы новые демонстрационные данные."
          : "Настройки организации сохранятся.") +
        " Отменить это действие нельзя.",
      submit: seed ? "Заполнить заново" : "Очистить",
      action: async () => {
        await save("demo", { action, confirm: true }, seed ? "Демоданные восстановлены" : "База очищена")
        dismiss()
      },
    })
  }
  return (
    <Modal title="Демонстрационные данные">
      <div className="profile">
        <p>Все данные этого приложения демонстрационные. Используйте только вымышленные контакты.</p>
        <div className="notice">
          Клиенты — {data.clients.length} · Записи — {data.bookings.length}
          <br />
          Сотрудники — {data.employees.length} · Услуги — {data.services.length}
        </div>
        <button className="btn primary" onClick={() => confirm("seed")}>
          <RefreshCcw />
          Заполнить заново
        </button>
        <button className="btn red" onClick={() => confirm("clear")}>
          <Trash2 />
          Очистить демобазу
        </button>
      </div>
    </Modal>
  )
}
export function Settings() {
  const { data, open, save } = useCRM()
  const [v, set] = useState(data.settings)
  return (
    <>
      <Heading title="Настройки" subtitle="Организация, расписание и интерфейс">
        <button className="btn" onClick={() => open({ kind: "demo" })}>
          <Database />
          Демоданные
        </button>
      </Heading>
      <Form
        standalone
        text="Сохранить настройки"
        onSave={async () => {
          const result = await save("settings", v, "Настройки сохранены")
          set(result.settings)
        }}
      >
        <div className="settings-paper card">
          <section>
            <div>
              <small>01</small>
              <h2>Организация</h2>
              <p>Название и контакты в меню студии.</p>
            </div>
            <div className="profile">
              <ContactFields value={v} set={set} company />
              <label>
                Адрес
                <input
                  maxLength={180}
                  value={v.address}
                  onChange={(e) => set({ ...v, address: e.target.value })}
                />
              </label>
            </div>
          </section>
          <section>
            <div>
              <small>02</small>
              <h2>Рабочее время</h2>
              <p>Общий график для всех сотрудников. Личные смены задаются в профиле каждого мастера.</p>
            </div>
            <div className="profile">
              <HoursFields value={v} set={set} />
            </div>
          </section>
          <section>
            <div>
              <small>03</small>
              <h2>Календарь и интерфейс</h2>
              <p>Шаг расписания и плотность списков.</p>
            </div>
            <div className="profile">
              <label>
                Шаг сетки
                <select value={v.step} onChange={(e) => set({ ...v, step: +e.target.value })}>
                  {[15, 30, 60].map((s) => (
                    <option value={s} key={s}>
                      {s} мин
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Вид по умолчанию
                <select
                  value={v.view}
                  onChange={(e) => set({ ...v, view: e.target.value as "day" | "week" })}
                >
                  <option value="day">День</option>
                  <option value="week">Неделя</option>
                </select>
              </label>

              <label className="check toggle">
                <input
                  type="checkbox"
                  checked={v.compact}
                  onChange={(e) => set({ ...v, compact: e.target.checked })}
                />
                Компактные таблицы
              </label>
            </div>
          </section>
        </div>
      </Form>
    </>
  )
}
