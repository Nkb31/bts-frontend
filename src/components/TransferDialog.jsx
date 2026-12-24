import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiCheck, FiArrowUpRight } from "react-icons/fi";

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export default function TransferDialog({ transfer, recipientName, busy, onConfirm, onClose, demo = false, history = false }) {
  const dialog = useRef(null);
  const [copyStatus, setCopyStatus] = useState("");
  async function copyReference() {
    try {
      await navigator.clipboard.writeText(transfer._id);
      setCopyStatus("Reference copied");
    } catch {
      setCopyStatus("Select the reference to copy it manually.");
    }
  }
  const receipt = Boolean(transfer._id);
  const completed = transfer.status === "COMPLETED";

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog className="transfer-dialog" ref={dialog} aria-labelledby="review-title"
      onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
      <div aria-live="polite">
        {completed ? <FiCheck className="receipt-check" /> : <FiArrowUpRight className="review-arrow" />}
        <p className="section-eyebrow">{demo ? "Demo · No real money" : receipt ? "Transfer receipt" : "Check the recipient and amount"}</p>
        <h2 id="review-title">{completed ? "Transfer complete" : receipt ? transfer.status : "Review transfer"}</h2>
        <p className="review-amount">{money.format(transfer.amount)}</p>
        <dl className={receipt ? "receipt-details" : undefined}>
          <div><dt>From</dt><dd>•••• {transfer.fromAccount?.slice(-8)}</dd></div>
          <div><dt>To</dt><dd>{recipientName && <strong className="block">{recipientName}</strong>}{transfer.toAccount}</dd></div>
          <div><dt>Category</dt><dd>{transfer.category || "Other"}</dd></div>
          {transfer.description && <div><dt>Note</dt><dd>{transfer.description}</dd></div>}
          {receipt && <>
            <div><dt>Reference</dt><dd><span className="select-all">{transfer._id}</span>
              <button className="block ml-auto text-link min-h-11" onClick={copyReference}>Copy reference</button>
              <span role="status">{copyStatus}</span>
            </dd></div>
            <div><dt>Date</dt><dd>{new Date(transfer.createdAt).toLocaleString()}</dd></div>
          </>}
        </dl>
      </div>
      <div className="review-actions">
        {history && completed && !demo && <Link className="text-link" to="/banking" state={{ transaction: transfer._id }}>Dispute transfer</Link>}
        {!receipt && <button disabled={busy} onClick={onClose}>Edit</button>}
        <button className="btn-primary" aria-busy={busy} disabled={busy} onClick={receipt ? onClose : onConfirm}>
          {receipt ? "Done" : busy ? "Sending…" : demo ? "Simulate transfer" : "Confirm and send"}
        </button>
      </div>
    </dialog>
  );
}
