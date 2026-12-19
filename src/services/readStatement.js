import { summarizeText } from "./merchants";

async function ocrWorker() {
  const { createWorker } = await import("tesseract.js");
  const root = window.location.origin + "/ocr";
  return createWorker("eng", 1, {
    workerPath: root + "/worker.min.js", corePath: root + "/tesseract-core-lstm.wasm.js",
    langPath: root, cacheMethod: "none", workerBlobURL: false,
  });
}

function pageText(content) {
  const lines = new Map();
  for (const item of content.items) {
    if (!item.str?.trim()) continue;
    const y = Math.round(item.transform[5]);
    if (!lines.has(y)) lines.set(y, []);
    lines.get(y).push(item);
  }
  return [...lines.values()].map(items => items.sort((a,b) => a.transform[4]-b.transform[4])
    .map(item => item.str).join(" ")).join("\n");
}

export async function inspect(file, progress) {
  if (!file || file.size > 10 * 1024 * 1024) throw new Error("Choose a file up to 10 MB.");
  let worker, task;
  const text = [];
  async function recognize(image) {
    progress("Reading English text…");
    worker ??= await ocrWorker();
    const result = await worker.recognize(image);
    return result.data.text;
  }
  try {
    if (file.type === "application/pdf") {
      const pdf = await import("pdfjs-dist");
      const workerUrl = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
      pdf.GlobalWorkerOptions.workerSrc = workerUrl.default;
      task = pdf.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false, useSystemFonts: true });
      const document = await task.promise;
      if (document.numPages > 10) throw new Error("Choose a PDF of up to 10 pages.");
      for (let i = 1; i <= document.numPages; i++) {
        progress("Reading page " + i + " of " + document.numPages);
        const page = await document.getPage(i);
        let content = pageText(await page.getTextContent());
        if (content.trim().length < 40) {
          const size = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: Math.min(3, 2400 / Math.max(size.width, size.height)) });
          const canvas = window.document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
          content = await recognize(canvas);
        }
        text.push(content);
        page.cleanup();
      }
    } else if (["image/png", "image/jpeg"].includes(file.type)) {
      const bitmap = await createImageBitmap(file);
      try {
        const scale = Math.min(1, 2600 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width * scale;
        canvas.height = bitmap.height * scale;
        canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        text.push(await recognize(canvas));
      } finally { bitmap.close(); }
    } else throw new Error("Choose a PDF, PNG or JPEG.");
    const content = text.join("\n").trim();
    if (!content) throw new Error("No text found. Try a clearer scan.");
    return { ...summarizeText(content), content, ocr: Boolean(worker) };
  } finally {
    await worker?.terminate();
    await task?.destroy();
  }
}
