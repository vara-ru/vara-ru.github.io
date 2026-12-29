(function () {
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

  function isOwnerShowcaseVisible() {
    const txt = (document.body && document.body.innerText) || "";
    return txt.includes("Vrazhesk1y") && txt.includes("[01]") && txt.includes("[02]") && txt.includes("[03]");
  }
  function mergeDuplicateShowcase() {
    const allDivs = Array.from(document.querySelectorAll("div, section"));
    const lowerShowcase = allDivs.find(function (el) {
      const t = el.textContent || "";
      return t.includes(":: Витрина ::") && t.includes("Фото (") && t.includes("Видео (") && el.querySelectorAll("div, section").length < 25;
    });
    if (isOwnerShowcaseVisible()) {
      if (lowerShowcase) lowerShowcase.style.setProperty("display", "none", "important");
      return;
    }
    if (lowerShowcase) lowerShowcase.style.removeProperty("display");
    const oldBox = document.getElementById("vUserShowcaseBox");
    if (!oldBox) return;

    const oldLinks = Array.from(oldBox.querySelectorAll("a[href], img[src], video[src]"));
    const mediaItems = [];

    oldLinks.forEach(function (el) {
      const href = el.getAttribute("href") || el.getAttribute("src") || "";
      if (!href || mediaItems.some(function (m) { return m.url === href; })) return;
      const isVideo =
        el.tagName === "VIDEO" || /\.(mp4|webm|mov)(\?|$)/i.test(href);
      mediaItems.push({ url: href, isVideo: isVideo });
    });

    oldBox.style.setProperty("display", "none", "important");
    if (mediaItems.length === 0) return;

    const allBlocks = Array.from(document.querySelectorAll("div, section"));
    const newBox = allBlocks.find(function (el) {
      if (el === oldBox || el.contains(oldBox)) return false;
      const txt = el.textContent || "";
      return (
        txt.includes(":: Витрина ::") &&
        txt.includes("Фото (") &&
        txt.includes("Видео (")
      );
    });

    if (!newBox) return;

    const photos = mediaItems.filter(function (m) { return !m.isVideo; });
    const videos = mediaItems.filter(function (m) { return m.isVideo; });

    newBox.querySelectorAll("button, span, a").forEach(function (btn) {
      const t = (btn.textContent || "").trim();
      if (/^Фото\s*\(\d+\)$/.test(t)) {
        btn.textContent = "Фото (" + photos.length + ")";
      }
      if (/^Видео\s*\(\d+\)$/.test(t)) {
        btn.textContent = "Видео (" + videos.length + ")";
      }
    });

    const kind = detectActiveKind(newBox);
    const visibleItems = kind === "video" ? videos : photos;

    Array.from(newBox.querySelectorAll("div, p, span")).forEach(function (node) {
      if ((node.textContent || "").trim() === "Пусто" && node.children.length === 0) {
        node.style.display = visibleItems.length > 0 ? "none" : "";
      }
    });

    let grid = newBox.querySelector(".vara-merged-grid");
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
      newBox.appendChild(grid);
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

  mergeDuplicateShowcase();
  setInterval(mergeDuplicateShowcase, 400);
})();
