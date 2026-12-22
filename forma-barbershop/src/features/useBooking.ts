"use client";
import { useEffect, useState } from "react";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { services, barbers } from "@/data/content";
import { schema, slots, today, dayOffset, type Selection } from "./rules";
const empty: Selection = {
  service: "",
  barber: "",
  date: "",
  time: "",
  name: "",
  phone: "",
};

export function useBooking() {
  const {
    register,
    reset,
    control,
    setValue,
    getValues,
    clearErrors,
    handleSubmit,
    trigger,
    formState: { errors },
  } = useForm<Selection>({
    resolver: zodResolver(schema),
    defaultValues: empty,
    mode: "onTouched",
    reValidateMode: "onChange",
  });
  const { service, barber, date, time } = useWatch({ control });
  const [now, tick] = useState<ReturnType<typeof today> | null>(null);
  const [step, go] = useState(0);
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
      go(0);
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
      history.pushState(null, "", a.href);
      section?.focus({ preventScroll: true });
      section?.scrollIntoView();
    }
    function clear() {
      reset(empty);
      go(0);
      finish(false);
      setNote("");
    }
    function update() {
      tick(today());
    }
    function restore() {
      if (location.hash === "#booking") choose(new URL(location.href));
    }
    choose(new URL(location.href));
    const frame = requestAnimationFrame(update);
    const clock = setInterval(update, 30000);
    document.addEventListener("click", click);
    window.addEventListener("popstate", restore);
    window.addEventListener("pagehide", clear);
    window.addEventListener("pageshow", update);
    return () => {
      clearInterval(clock);
      cancelAnimationFrame(frame);
      document.removeEventListener("click", click);
      window.removeEventListener("popstate", restore);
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
          clearErrors(id);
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
  function changeStep(index: number) {
    go(index);
    requestAnimationFrame(() => {
      const title = document.getElementById("step-title");
      title?.focus({ preventScroll: true });
      document.getElementById("steps")?.scrollIntoView({ block: "start" });
    });
  }
  async function next() {
    if (
      step === 0 &&
      (await trigger(["service", "barber"], { shouldFocus: true }))
    ) {
      const current = today();
      tick(current);
      if (!date || date < current.day) {
        const open = slots(
          getValues("service"),
          getValues("barber"),
          current.day,
          current,
        );
        setValue("date", open.length ? current.day : dayOffset(current.day, 1));
        setValue("time", "");
        clearErrors(["date", "time"]);
      }
      changeStep(1);
    } else if (step === 1) {
      tick(today());
      if (await trigger(["date", "time"], { shouldFocus: true })) changeStep(2);
    }
  }
  const submit = handleSubmit(
    () => {
      finish(true);
      setValue("name", "");
      setValue("phone", "");
      requestAnimationFrame(() => document.getElementById("result")?.focus());
    },
    (issues) => {
      tick(today());
      if (issues.service || issues.barber) changeStep(0);
      else if (issues.time || issues.date) changeStep(1);
    },
  );

  function pickDate(day: string) {
    if (day === date) return;
    setValue("date", day, { shouldValidate: true });
    setValue("time", "");
    clearErrors("time");
  }
  function restart() {
    reset(empty);
    setNote("");
    finish(false);
    history.replaceState(null, "", location.pathname + "#booking");
    changeStep(0);
  }
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (done) return;
    if (step === 2) void submit(e);
    else void next();
  }
  return {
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
  };
}
