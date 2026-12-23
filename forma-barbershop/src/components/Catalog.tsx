"use client";
import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight, MoveRight } from "lucide-react";
import { barbers, services, price } from "@/data/content";

const details: Record<string, string> = {
  hair: "signature",
  trim: "sculpt",
  combo: "low-fade",
  buzz: "crop",
  shave: "tools",
};
export function Services() {
  const [active, show] = useState(services[0].id);
  return (
    <section id="services" className="paper">
      <div className="wrap block catalog">
        <div>
          <h2 data-reveal="copy">
            Услуги <em>и цены</em>
          </h2>
          <p>Выберите услугу, чтобы перейти к записи.</p>
          <div className="detail" data-reveal>
            {services.map(({ id }) => (
              <Image
                key={id}
                fill
                alt=""
                sizes="(max-width:860px) 1px, 30vw"
                data-selected={active === id}
                src={"/images/" + details[id] + ".jpg"}
              />
            ))}
          </div>
        </div>
        <div className="pricelist" data-reveal="list">
          {services.map((item) => (
            <a
              key={item.id}
              className="service"
              href={"?service=" + item.id + "#booking"}
              onFocus={() => show(item.id)}
              onPointerEnter={() => show(item.id)}
            >
              <div>
                <h3>{item.name}</h3>
                <span>{item.info}</span>
              </div>
              <div className="cost">
                <strong>{price(item.price)}</strong>
                <span>{item.minutes} мин</span>
              </div>
              <ArrowUpRight />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Barbers() {
  const [active, select] = useState(barbers[0].id);
  const person = barbers.find((b) => b.id === active)!;
  return (
    <section id="barbers" className="wrap block team">
      <div className="people" data-reveal="copy">
        <h2>Мастера</h2>
        <div role="group" aria-label="Профили мастеров">
          {barbers.map((b) => (
            <button
              key={b.id}
              aria-pressed={b === person}
              onClick={() => select(b.id)}
            >
              {b.name}
              <MoveRight />
            </button>
          ))}
        </div>
      </div>
      <div className="portrait" data-reveal>
        {barbers.map((b) => (
          <Image
            key={b.id}
            fill
            sizes="(max-width:700px) 89vw, (max-width:960px) 42vw, 33vw"
            data-selected={b === person}
            aria-hidden={b !== person}
            alt={b.name}
            src={"/images/" + b.image + ".jpg"}
          />
        ))}
      </div>
      <div className="profile" data-reveal="copy" aria-live="polite">
        <div key={active}>
          <span>
            <b>{person.experience}</b> лет в профессии
          </span>
          <h3>{person.focus}</h3>
          <p>
            {services
              .filter((s) => person.services.includes(s.id))
              .map((s) => s.name)
              .join(" · ")}
          </p>
          <a className="textlink" href={"?barber=" + active + "#booking"}>
            Выбрать мастера <ArrowUpRight />
          </a>
        </div>
      </div>
    </section>
  );
}
