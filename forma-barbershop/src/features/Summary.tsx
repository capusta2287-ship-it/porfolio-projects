import { price, services, barbers } from "@/data/content";
import { endTime } from "./rules";
import s from "./booking.module.css";

type Props = {
  compact: boolean;
  service?: (typeof services)[number];
  master?: (typeof barbers)[number];
  date?: string;
  time?: string;
};
export default function Summary({
  service,
  master,
  date,
  time,
  compact,
}: Props) {
  const range =
    time && service ? time + " – " + endTime(time, service.minutes) : "";
  return (
    <aside
      data-compact={compact ? (service ? "price" : "empty") : undefined}
      aria-label="Сведения о визите"
      className={s.summary}
      aria-live="polite"
    >
      <h3>Ваш визит</h3>
      <dl>
        {[
          ["Услуга", service?.name],
          ["Мастер", master?.name],
          ["Дата", date?.split("-").reverse().join(".")],
          ["Время", range],
          ["Длительность", service && service.minutes + " мин"],
        ].map(([label, value]) => (
          <div key={label} data-empty={!value}>
            <dt>{label}</dt>
            <dd>{value || "—"}</dd>
          </div>
        ))}
      </dl>
      <div className={s.total}>
        Итого <strong>{service ? price(service.price) : "—"}</strong>
      </div>
    </aside>
  );
}
