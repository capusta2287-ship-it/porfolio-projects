"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Maximize2,
  X,
  Rotate3D,
} from "lucide-react";
import { services, price } from "@/data/content";
import s from "./showcase.module.css";

const exhibits = [
  { name: "Ножницы", id: "shears", service: "hair" },
  { name: "Опасная бритва", id: "razor", service: "shave" },
  { name: "Помазок", id: "brush", service: "trim" },
];

type Controller = ReturnType<typeof import("./studio").mount>;

function Model({ index, large = false }: { index: number; large?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const current = useRef(index);
  const timer = useRef<number>(undefined);
  const clearHover = () => window.clearTimeout(timer.current);
  useEffect(() => clearHover, []);
  const controller = useRef<Controller>(undefined);
  const [active, activate] = useState(large);
  const [state, setState] = useState<"loading" | "ready" | "static">("loading");
  const exhibit = exhibits[index];

  useEffect(() => {
    current.current = index;
    controller.current?.change(index);
  }, [index]);

  useEffect(() => {
    if (!active) return;
    let stopped = false;
    const el = ref.current!;
    import("./studio")
      .then(({ mount }) => {
        if (stopped) return;
        controller.current = mount(el, current.current, large, (ready) =>
          setState(ready ? "ready" : "static"),
        );
        if (!controller.current) setState("static");
      })
      .catch(() => {
        if (!stopped) setState("static");
      });
    return () => {
      stopped = true;
      controller.current?.dispose();
      controller.current = undefined;
    };
  }, [active, large]);

  return (
    <span
      className={s.model}
      onPointerLeave={clearHover}
      onPointerDown={clearHover}
      onPointerEnter={(e) => {
        if (
          !active &&
          e.pointerType === "mouse" &&
          !matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
          timer.current = window.setTimeout(() => activate(true), 160);
        }
      }}
    >
      <span
        className={s.poster}
        key={exhibit.id}
        style={{ backgroundImage: "url(/models/" + exhibit.id + ".webp)" }}
      />
      <canvas
        ref={ref}
        aria-hidden={!large || state !== "ready"}
        tabIndex={large && state === "ready" ? 0 : undefined}
        aria-label={
          large
            ? exhibit.name + ". Вращение стрелками, возврат клавишей Home."
            : undefined
        }
      />
      {large && (
        <span className={s.hint} role="status">
          {state === "static" ? (
            "Статичный вид"
          ) : state === "loading" ? (
            "Загружаем 3D-модель…"
          ) : (
            <>
              <Rotate3D size={19} /> Вращайте движением или стрелками
            </>
          )}
        </span>
      )}
    </span>
  );
}

export default function Showcase() {
  const [index, show] = useState(0);
  const [opened, open] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const item = exhibits[index];
  const service = services.find((s) => s.id === item.service)!;
  const controls = (
    <div className="dial">
      <button
        className="round"
        aria-label="Предыдущий инструмент"
        onClick={() => show((index + exhibits.length - 1) % exhibits.length)}
      >
        <ArrowLeft />
      </button>
      <span aria-live="polite">
        <span className="sr">{item.name} </span>0{index + 1}
        <i />0{exhibits.length}
      </span>
      <button
        className="round"
        aria-label="Следующий инструмент"
        onClick={() => show((index + 1) % exhibits.length)}
      >
        <ArrowRight />
      </button>
    </div>
  );
  return (
    <div className="showcase">
      <button
        className="exhibit"
        aria-label={"Рассмотреть инструмент в 3D. " + item.name}
        aria-haspopup="dialog"
        onClick={() => {
          open(true);
          dialog.current?.showModal();
        }}
      >
        <Model index={index} />
        <span className="inspect" aria-hidden>
          3D <Maximize2 size={14} />
        </span>
      </button>
      {controls}
      <dialog
        ref={dialog}
        onClose={() => open(false)}
        className={s.viewer}
        aria-label="Инструменты мастера"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        {opened && (
          <div>
            <button
              className="round"
              aria-label="Закрыть инструмент"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
            <h2 aria-live="polite">{item.name}</h2>
            <Model index={index} large />
            {controls}
            <a
              className="textlink"
              onClick={() => dialog.current?.close()}
              href={"?service=" + item.service + "#booking"}
            >
              {service.name} · {price(service.price)} <ArrowUpRight />
            </a>
          </div>
        )}
      </dialog>
    </div>
  );
}
