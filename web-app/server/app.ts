import express, { type ErrorRequestHandler } from "express"
import helmet from "helmet"
import type { DatabaseSync } from "node:sqlite"
import { resolve } from "node:path"
import { ZodError } from "zod"
import { change, loadData } from "./database.ts"
import { Problem } from "./validation.ts"

export function appFor(db: DatabaseSync, production = true, cloudPreview = false) {
  const app = express()
  app.disable("x-powered-by")
  app.use(
    helmet({
      contentSecurityPolicy: production
        ? {
            directives: {
              "upgrade-insecure-requests": null,
              "frame-ancestors": cloudPreview
                ? ["'self'", "https://chatgpt.com", "https://codex.openai.com"]
                : ["'self'"],
            },
          }
        : false,
      // CSP limits the preview to the trusted parent origins above.
      xFrameOptions: cloudPreview && production ? false : { action: "sameorigin" },
      strictTransportSecurity: false,
    }),
  )
  app.use(
    "/api",
    (req, res, next) => {
      res.set("Cache-Control", "no-store")
      if (Object.keys(req.query).length) throw new Problem("Параметры запроса не поддерживаются.")
      if (req.method !== "GET") {
        if (
          req.get("sec-fetch-site") === "cross-site" ||
          !req.is("application/json") ||
          req.get("x-forma") !== "1"
        )
          throw new Problem("Недопустимый запрос.", 403)
      }
      next()
    },
    express.json({ limit: "32kb", strict: true }),
  )
  app.get("/api/data", (_, res) => res.json(loadData(db)))
  app.use("/api", (req, res) => {
    const match =
      /^\/(orders|entries|clients|services|employees|bookings|settings|demo)(?:\/([1-9]\d{0,14}))?$/.exec(
        req.path,
      )
    if (!match) throw new Problem("Раздел не найден.", 404)
    const [, resource, rawId] = match
    const id = rawId ? Number(rawId) : undefined
    const method = resource === "settings" ? "PUT" : id ? "PUT" : "POST"
    const remove = req.method === "DELETE" && ["clients", "entries"].includes(resource) && !!id
    if ((id && ["settings", "demo"].includes(resource)) || (!remove && req.method !== method))
      throw new Problem("Метод не поддерживается.", 405)
    if (remove && (!req.body || Object.keys(req.body).length > 0 || Array.isArray(req.body)))
      throw new Problem("Недопустимые параметры.")
    res.json(change(db, Number(req.get("if-match")), resource, req.body, id, remove))
  })
  const errors: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof Problem) res.status(err.status).json({ error: err.message })
    else if (err instanceof ZodError) {
      const issue = err.issues[0]
      const hints: Record<string, string> = {
        amount: "Сумма должна быть от 1 до 10 000 000 ₽.",
        price: "Проверьте стоимость.",
        title: "Введите название от 2 до 90 символов.",
        phone: "Проверьте телефон. Нужны от 7 до 15 цифр.",
        name: "Введите название или имя длиной от 2 до 90 символов.",
        email: "Проверьте адрес электронной почты.",
        days: "Выберите рабочие дни.",
        role: "Укажите должность.",
        time: "Проверьте время.",
        date: "Проверьте дату.",
        created: "Проверьте дату создания.",
        completed: "Проверьте дату выполнения.",
        clientId: "Выберите клиента.",
        employeeId: "Выберите сотрудника.",
        serviceId: "Выберите услугу.",
      }
      res.status(400).json({
        error:
          hints[String(issue.path[0])] ??
          (issue.code === "custom" ? issue.message : "Проверьте поля формы."),
      })
    } else if (err?.status >= 400 && err.status < 500)
      res.status(err.status).json({ error: "Некорректный формат или размер запроса." })
    else {
      console.error(err)
      res.status(500).json({ error: "Ошибка сервера. Попробуйте ещё раз." })
    }
  }
  app.use(errors)
  if (production) app.use(express.static(resolve("dist")))
  return app
}
