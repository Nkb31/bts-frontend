import api from "./api";

// Native EventSource cannot attach our bearer header. Read the stream with fetch.
export function listen(token, update, url = "/api/transactions/events") {
  const controller = new AbortController();
  const { signal } = controller;
  let reconnect;
  let first = true;
  async function open() {
    try {
      const response = await fetch(api.getUri({ url }), {
        headers: { Authorization: "Bearer " + token, Accept: "text/event-stream" },
        cache: "no-store", signal,
      });
      if ([401, 403].includes(response.status)) return update(false);
      if (!response.ok || !response.headers.get("content-type")?.includes("text/event-stream")) {
        throw new Error("Stream unavailable");
      }
      if (!first) update(false);
      first = false;
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let pending = "";
      while (!signal.aborted) {
        const { value, done } = await reader.read();
        if (done) break;
        const messages = (pending + value).split("\n\n");
        pending = messages.pop();
        if (messages.includes("data: refresh")) update(true);
      }
    } catch {
      if (!signal.aborted) {
        reconnect = setTimeout(() => { update(false); open(); }, 30000);
      }
      return;
    }
    if (!signal.aborted) reconnect = setTimeout(open, 2000);
  }
  open();
  return () => { clearTimeout(reconnect); controller.abort(); };
}
