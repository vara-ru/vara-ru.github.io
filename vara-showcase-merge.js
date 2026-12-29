(function () {
  function isOwnerProfileOpen() {
    const headings = Array.from(document.querySelectorAll("h1, h2, h3, strong, div"));
    for (let i = 0; i < headings.length; i += 1) {
      const el = headings[i];
      if (el.children.length > 0) continue;
      if (el.closest && el.closest("#varaDrawer")) continue;
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const txt = (el.textContent || "").trim();
      if (txt === "Vrazhesk1y") return true;
    }
    return false;
  }

  function findLowerShowcaseCard(oldBox) {
    const nodes = Array.from(document.querySelectorAll("div, section"));
    const candidates = nodes.filter(function (el) {
      if (el === oldBox || (oldBox && el.contains(oldBox))) return false;
      const t = el.textContent || "";
      if (!t.includes(":: Витрина ::")) return false;
      if (!t.includes("Фото (") || !t.includes("Видео (")) return false;
      if (t.includes("Дата рожд") || t.includes("Деятельность") || t.includes("Контакты")) {
        return false;
      }
      return true;
    });
    if (candidates.length === 0) return null;
    candidates.sort(function (a, b) {
      return a.textContent.length - b.textContent.length;
    });
    return candidates[0];
  }

  function detectActiveKind(box) {
    const btns = Array.from(box.querySelectorAll("button, a, span"));
    for (let i = 0; i < btns.length; i += 1) {
      const el = btns[i];
      const txt = (el.textContent || "").trim();
      const active =
        el.classList.contains("active") ||
        el.getAttribute("aria-selected") === "true" ||
        el.getAttribute("aria-pressed") === "true";
      if (!active) continue;
      if (/^Видео\s*\(/i.test(txt)) return "video";
      if (/^Фото\s*\(/i.test(txt)) return "photo";
    }
    return "photo";
  }

  function syncShowcase() {
    const oldBox = document.getElementById("vUserShowcaseBox");
    const lowerCard = findLowerShowcaseCard(oldBox);

    if (isOwnerProfileOpen()) {
      if (lowerCard) lowerCard.style.setProperty("display", "none", "important");
      return;
    }

    if (lowerCard) {
      lowerCard.style.removeProperty("display");
    }

    if (!oldBox) return;

    const mediaItems = [];
    oldBox.querySelectorAll("a[href], img[src], video[src]").forEach(function (el) {
      const href = el.getAttribute("href") || el.getAttribute("src") || "";
      if (!href || mediaItems.some(function (m) { return m.url === href; })) return;
      const isVideo = el.tagName === "VIDEO" || /\.(mp4|webm|mov)(\?|$)/i.test(href);
      mediaItems.push({ url: href, isVideo: isVideo });
    });

    oldBox.style.setProperty("display", "none", "important");
    if (!lowerCard) return;

    const photos = mediaItems.filter(function (m) { return !m.isVideo; });
    const videos = mediaItems.filter(function (m) { return m.isVideo; });

    lowerCard.querySelectorAll("button, span, a").forEach(function (btn) {
      const t = (btn.textContent || "").trim();
      if (/^Фото\s*\(\d+\)$/.test(t)) btn.textContent = "Фото (" + photos.length + ")";
      if (/^Видео\s*\(\d+\)$/.test(t)) btn.textContent = "Видео (" + videos.length + ")";
    });

    const kind = detectActiveKind(lowerCard);
    const visibleItems = kind === "video" ? videos : photos;

    lowerCard.querySelectorAll("div, p, span").forEach(function (node) {
      if ((node.textContent || "").trim() === "Пусто" && node.children.length === 0) {
        node.style.display = visibleItems.length > 0 ? "none" : "";
      }
    });

    let grid = lowerCard.querySelector(".vara-merged-grid");
    const sig = kind + ":" + visibleItems.map(function (m) { return m.url; }).join("|");

    if (grid && grid.dataset.sig === sig) {
      grid.style.display = visibleItems.length > 0 ? "grid" : "none";
      return;
    }

    if (!grid) {
      grid = document.createElement("div");
      grid.className = "vara-merged-grid";
      grid.style.cssText =
        "display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;margin-top:8px;";
      lowerCard.appendChild(grid);
    }

    grid.dataset.sig = sig;
    grid.style.display = visibleItems.length > 0 ? "grid" : "none";
    grid.innerHTML = "";

    visibleItems.forEach(function (item) {
      const link = document.createElement("a");
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener";
      link.style.display = "block";

      if (item.isVideo) {
        const v = document.createElement("video");
        v.src = item.url;
        v.controls = true;
        v.playsInline = true;
        v.style.cssText =
          "width:100%;height:110px;object-fit:cover;border:1px solid #4a1a1f;background:#000;";
        link.appendChild(v);
      } else {
        const img = document.createElement("img");
        img.src = item.url;
        img.style.cssText =
          "width:100%;height:110px;object-fit:cover;border:1px solid #4a1a1f;display:block;";
        link.appendChild(img);
      }
      grid.appendChild(link);
    });
  }

  syncShowcase();
  setInterval(syncShowcase, 450);
})();
