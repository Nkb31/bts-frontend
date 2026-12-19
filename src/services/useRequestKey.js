import { useRef } from "react";

// Preserve the same key across retries of an unchanged submission.
export default function useRequestKey() {
  const last = useRef(null);
  return (...fields) => {
    const fingerprint = JSON.stringify(fields);
    if (last.current?.fingerprint !== fingerprint) {
      last.current = { fingerprint, key: crypto.randomUUID() };
    }
    return last.current.key;
  };
}
