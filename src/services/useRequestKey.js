import { useState } from "react";

// Preserve the same key across retries of an unchanged submission.
export function createRequestKeys() {
  let last = null;
  const keyFor = (...fields) => {
    const fingerprint = JSON.stringify(fields);
    if (last?.fingerprint !== fingerprint) {
      last = { fingerprint, key: crypto.randomUUID() };
    }
    return last.key;
  };
  // A confirmed payment ends the retry window, even if the next amount is identical.
  return [keyFor, () => { last = null; }];
}

export default function useRequestKey() {
  const [keys] = useState(createRequestKeys);
  return keys;
}
