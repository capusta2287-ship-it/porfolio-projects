"use client";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { services, barbers, price } from "@/data/content";
import { schema, slots, today, type Selection } from "./rules";
import { ArrowUpRight, CircleCheck, Info } from "lucide-react";
import s from "./booking.module.css";

const empty: Selection = {
  service: "",
  barber: "",
  date: "",
  time: "",
  name: "",
  phone: "",
};

export default function Booking() {
  const {
    register,
    reset,
    control,
    setValue,
    getValues,
    clearErrors,
    handleSubmit,
    formState: { errors },
  } = useForm<Selection>({
    resolver: zodResolver(schema),
    defaultValues: empty,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });
  const { service, barber, date, time } = useWatch({ control });
  const [now, tick] = useState<ReturnType<typeof today> | null>(null);
  const [done, finish] = useState(false);
  const [note, setNote] = useState("");
  useEffect(() => {
    function choose(url: URL) {
      const next = services.find(
        (s) => s.id === url.searchParams.get("service"),
      );
      const person = barbers.find(
        (b) => b.id === url.searchParams.get("barber"),
      );
      if (!next && !person) return;
      const current = getValues();
      const chosen = next?.id || current.service;
      const member = person || barbers.find((b) => b.id === current.barber);
      const conflict = Boolean(
        chosen && member && !member.services.includes(chosen),
      );
      const keepMaster = person && !next;
      reset({
        ...current,
        service: conflict && keepMaster ? "" : chosen,
        barber: conflict && !keepMaster ? "" : member?.id || "",
        time: "",
      });
      setNote(
        conflict
          ? keepMaster
            ? "Этот мастер не оказывает прежнюю услугу. Выберите другую."
            : "Для этой услуги нужен другой мастер."
          : "",
      );
      finish(false);
    }
    function click(e: MouseEvent) {
      const a = (e.target as Element).closest<HTMLAnchorElement>(
        "a[href^='?'][href$='#booking']",
      );
      if (
        !a ||
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey
      )
        return;
      e.preventDefault();
      choose(new URL(a.href));
      const section = document.getElementById("booking");
      if (location.hash !== "#booking") location.hash = "booking";
      section?.focus({ preventScroll: true });
      section?.scrollIntoView();
    }
    function clear() {
      reset(empty);
      finish(false);
      setNote("");
    }
    function update() {
      tick(today());
    }
    choose(new URL(location.href));
    const frame = requestAnimationFrame(update);
    const clock = setInterval(update, 30000);
    document.addEventListener("click", click);
    window.addEventListener("pagehide", clear);
    window.addEventListener("pageshow", update);
    return () => {
      clearInterval(clock);
      cancelAnimationFrame(frame);
      document.removeEventListener("click", click);
      window.removeEventListener("pagehide", clear);
      window.removeEventListener("pageshow", update);
    };
  }, [reset, getValues]);
  const selected = services.find((s) => s.id === service);
  const master = barbers.find((b) => b.id === barber);
  const times = now ? slots(service || "", barber || "", date || "", now) : [];
  const unavailable = !!(date && selected && master && !times.length);
  const expired = !!(time && !times.includes(time));
  function field(id: keyof Selection) {
    return {
      ...register(id, {
        onChange: (e) => {
          finish(false);
          if (id === "service" || id === "barber") setNote("");
          if (
            id === "service" &&
            master &&
            e.target.value &&
            !master.services.includes(e.target.value)
          ) {
            setValue("barber", "");
            setNote("Для этой услуги нужен другой мастер.");
          }
          if (["service", "barber", "date"].includes(id)) {
            setValue("time", "");
            clearErrors("time");
          }
        },
      }),
      "aria-invalid": !!errors[id],
      "aria-describedby": errors[id] ? id + "-error" : undefined,
    };
  }
  function error(id: keyof Selection) {
    return (
      errors[id] && (
        <small role="alert" id={id + "-error"}>
          {errors[id]?.message}
        </small>
      )
    );
  }
  return (
    <>
      <p className={s.notice}>
        <Info size={20} />
        Используйте тестовые контакты. Форма проверяет данные на устройстве,
        ничего не отправляет и не бронирует время.
      </p>
      <noscript>Для проверки формы включите JavaScript.</noscript>
      <form
        className={s.form}
        noValidate
        autoComplete="off"
        onSubmit={handleSubmit(() => {
          finish(true);
          setValue("name", "");
          setValue("phone", "");
          requestAnimationFrame(() =>
            document.getElementById("result")?.focus(),
          );
        })}
      >
        <div>
          <fieldset disabled={!now}>
            <legend>
              <span>01</span> Услуга и мастер
            </legend>
            <label>
              Услуга
              <select {...field("service")}>
                <option value="">Выберите услугу</option>
                {services.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
              {error("service")}
            </label>
            <label>
              Мастер
              <select {...field("barber")}>
                <option value="">Выберите мастера</option>
                {barbers
                  .filter((b) => !service || b.services.includes(service))
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
              </select>
              {error("barber")}
            </label>
            {note && <p role="status">{note}</p>}
          </fieldset>
          <fieldset disabled={!now}>
            <legend>
              <span>02</span> Дата и время
            </legend>
            <label>
              Дата визита
              <input type="date" min={now?.day} {...field("date")} />
              {error("date")}
            </label>
            <div className={s.shortcuts}>
              {now &&
                [0, 1].map((offset) => {
                  const next = new Date(now.day + "T00:00:00Z");
                  next.setUTCDate(next.getUTCDate() + offset);
                  const day = next.toISOString().slice(0, 10);
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={day === date}
                      onClick={() => {
                        if (day === date) return;
                        setValue("date", day, { shouldValidate: true });
                        setValue("time", "");
                        clearErrors("time");
                        finish(false);
                      }}
                    >
                      {offset ? "Завтра" : "Сегодня"}
                    </button>
                  );
                })}
            </div>
            <div className={s.time} role="group" aria-labelledby="slot-title">
              <span id="slot-title">Начало сеанса · Москва</span>
              {times.length ? (
                <div className={s.times}>
                  {times.map((t) => (
                    <label key={t}>
                      <input type="radio" {...field("time")} value={t} />
                      <span>{t}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <p>
                  {unavailable
                    ? "На эту дату нет подходящего времени. Выберите другой день."
                    : "Выберите услугу, мастера и дату, чтобы увидеть время."}
                </p>
              )}
              {expired && !unavailable && (
                <p role="status">Это время уже прошло. Выберите другое.</p>
              )}
              {times.length > 0 && error("time")}
            </div>
          </fieldset>
          <fieldset disabled={!now}>
            <legend>
              <span>03</span> Контакты
            </legend>
            <label>
              Имя
              <input placeholder="Алексей" {...field("name")} />
              {error("name")}
            </label>
            <label>
              Телефон
              <input
                type="tel"
                placeholder="+7 (000) 000-00-00"
                {...field("phone")}
              />
              {error("phone")}
            </label>
          </fieldset>
        </div>
        <aside aria-label="Сведения о визите">
          <h3>Ваш визит</h3>
          <dl>
            {[
              ["Услуга", selected?.name],
              ["Мастер", master?.name],
              ["Дата", date?.split("-").reverse().join(".")],
              ["Время", expired ? "" : time],
              ["Длительность", selected && selected.minutes + " мин"],
            ].map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{value || "—"}</dd>
              </div>
            ))}
          </dl>
          <div className={s.total}>
            Итого <strong>{selected ? price(selected.price) : "—"}</strong>
          </div>
          <div role="status" id="result" tabIndex={-1}>
            {done ? (
              <p>
                <CircleCheck size={18} /> Данные проверены. Запись не создана,
                время не зарезервировано. Контакты очищены.
              </p>
            ) : unavailable || expired ? (
              <p>Измените дату или время визита.</p>
            ) : null}
          </div>
          {done ? (
            <button
              key="reset"
              type="button"
              className="primary"
              onClick={() => {
                reset(empty);
                finish(false);
                setNote("");
                document.getElementById("booking")?.focus();
              }}
            >
              Начать заново
            </button>
          ) : (
            <button key="submit" className="primary" disabled={!now}>
              Проверить данные <ArrowUpRight />
            </button>
          )}
        </aside>
      </form>
    </>
  );
}
