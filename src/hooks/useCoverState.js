import { useEffect, useState } from "react";

/** Read the cover state of one Media Library PDF. */
export default function useCoverState(pdfId) {
  const store = typeof window !== "undefined" ? window.pdfpCover : null;
  const id = Number(pdfId) || 0;
  const [state, setState] = useState(() => (store && id ? store.peek(id) : null));

  useEffect(() => {
    if (!store || !id) {
      setState(null);
      return undefined;
    }

    let alive = true;
    const onChange = (event) => {
      if (alive && event.detail?.id === id) setState(event.detail.state);
    };
    window.addEventListener("pdfp:cover", onChange);
    store.get(id).then((s) => alive && setState(s)).catch(() => {});

    return () => {
      alive = false;
      window.removeEventListener("pdfp:cover", onChange);
    };
  }, [store, id]);

  return state;
}
