import { test as base, expect, type Page } from "@playwright/test";
import { slots, dayOffset, endTime } from "../src/features/rules";
import { services, barbers } from "../src/data/content";

const test = base.extend<{ checkPage: void }>({
  checkPage: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (["warning", "error"].includes(message.type()))
          errors.push(message.text());
      });
      page.on("response", (response) => {
        if (response.status() >= 400) errors.push(response.url());
      });
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

test("Moscow timetable, compatibility, closing and date boundaries", () => {
  const now = { day: "2026-12-31", time: "20:30" };
  const tomorrow = dayOffset(now.day, 1);
  expect(tomorrow).toBe("2027-01-01");
  expect(endTime("20:30", 90)).toBe("22:00");
  expect(slots("hair", "mark", now.day, now)).toEqual(["21:00"]);
  expect(slots("buzz", "leo", now.day, now)).toEqual(["21:00", "21:30"]);
  expect(slots("combo", "ivan", now.day, now)).toEqual([]);
  expect(slots("hair", "mark", "2027-02-29", now)).toEqual([]);
  expect(slots("hair", "mark", "2026-12-30", now)).toEqual([]);
  for (const service of services)
    for (const barber of barbers) {
      const times = slots(service.id, barber.id, tomorrow, now);
      if (!barber.services.includes(service.id)) {
        expect(times).toEqual([]);
      } else {
        expect(times[0]).toBe("10:00");
        expect(endTime(times.at(-1)!, service.minutes) <= "22:00").toBe(true);
      }
    }
});

test("hero, team, gallery keyboard controls, reviews and internal links", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("select")).toBeEnabled();
  const invalid = await page
    .locator("a[href^='#']")
    .evaluateAll(
      (anchors) =>
        anchors.filter(
          (a) => !document.getElementById(a.getAttribute("href")!.slice(1)),
        ).length,
    );
  expect(invalid).toBe(0);
  for (const id of ["shave.jpg", "atelier.webp", "cut.webp"]) {
    await button(page, "Следующее фото").click();
    await expect(
      page.locator(".journal img[aria-hidden=false]"),
    ).toHaveAttribute("data-slide", id);
  }
  await button(page, "Предыдущее фото").click();
  for (const master of barbers) {
    await button(page, master.name).click();
    await expect(page.locator(".profile h3")).toHaveText(master.focus);
    await expect(page.locator(".profile a")).toHaveAttribute(
      "href",
      "?barber=" + master.id + "#booking",
    );
  }
  for (const category of ["Стрижки", "Борода", "Все"]) {
    await button(page, category).click();
    await expect(
      page.getByRole("button", { name: /Увеличить фото/ }),
    ).toHaveCount(category === "Все" ? 6 : 3);
  }
  await page
    .getByRole("button", { name: /Увеличить фото/ })
    .first()
    .click();
  const gallery = page.getByRole("dialog");
  await expect(gallery).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(gallery.locator("p")).toHaveText("Объёмный квифф");
  await page.keyboard.press("ArrowLeft");
  await expect(gallery.locator("p")).toHaveText("Низкий фейд");
  await page.keyboard.press("Escape");
  await expect(gallery).toBeHidden();
  await button(page, "Следующий отзыв").click();
  await expect(page.locator("#reviews figure:visible")).toContainText("Никита");
  await button(page, "Предыдущий отзыв").click();
  await expect(page.locator("#reviews figure:visible")).toContainText("Андрей");
});

test("preselection, incompatible barber, changing service, validation and restart", async ({
  page,
}) => {
  await page.goto("/?service=shave&barber=ivan#booking");
  const service = page.locator("select");
  await expect(service).toHaveValue("shave");
  await expect(
    page.getByText("Для этой услуги нужен другой мастер."),
  ).toBeVisible();
  await expect(page.locator("input[name=barber]")).toHaveCount(1);
  await button(page, "Выбрать время").click();
  await expect(page.locator("#barber-error")).toBeVisible();
  await button(page, "Иван Белов").click();
  await page.locator(".profile a").click();
  await expect(service).toHaveValue("");
  await expect(page.locator("[value=ivan]")).toBeChecked();
  await page.locator("a[href='?service=combo#booking']").click();
  await expect(service).toHaveValue("combo");
  await expect(page.locator("[value=ivan]")).toBeChecked();
  await service.selectOption("shave");
  await expect(page.locator("[name=barber]:checked")).toHaveCount(0);
  await page.locator("[value=mark]").check();
  await button(page, "Выбрать время").click();
  await page.locator("[type=date]").fill("2020-04-04");
  await button(page, "К контактам").click();
  await expect(page.locator("#date-error")).toBeVisible();
  await page.getByRole("button", { name: /Завтра/ }).click();
  await button(page, "К контактам").click();
  await expect(page.locator("#time-error")).toBeVisible();
  await page.locator("[name=time]").first().check();
  await button(page, "Назад").click();
  await service.selectOption("trim");
  await button(page, "Выбрать время").click();
  await expect(page.locator("[name=time]:checked")).toHaveCount(0);
  await page.locator("[name=time]").first().check();
  await expect(page.locator("aside")).toContainText("10:00 – 10:45");
});

for (const mobile of [false, true]) {
  test(
    "booking to local confirmation " + (mobile ? "on mobile" : "on desktop"),
    async ({ page }) => {
      if (mobile) await page.setViewportSize({ width: 375, height: 812 });
      const privateRequests: string[] = [];
      page.on("request", (r) => {
        if (r.method() !== "GET" || r.url().includes("0000000"))
          privateRequests.push(r.url());
      });
      await page.goto("/");
      await page.locator(".cover a").click();
      await button(page, "Выбрать время").click();
      await expect(page.locator("#service-error")).toBeVisible();
      await page.locator("select").selectOption("combo");
      await page.locator("[name=barber][value=leo]").check();
      await button(page, "Выбрать время").click();
      await page.getByRole("button", { name: /Завтра/ }).click();
      await expect(page.locator("[name=time]")).toHaveCount(22);
      await page.locator("[name=time]").last().check();
      await button(page, "К контактам").click();
      const summary = page.locator("aside");
      for (const value of ["Лев Орлов", "20:30 – 22:00", "90 мин", "3 600 ₽"])
        await expect(summary).toContainText(value);
      await page.locator("[name=name]").fill("123");
      await page.locator("[name=phone]").fill("+7 000");
      await button(page, "Проверить данные").click();
      await expect(page.locator("#name-error")).toBeVisible();
      await expect(page.locator("#phone-error")).toBeVisible();
      await page.locator("[name=name]").fill("Тест");
      await page.locator("[name=phone]").fill("+7 (000) 000-00-00");
      await button(page, "Проверить данные").click();
      await expect(page.locator("#result")).toContainText("Запись не создана");
      await expect(page.locator("[name=phone]")).toHaveValue("");
      await expect(page.locator("[name=name]")).toHaveValue("");
      expect(privateRequests).toEqual([]);
      await button(page, "Начать заново").click();
      await expect(page.locator("select")).toHaveValue("");
      await expect(page.locator("#result")).toHaveCount(0);
    },
  );
}
test("mobile menu, touch gallery and closing the viewer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await button(page, "Открыть меню").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("link", { name: "Галерея" }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/#gallery$/);
  await button(page, "Борода").click();
  await page
    .getByRole("button", { name: /Увеличить фото/ })
    .first()
    .click();
  const image = dialog.locator("img");
  await image.dispatchEvent("touchstart", {
    touches: [{ identifier: 1, clientX: 280, clientY: 120 }],
  });
  await image.dispatchEvent("touchend", {
    changedTouches: [{ identifier: 1, clientX: 50, clientY: 116 }],
  });
  await expect(dialog.locator("p")).toHaveText("Стрижка бороды");
  await button(page, "Закрыть фото").click();
  await expect(dialog).toBeHidden();
});
test("responsive layout, images, standard and reduced motion", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [320, 568],
    [375, 812],
    [390, 844],
    [430, 932],
    [720, 900],
    [800, 600],
    [768, 1024],
    [900, 768],
    [1024, 768],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [2560, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const overlaps = await page.evaluate(() => {
      const overlap = (a: string, b: string) => {
        const x = document.querySelector(a)!.getBoundingClientRect(),
          y = document.querySelector(b)!.getBoundingClientRect();
        return (
          x.right > y.left &&
          x.left < y.right &&
          x.top < y.bottom &&
          x.bottom > y.top
        );
      };
      return (
        overlap(".meta", ".hero button") ||
        overlap("header .logo", "header .outline") ||
        overlap(".meta", ".cover a") ||
        overlap(".meta", ".down")
      );
    });
    expect(overlaps, "overlap at " + width).toBe(false);
  }
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    ),
  ).toBe("auto");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    ),
  ).toBe("smooth");
  await page.evaluate(async () => {
    await Promise.all(
      [...document.images].map((img) => {
        img.loading = "eager";
        return img.decode();
      }),
    );
  });
  expect(
    await page.evaluate(() =>
      Array.from(document.images).filter((img) => !img.naturalWidth),
    ),
  ).toEqual([]);
});

test("an expired time cannot pass the last step", async ({ page }) => {
  await page.clock.install({ time: new Date("2027-01-03T06:59:05Z") });
  await page.goto("/?service=hair&barber=mark#booking");
  await button(page, "Выбрать время").click();
  await page.locator("input[value='10:00']").check();
  await button(page, "К контактам").click();
  await page.locator("[name=name]").fill("Тест");
  await page.locator("[name=phone]").fill("8 000 000-00-00");
  await page.clock.fastForward(61000);
  await expect(page.locator("form").getByRole("alert")).toContainText(
    "Время уже прошло",
  );
  await button(page, "Проверить данные").click();
  await expect(page.locator("#step-title")).toHaveText("Дата и время");
  await expect(page.locator("input[value='10:00']")).toHaveCount(0);
  await expect(page.locator("#result")).toHaveCount(0);
});

test.describe("3D studio", () => {
  test("rotate tools, switch model without replacing the canvas, then select a service", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("select")).toBeEnabled();
    await page.locator(".exhibit").click();
    const viewer = page.getByRole("dialog", { name: "Инструменты мастера" });
    const canvas = viewer.locator("canvas[data-ready]");
    await expect(canvas).toBeVisible({ timeout: 20000 });
    await canvas.press("Home");
    // Wait until the GPU compositor has presented the first stable frame.
    let initial = await canvas.screenshot();
    await expect
      .poll(
        async () => {
          const next = await canvas.screenshot();
          const stable = initial.equals(next);
          initial = next;
          return stable;
        },
        { timeout: 10000 },
      )
      .toBe(true);
    await canvas.press("ArrowRight");
    await expect
      .poll(async () => initial.equals(await canvas.screenshot()))
      .toBe(false);
    await canvas.press("Home");
    await expect
      .poll(async () => initial.equals(await canvas.screenshot()))
      .toBe(true);
    const box = (await canvas.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.45);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.62, {
      steps: 4,
    });
    await page.mouse.up();
    await expect
      .poll(async () => initial.equals(await canvas.screenshot()))
      .toBe(false);
    const original = await canvas.elementHandle();
    for (const name of [
      "Опасная бритва",
      "Помазок",
      "Ножницы",
      "Опасная бритва",
    ]) {
      await viewer.getByLabel("Следующий инструмент").click();
      await expect(viewer.locator("h2")).toHaveText(name);
      expect(await original!.evaluate((el) => el.isConnected)).toBe(true);
    }
    await viewer.getByRole("link", { name: /Королевское бритьё/ }).click();
    await expect(viewer).toBeHidden();
    await expect(page).toHaveURL(/\?service=shave#booking$/);
    await expect(page.locator("select")).toHaveValue("shave");
  });
});
test("mobile studio keeps posters and service links available without WebGL", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = new Proxy(
      HTMLCanvasElement.prototype.getContext,
      {
        apply(fn, canvas, args) {
          if (args[0] === "webgl2") return null;
          return Reflect.apply(fn, canvas, args);
        },
      },
    );
  });
  await page.goto("/");
  await expect(page.locator("select")).toBeEnabled();
  await page.locator(".exhibit").click();
  const viewer = page.getByRole("dialog", { name: "Инструменты мастера" });
  await expect(viewer.getByRole("status")).toHaveText("Статичный вид", {
    timeout: 15000,
  });
  await viewer.getByLabel("Предыдущий инструмент").click();
  await expect(viewer.locator("h2")).toHaveText("Помазок");
  await expect(viewer.getByRole("link")).toHaveAttribute(
    "href",
    "?service=trim#booking",
  );
  await page.keyboard.press("Escape");
  await expect(page.locator(".exhibit")).toBeFocused();
  await page.locator(".exhibit").click();
  await viewer.getByRole("link").click();
  await expect(page.locator("select")).toHaveValue("trim");
});
