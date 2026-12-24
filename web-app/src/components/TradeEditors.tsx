import { useState } from "react"
import { Trash2 } from "lucide-react"
import { businessDate, orderStates, type Entry, type Order, type OrderInput } from "../../shared/model"
import { money, shortDate, useCRM } from "../lib"
import { ClientSelect } from "./Editors"
import { Modal, Form } from "./ui"

function Amount({ value, set }: { value: string; set: (v: string) => void }) {
  return (
    <label>
      Сумма, ₽
      <input
        type="number"
        min={1}
        max={10000000}
        step="1"
        inputMode="numeric"
        placeholder="0"
        required
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  )
}

export function OrderEditor({ item, clientId }: { item?: Order; clientId?: number }) {
  const { save, open, close } = useCRM()
  const today = businessDate()
  const [v, set] = useState<OrderInput>({
    clientId: item?.clientId ?? clientId ?? 0,
    title: item?.title ?? "",
    price: item?.price ?? 0,
    status: item?.status ?? "new",
    created: item?.created ?? today,
    completed: item?.completed ?? null,
    notes: item?.notes ?? "",
  })
  const [amount, price] = useState(item ? String(item.price) : "")
  if (item?.clientId === null)
    return (
      <Modal title={"Архивный заказ №" + item.id}>
        <h3>{item.title}</h3>
        <p>Клиент удалён · {shortDate(item.created, true)}</p>
        <p>
          {orderStates[item.status]} · {money(item.price)}
        </p>
      </Modal>
    )
  async function persist() {
    await save(
      item ? "orders/" + item.id : "orders",
      { ...v, price: Number(amount) },
      item ? "Заказ обновлён" : "Заказ создан",
    )
    close()
  }
  return (
    <Modal title={item ? "Заказ №" + item.id : "Новый заказ"} wide drawer>
      <Form
        text={item ? "Сохранить" : "Создать заказ"}
        onSave={async () => {
          if (!v.clientId) throw new Error("Выберите клиента из списка.")
          if (
            item &&
            ((item.status !== "cancelled" && v.status === "cancelled") ||
              (item.status === "completed" && v.status !== "completed"))
          ) {
            open({
              kind: "confirm",
              title: v.status === "cancelled" ? "Отменить заказ?" : "Изменить статус заказа?",
              description:
                item.status === "completed"
                  ? "Сумма " +
                    money(item.price) +
                    " будет вычтена из выручки за " +
                    shortDate(item.completed!, true) +
                    "."
                  : "Заказ останется в истории со статусом «Отменён».",
              submit: "Подтвердить",
              action: async () => {
                await persist()
                close()
              },
            })
          } else await persist()
        }}
      >
        <ClientSelect id={v.clientId} pick={(c) => set({ ...v, clientId: c?.id ?? 0 })} />
        <label>
          Название заказа
          <input
            required
            minLength={2}
            maxLength={90}
            value={v.title}
            onChange={(e) => set({ ...v, title: e.target.value })}
            placeholder="Товар или комплект"
          />
        </label>
        <div className="pair">
          <Amount value={amount} set={price} />
          <label>
            Статус заказа
            <select
              value={v.status}
              onChange={(e) => {
                const status = e.target.value as OrderInput["status"]
                set({
                  ...v,
                  status,
                  completed: status === "completed" ? (item?.completed ?? today) : null,
                })
              }}
            >
              {Object.entries(orderStates).map(([key, title]) => (
                <option key={key} value={key}>
                  {title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="pair">
          <label>
            Дата создания
            <input
              required
              type="date"
              min="1900-01-01"
              max={today}
              value={v.created}
              onChange={(e) => set({ ...v, created: e.target.value })}
            />
          </label>
          {v.status === "completed" && (
            <label>
              Дата выполнения
              <input
                required
                type="date"
                min={v.created}
                max={today}
                value={v.completed ?? ""}
                onChange={(e) => set({ ...v, completed: e.target.value })}
              />
            </label>
          )}
        </div>
        <label>
          Комментарий
          <textarea
            rows={3}
            maxLength={2000}
            value={v.notes}
            onChange={(e) => set({ ...v, notes: e.target.value })}
          />
        </label>
        <p className="notice">Выполненный заказ автоматически попадает в выручку на дату выполнения.</p>
      </Form>
    </Modal>
  )
}
export function EntryEditor({ item }: { item?: Entry }) {
  const { save, open, close } = useCRM()
  const [v, set] = useState({
    type: item?.type ?? "expense",
    category: item?.category ?? "",
    title: item?.title ?? "",
    date: item?.date ?? businessDate(),
    amount: item ? String(item.amount) : "",
  })
  return (
    <Modal title={item ? "Изменить операцию" : "Новая операция"}>
      <Form
        text={item ? "Сохранить" : "Добавить операцию"}
        extra={
          item && (
            <button
              type="button"
              className="link red"
              onClick={() =>
                open({
                  kind: "confirm",
                  title: "Удалить операцию?",
                  description:
                    item.title + " · " + money(item.amount) + ". Финансовый отчёт будет пересчитан.",
                  submit: "Удалить операцию",
                  action: async () => {
                    await save("entries/" + item.id, {}, "Операция удалена", "DELETE")
                    close()
                    close()
                  },
                })
              }
            >
              <Trash2 size={16} />
              Удалить
            </button>
          )
        }
        onSave={async () => {
          await save(
            item ? "entries/" + item.id : "entries",
            { ...v, amount: Number(v.amount) },
            item ? "Операция обновлена" : "Операция добавлена",
          )
          close()
        }}
      >
        <div className="segmented choice">
          {(["expense", "income"] as const).map((type) => (
            <button
              type="button"
              key={type}
              aria-pressed={type === v.type}
              className={type === v.type ? "selected" : ""}
              onClick={() => set({ ...v, type, category: "" })}
            >
              {type === "income" ? "Доход" : "Расход"}
            </button>
          ))}
        </div>
        <label>
          Назначение
          <input
            required
            minLength={2}
            maxLength={90}
            value={v.title}
            onChange={(e) => set({ ...v, title: e.target.value })}
          />
        </label>
        <label>
          Категория
          <input
            list="categories"
            required
            minLength={2}
            maxLength={90}
            value={v.category}
            onChange={(e) => set({ ...v, category: e.target.value })}
            placeholder="Выберите или введите свою"
          />
        </label>
        <datalist id="categories">
          {(v.type === "expense"
            ? ["Материалы", "Аренда", "Оплата труда", "Маркетинг", "Обслуживание", "Налоги", "Прочее"]
            : ["Аренда места", "Прочие доходы"]
          ).map((n) => (
            <option key={n}>{n}</option>
          ))}
        </datalist>
        <div className="pair">
          <Amount value={v.amount} set={(amount) => set({ ...v, amount })} />
          <label>
            Дата операции
            <input
              required
              type="date"
              value={v.date}
              min="1900-01-01"
              max={businessDate()}
              onChange={(e) => set({ ...v, date: e.target.value })}
            />
          </label>
        </div>
        {v.type === "income" && (
          <p className="notice">
            Визиты и заказы учитываются автоматически. Здесь можно внести другой доход.
          </p>
        )}
      </Form>
    </Modal>
  )
}
