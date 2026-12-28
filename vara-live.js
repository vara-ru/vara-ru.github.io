(() => {
  let baseSig = null;

  async function signature() {
    const r = await fetch("./index.html?ts=" + Date.now(), { cache: "no-store" });
    if (!r.ok) return null;
    const text = await r.text();
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
    }
    return text.length + ":" + hash;
  }

  function isTyping() {
    const el = document.activeElement;
    if (!el) return false;
    const t = el.tagName;
    return t === "INPUT" || t === "TEXTAREA" || t === "SELECT" || el.isContentEditable;
  }

  async function tick() {
    if (document.hidden || isTyping()) return;
    try {
      const sig = await signature();
      if (!sig) return;
      if (baseSig === null) {
        baseSig = sig;
        return;
      }
      if (sig !== baseSig) {
        location.reload();
      }
    } catch (_) {}
  }

  tick();
  setInterval(tick, 10000);
})();
