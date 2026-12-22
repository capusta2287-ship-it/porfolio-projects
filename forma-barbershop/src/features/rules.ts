import { z } from "zod";
import { services, barbers, site } from "../data/content";
const moscowClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: site.zone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const localDate = z.iso.date();
export function today() {
  const parts = Object.fromEntries(
    moscowClock
      .formatToParts(new Date())
      .map(({ type, value }) => [type, value]),
  );
  return {
    day: [parts.year, parts.month, parts.day].join("-"),
    time: parts.hour + ":" + parts.minute,
  };
}
function clock(minutes: number) {
  return [Math.floor(minutes / 60), minutes % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
export function endTime(start: string, duration: number) {
  const [hour, minute] = start.split(":").map(Number);
  return clock(hour * 60 + minute + duration);
}
export function dayOffset(day: string, offset: number) {
  const next = new Date(day + "T00:00:00Z");
  next.setUTCDate(next.getUTCDate() + offset);
  return next.toISOString().slice(0, 10);
}
export function slots(
  service: string,
  barber: string,
  date: string,
  now = today(),
) {
  const item = services.find((s) => s.id === service);
  if (
    !item ||
    !localDate.safeParse(date).success ||
    date < now.day ||
    !barbers.some((b) => b.id === barber && b.services.includes(service))
  )
    return [];
  const times = [];
  for (let m = site.open * 60; m + item.minutes <= site.close * 60; m += 30) {
    const time = clock(m);
    if (date > now.day || time > now.time) times.push(time);
  }
  return times;
}
export const schema = z
  .object({
    service: z
      .string()
      .refine((id) => services.some((s) => s.id === id), "Выберите услугу"),
    barber: z.string().min(1, "Выберите мастера"),
    date: z
      .string()
      .refine(
        (d) => localDate.safeParse(d).success && d >= today().day,
        "Укажите сегодняшнюю или будущую дату",
      ),
    time: z.string().min(1, "Выберите время"),
    name: z
      .string()
      .trim()
      .min(2, "Введите имя, минимум две буквы")
      .max(60, "До 60 символов")
      .regex(
        /^[\p{L}]+(?:[- '’][\p{L}]+)*$/u,
        "Используйте буквы, пробел или дефис",
      ),
    phone: z
      .string()
      .trim()
      .refine(
        (p) =>
          /^(?:\+7|8)[ -]?(?:\(\d{3}\)|\d{3})[ -]?\d{3}[ -]?\d{2}[ -]?\d{2}$/.test(
            p,
          ),
        "Укажите номер в формате +7 (000) 000-00-00 или 8 000 000-00-00",
      ),
  })
  .superRefine((v, ctx) => {
    if (
      v.service &&
      v.barber &&
      !barbers.some((b) => b.id === v.barber && b.services.includes(v.service))
    )
      ctx.addIssue({
        code: "custom",
        path: ["barber"],
        message: "Выберите другого мастера",
      });
    if (v.time && !slots(v.service, v.barber, v.date).includes(v.time))
      ctx.addIssue({
        code: "custom",
        path: ["time"],
        message: "Выберите актуальное время",
      });
  });
export type Selection = z.infer<typeof schema>;
