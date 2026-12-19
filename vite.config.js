import { readFileSync } from "node:fs"
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Serve Tesseract's exact filenames locally in development and production.
const assets = {
  "ocr/eng.traineddata.gz": "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
  "ocr/worker.min.js": "tesseract.js/dist/worker.min.js",
  "ocr/tesseract-core-lstm.wasm.js": "tesseract.js-core/tesseract-core-lstm.wasm.js",
}
const read = name => readFileSync(new URL("./node_modules/" + assets[name], import.meta.url))
const localOcr = {
  name: "local-ocr",
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const name = req.url.split("?")[0].slice(1)
      if (!Object.hasOwn(assets, name)) return next()
      res.setHeader("Content-Type", name.endsWith(".js") ? "application/javascript" : "application/octet-stream")
      res.end(read(name))
    })
  },
  generateBundle() {
    for (const fileName of Object.keys(assets)) {
      this.emitFile({ type: "asset", fileName, source: read(fileName) })
    }
  },
}
export default defineConfig({
  plugins: [react(), tailwindcss(), localOcr],
})
