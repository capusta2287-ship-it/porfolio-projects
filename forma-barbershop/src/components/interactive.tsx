"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Menu, X, Maximize2 } from "lucide-react";
import { nav, photos, hours, site } from "@/data/content";
import s from "./media.module.css";
export function MobileMenu() {
  useEffect(() => {
    const header = document.querySelector("header")!;
    const links = Array.from(
      header.querySelectorAll<HTMLAnchorElement>("nav a"),
    );
    const sections = links.map((link) => document.querySelector(link.hash)!);
    let active = -1;
    function sync() {
      header.classList.toggle("scrolled", window.scrollY > 24);
      const edge = header.offsetHeight + 10;
      const next = sections.findIndex((section) => {
        const { top, bottom } = section.getBoundingClientRect();
        return top <= edge && bottom > edge;
      });
      if (next === active) return;
      links[active]?.removeAttribute("aria-current");
      links[next]?.setAttribute("aria-current", "location");
      active = next;
    }
    sync();
    const hero = document.querySelector<HTMLElement>(".hero")!;
    const tracking = matchMedia(
      "(prefers-reduced-motion:no-preference) and (hover:hover) and (pointer:fine)",
    );
    function follow(event: PointerEvent) {
      if (!tracking.matches) return;
      const rect = hero.getBoundingClientRect();
      hero.style.setProperty(
        "--pan",
        ((event.clientX - rect.left) / rect.width - 0.5).toFixed(3),
      );
    }
    function reset() {
      hero.style.removeProperty("--pan");
    }
    hero.addEventListener("pointermove", follow);
    hero.addEventListener("pointerleave", reset);
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("showPhoto");
          observer.unobserve(entry.target);
        }
      }
    });
    document
      .querySelectorAll("[data-reveal]")
      .forEach((el) => observer.observe(el));
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      observer.disconnect();
      hero.removeEventListener("pointermove", follow);
      hero.removeEventListener("pointerleave", reset);
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, []);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className={s.menu}
        aria-label="Открыть меню"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <Menu />
      </button>
      <dialog ref={dialog} aria-label="Навигация" className={s.drawer}>
        <div className={s.menuTop}>
          <span>FORMA</span>
          <button
            onClick={() => dialog.current?.close()}
            aria-label="Закрыть меню"
          >
            <X />
          </button>
        </div>
        {Object.entries({ ...nav, booking: "Записаться" }).map(
          ([id, label]) => (
            <a key={id} href={"#" + id} onClick={() => dialog.current?.close()}>
              {label}
            </a>
          ),
        )}
        <p>
          {site.address}
          <br />
          {hours}
        </p>
      </dialog>
    </>
  );
}
function Controls({
  index,
  count,
  change,
}: {
  index: number;
  count: number;
  change: (n: number) => void;
}) {
  return (
    <div className={s.controls}>
      <span aria-live="polite">0{index + 1}</span>
      <i style={{ "--progress": (index + 1) / count } as React.CSSProperties} />
      <span>0{count}</span>
      <button aria-label="Предыдущее фото" onClick={() => change(-1)}>
        <ArrowLeft />
      </button>
      <button aria-label="Следующее фото" onClick={() => change(1)}>
        <ArrowRight />
      </button>
    </div>
  );
}
const slides = [
  ["cut.webp", "Мастер ножницами прорабатывает силуэт стрижки у виска"],
  ["shave.jpg", "Мастер оформляет бороду"],

  ["atelier.webp", "Зал с тремя креслами и арочными зеркалами"],
];
export function JournalSlider() {
  const [index, set] = useState(0);
  const [loaded, remember] = useState<number[]>([0]);
  const [last, save] = useState(0);
  const shown = loaded.includes(index) ? index : last;
  return (
    <>
      <div className={s.backdrop}>
        {slides.map(([id, alt], i) =>
          loaded.includes(i) || index === i ? (
            <Image
              key={id}
              fill
              alt={alt}
              aria-hidden={i !== shown}
              data-slide={id}
              className={shown === i ? s.active : ""}
              src={"/images/" + id}
              onLoad={() => {
                remember((prev) => (prev.includes(i) ? prev : [...prev, i]));
              }}
              sizes="(max-width:760px) 100vw, 54vw"

              quality={85}
            />
          ) : null,
        )}
      </div>
      <div className={s.switcher}>
        <Controls
          index={index}
          count={slides.length}
          change={(n) => {
            const target = (index + n + slides.length) % slides.length;
            save(shown);
            set(target);
          }}
        />
      </div>
    </>
  );
}
export function Gallery() {
  const ref = useRef<HTMLDialogElement>(null),
    start = useRef([0, 0]);
  const [index, set] = useState(0);
  const [opened, open] = useState(false);
  const [category, filter] = useState("Все");
  const visible = photos.filter(
    (item) => category === "Все" || item.category === category,
  );
  const move = (n: number) =>
    set((i) => (i + n + visible.length) % visible.length);
  return (
    <>
      <div className="sectionTop" data-reveal="copy">
        <h2>
          Наши <em>работы</em>
        </h2>
        <div role="group" aria-label="Категории галереи" className={s.filter}>
          {["Все", "Стрижки", "Борода"].map((name) => (
            <button
              key={name}
              aria-pressed={name === category}
              onClick={() => {
                filter(name);
                set(0);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div key={category} className={s.grid} data-filtered={category !== "Все"}>
        {visible.map(({ id, alt, title, focus, wide }, i) => (
          <button
            key={id}
            className={wide ? s.wide : undefined}
            aria-label={"Увеличить фото. " + title + ". " + alt}
            onClick={() => {
              set(i);
              open(true);
              ref.current?.showModal();
            }}
          >
            <Image
              fill
              style={{ objectPosition: focus }}
              sizes={
                wide
                  ? "(max-width:760px) 89vw, (max-width:1660px) 38vw, 620px"
                  : "(max-width:760px) 44vw, (max-width:1660px) 25vw, 410px"
              }
              src={"/images/" + id + ".jpg"}
              alt={alt}
            />
            <span>{title}</span>
            <Maximize2 aria-hidden />
          </button>
        ))}
      </div>
      <dialog
        onClose={() => open(false)}
        className={s.viewer}
        ref={ref}
        aria-label="Просмотр работ"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") move(1);
          if (e.key === "ArrowLeft") move(-1);
        }}
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
      >
        <button
          className={s.close}
          aria-label="Закрыть фото"
          onClick={() => ref.current?.close()}
        >
          <X />
        </button>
        <div
          onTouchStart={(e) =>
            (start.current = [e.touches[0].clientX, e.touches[0].clientY])
          }
          onTouchEnd={(e) => {
            const d = start.current[0] - e.changedTouches[0].clientX;
            if (
              Math.abs(d) <
              Math.abs(start.current[1] - e.changedTouches[0].clientY)
            )
              return;
            if (Math.abs(d) > 50) move(Math.sign(d));
          }}
        >
          {opened && (
            <Image
              key={index}
              fill
              sizes="90vw"
              quality={85}
              src={"/images/" + visible[index].id + ".jpg"}
              alt={visible[index].alt}
              loading="eager"
            />
          )}
        </div>
        <p aria-live="polite">{visible[index].title}</p>
        <Controls index={index} count={visible.length} change={move} />
      </dialog>
    </>
  );
}

// The origin can differ between a local copy and its hosted preview.
const subscribe = () => () => {};
const locationForShare = () =>
  encodeURIComponent(location.origin + location.pathname);
export function Share() {
  const url = useSyncExternalStore(subscribe, locationForShare, () => "");
  if (!url) return null;
  return (
    <div className="share">
      Поделиться
      <a
        href={"https://t.me/share/url?url=" + url}
        target="_blank"
        rel="noopener noreferrer"
      >
        Telegram
      </a>
      <a
        href={"https://vk.com/share.php?url=" + url}
        target="_blank"
        rel="noopener noreferrer"
      >
        ВКонтакте
      </a>
    </div>
  );
}
