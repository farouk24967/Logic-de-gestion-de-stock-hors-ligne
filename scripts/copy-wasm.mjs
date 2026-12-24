// Copie le moteur de lecture des codes-barres dans « public » pour qu'il fonctionne sans Internet.
import { copyFileSync } from "node:fs"

copyFileSync("node_modules/zxing-wasm/dist/reader/zxing_reader.wasm", "public/zxing_reader.wasm")
