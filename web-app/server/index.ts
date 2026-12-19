import { appFor } from "./app.ts"
import { connect } from "./database.ts"
import { existsSync } from "node:fs"
if (!existsSync("dist/index.html")) throw new Error("Сначала выполните npm run build.")
const db = connect(process.env.DB_PATH || "data/forma.sqlite")
const port = Number(process.env.PORT || 3000)
const host = process.env.HOST || (process.argv.includes("--cloud") ? "0.0.0.0" : "127.0.0.1")
appFor(db).listen(port, host, () => console.log("Forma CRM — http://" + host + ":" + port))
