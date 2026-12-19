import { useState } from "react";

export default function StatementReader() {
  const [result, setResult] = useState(null);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");

  async function read(event) {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = "";
    setResult(null);
    setError("");
    setProgress("Opening statement…");
    try {
      const { inspect } = await import("../services/readStatement");
      setResult(await inspect(file, setProgress));
    } catch (err) {
      setError(/^(Choose |No text found)/.test(err.message) ? err.message : "Couldn’t read the file. Try an unlocked PDF or a clear English scan.");
    } finally { setProgress(""); }
  }

  return <section className="feature-card min-w-0 rounded-2xl p-5 sm:p-6">
    <h2 className="text-heading-lg font-medium">Read a statement</h2>
    <p className="mt-1 text-body-sm text-mute">Check one INR statement for balances and merchant names. Files stay in this browser and never change your ledger.</p>
    <label className="mt-4 block text-body-sm">English PDF up to 10 pages, PNG or JPEG · 10 MB maximum
      <input type="file" accept="application/pdf,image/png,image/jpeg" disabled={!!progress} onChange={read}
        className="mt-2 block w-full text-body-sm file:mr-3 file:cursor-pointer file:rounded-md file:bg-link-soft file:px-4 file:py-2 file:text-link" />
    </label>
    <p role="status" className="mt-2 text-body-sm">{error || progress}</p>
    {result && <div className="mt-4 space-y-3 text-body-sm">
      <p>{result.ocr ? "OCR used" : "PDF text"} · {result.lines} lines read. Verify extracted amounts against the original.</p>
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Object.entries(result.totals).map(([label,value]) => <div key={label}>
          <dt className="text-mute">{label}</dt>
          <dd className="text-lg font-medium">{(value/100).toLocaleString("en-IN", { style: "currency", currency: "INR" })}</dd>
        </div>)}
      </dl>
      <p>{result.balanced === null ? "Couldn’t identify all four totals." : result.balanced ? "Opening balance plus credits minus debits matches the closing balance." : "The totals don’t reconcile. Check the extracted text."}</p>
      <p>Possible merchants · {result.merchants.join(", ") || "None recognized"}</p>
      <details><summary className="cursor-pointer text-link">Extracted text</summary>
        <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-all">{result.content}</pre>
      </details>
      <button type="button" className="btn-ghost-sm" onClick={() => setResult(null)}>Clear analysis</button>
    </div>}
  </section>;
}
