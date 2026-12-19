import { createServer } from "vite"
import { createServer as createHttpServer } from "node:http"
import { appFor } from "./app.ts"
import { connect } from "./database.ts"
const app = appFor(connect(process.env.DB_PATH || "data/forma.sqlite"), false)
const server = createHttpServer(app)
const vite = await createServer({ server: { middlewareMode: true, ws: { server } } })
app.use(vite.middlewares)
const port = Number(process.env.PORT || 3000)
const host = process.env.HOST || "127.0.0.1"
server.listen(port, host, () => console.log("Forma CRM — http://" + host + ":" + port))
