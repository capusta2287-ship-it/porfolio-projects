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
        "Будут удалены все заказы, операции, записи, клиенты, сотрудники, услуги и история действий, включая добавленные вручную. " +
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
          Заказы — {data.orders.length} · Ручные операции — {data.entries.length}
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
              <h2>Профиль владельца</h2>
              <p>Имя и роль в общей рабочей области. Вход по паролю не используется.</p>
            </div>
            <div className="profile">
              <label>
                Имя владельца
                <input
                  required
                  minLength={2}
                  maxLength={90}
                  value={v.owner}
                  onChange={(e) => set({ ...v, owner: e.target.value })}
                />
              </label>
              <div className="pair">
                <label>
                  Роль
                  <input
                    required
                    minLength={2}
                    maxLength={90}
                    value={v.ownerRole}
                    onChange={(e) => set({ ...v, ownerRole: e.target.value })}
                  />
                </label>
                <label>
                  Почта владельца
                  <input
                    type="email"
                    maxLength={150}
                    value={v.ownerEmail}
                    onChange={(e) => set({ ...v, ownerEmail: e.target.value })}
                  />
                </label>
              </div>
            </div>
          </section>
          <section>
            <div>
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
              <h2>Рабочее время</h2>
              <p>Общий график для всех сотрудников. Личные смены задаются в профиле каждого мастера.</p>
            </div>
            <div className="profile">
              <HoursFields value={v} set={set} />
            </div>
          </section>
          <section>
            <div>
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
          <section>
            <div>
              <h2>Уведомления</h2>
              <p>Подсказки на главной и в центре уведомлений. История действий доступна всегда.</p>
            </div>
            <div className="profile">
              {(
                [
                  ["notifyOrders", "Новые и задержанные заказы"],
                  ["notifyBookings", "Визиты на сегодня и завтра без подтверждения"],
                  ["notifyFinance", "Расходы выше доходов за период"],
                ] as const
              ).map(([key, title]) => (
                <label key={key} className="check toggle">
                  <input
                    type="checkbox"
                    checked={v[key]}
                    onChange={(e) => set({ ...v, [key]: e.target.checked })}
                  />
                  {title}
                </label>
              ))}
            </div>
          </section>
        </div>
      </Form>
    </>
  )
}
