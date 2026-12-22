"use client";
import Image from "next/image";
import { services, barbers, price } from "@/data/content";
import { dayOffset, type Selection } from "./rules";
import { useBooking } from "./useBooking";
import Summary from "./Summary";
import {
  ArrowRight,
  ArrowLeft,
  CircleCheck,
  Check,
  ChevronDown,
} from "lucide-react";
import s from "./booking.module.css";

const steps = ["Услуга и мастер", "Дата и время", "Контакты"];
const weekday = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "UTC",
  weekday: "short",
});
export default function Booking() {
  const {
    field,
    errors,
    now,
    step,
    done,
    note,
    service,
    selected,
    master,
    date,
    time,
    times,
    unavailable,
    expired,
    changeStep,
    pickDate,
    restart,
    onSubmit,
  } = useBooking();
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
        <strong>Деморежим.</strong> Время рассчитано по графику. Форма проверяет
        данные на устройстве, ничего не отправляет и не бронирует.
      </p>
      <noscript>Для проверки формы включите JavaScript.</noscript>
      <form
        className={s.form}
        noValidate
        autoComplete="off"
        onSubmit={onSubmit}
      >
        <div hidden={done}>
          <ol className={s.steps} id="steps">
            {steps.map((label, i) => (
              <li key={label} aria-current={i === step ? "step" : undefined}>
                <button
                  type="button"
                  disabled={i >= step}
                  onClick={() => changeStep(i)}
                >
                  <span>0{i + 1}</span> {label}
                </button>
              </li>
            ))}
          </ol>
          <h3 id="step-title" tabIndex={-1}>
            {steps[step]}
          </h3>
          <fieldset hidden={step !== 0} disabled={!now} aria-label={steps[0]}>
            <label className={s.label}>
              Услуга
              <span className={s.select}>
                <select {...field("service")}>
                  <option value="">Выберите услугу</option>
                  {services.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} · {price(item.price)}
                    </option>
                  ))}
                </select>
                <ChevronDown />
              </span>
              {error("service")}
            </label>
            <div role="group" aria-labelledby="barber-title">
              <span id="barber-title" className={s.label}>
                Мастер
              </span>
              <div className={s.people}>
                {barbers
                  .filter((b) => !service || b.services.includes(service))
                  .map((b) => (
                    <label key={b.id}>
                      <input type="radio" {...field("barber")} value={b.id} />
                      <span>
                        <Image
                          width={44}
                          height={44}
                          sizes="44px"
                          style={{
                            objectPosition:
                              b.id === "leo" ? "25% 50%" : "50% 34%",
                          }}
                          src={"/images/" + b.image + ".jpg"}
                          alt=""
                        />
                        {b.name}
                        <Check size={16} />
                      </span>
                    </label>
                  ))}
              </div>
              {error("barber")}
              {note && <p role="status">{note}</p>}
            </div>
          </fieldset>
          <fieldset hidden={step !== 1} disabled={!now} aria-label={steps[1]}>
            <div>
              <label className={s.date}>
                Дата визита
                <input type="date" min={now?.day} {...field("date")} />
              </label>
              {error("date")}
              <div className={s.shortcuts}>
                {now &&
                  [0, 1, 2, 3, 4].map((offset) => {
                    const day = dayOffset(now.day, offset);
                    return (
                      <button
                        key={day}
                        type="button"
                        aria-pressed={day === date}
                        onClick={() => pickDate(day)}
                      >
                        <span>
                          {["Сегодня", "Завтра"][offset] ||
                            weekday.format(new Date(day))}
                        </span>
                        {day.slice(8)}.{day.slice(5, 7)}
                      </button>
                    );
                  })}
              </div>
            </div>
            <div role="group" aria-labelledby="slot-title">
              <span className={s.label} id="slot-title">
                Начало сеанса · Москва
              </span>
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
                <p role="status">
                  {unavailable
                    ? "На эту дату нет подходящего времени. Выберите другой день."
                    : "Выберите дату визита."}
                </p>
              )}
              {expired && !unavailable && (
                <p role="status">Это время уже прошло. Выберите другое.</p>
              )}
              {times.length > 0 && error("time")}
            </div>
          </fieldset>
          <fieldset hidden={step !== 2} disabled={!now} aria-label={steps[2]}>
            <p>Используйте тестовое имя и номер телефона.</p>
            <label className={s.label}>
              Имя
              <input placeholder="Алексей" {...field("name")} />
              {error("name")}
            </label>
            <label className={s.label}>
              Телефон
              <input
                type="tel"
                placeholder="+7 (000) 000-00-00"
                {...field("phone")}
              />
              {error("phone")}
            </label>
            {expired && (
              <p role="alert">
                Время уже прошло. Вернитесь к выбору даты и времени.
              </p>
            )}
          </fieldset>
        </div>
        {done && (
          <div className={s.result} id="result" tabIndex={-1} role="status">
            <CircleCheck size={48} />
            <h3>Данные проверены</h3>
            <p>
              Запись не создана, время не зарезервировано. Тестовые контакты
              очищены.
            </p>
          </div>
        )}
        <Summary
          compact={step === 0 && !done}
          service={selected}
          master={master}
          date={date}
          time={expired && !done ? "" : time}
        />
        <div className={s.actions}>
          {done ? (
            <button
              type="button"
              key="reset"
              className="outline"
              onClick={restart}
            >
              Начать заново
            </button>
          ) : (
            <>
              {step > 0 && (
                <button
                  className={s.back}
                  type="button"
                  onClick={() => changeStep(step - 1)}
                  aria-label="Назад"
                >
                  <ArrowLeft />
                  <span>Назад</span>
                </button>
              )}
              <button type="submit" className="primary" disabled={!now}>
                {["Выбрать время", "К контактам", "Проверить данные"][step]}{" "}
                <ArrowRight />
              </button>
            </>
          )}
        </div>
      </form>
    </>
  );
}
