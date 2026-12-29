(function () {
  function injectShowcaseCss() {
    if (!document.head || document.getElementById("varaShowcaseCleanCss")) return;
    const st = document.createElement("style");
    st.id = "varaShowcaseCleanCss";
    st.textContent = "#vUserShowcaseBox { display: none !important; }";
    document.head.appendChild(st);
  }

  function isOwnerProfileOpen() {
    const h3 = document.querySelector("#varaRetroCard .vr-right h3");
    if (!h3) return false;
    const nick = (h3.textContent || "").trim();
    return /^(vrazhesk1y|vrazheskiy)$/i.test(nick);
  }

  function findNewShowcaseBox() {
    const tabs = document.querySelector(".v-sc-tabs");
    if (!tabs || !tabs.parentElement) return null;
    return tabs.parentElement;
  }

  function detectActiveTab(tabsEl) {
    const active = tabsEl.querySelector("button.active");
    const txt = active ? (active.textContent || "").trim() : "";
    if (/^Видео/i.test(txt)) return "video";
    return "photo";
  }

  function syncShowcase() {
    injectShowcaseCss();

    const newBox = findNewShowcaseBox();
    if (isOwnerProfileOpen()) {
      if (newBox) newBox.style.setProperty("display", "none", "important");
      return;
    }

    if (newBox) {
      newBox.style.removeProperty("display");
    }

    const oldBox = document.getElementById("vUserShowcaseBox");
    if (!oldBox || !newBox) return;

    const items = [];
    oldBox.querySelectorAll("a[href], img[src], video[src]").forEach(function (el) {
      const url = el.getAttribute("href") || el.getAttribute("src") || "";
      if (!url || items.some(function (m) { return m.url === url; })) return;
      const isVideo = el.tagName === "VIDEO" || /\.(mp4|webm|mov)(\?|$)/i.test(url);
      items.push({ url: url, isVideo: isVideo });
    });

    const photos = items.filter(function (m) { return !m.isVideo; });
    const videos = items.filter(function (m) { return m.isVideo; });

    const tabsEl = newBox.querySelector(".v-sc-tabs");
    if (tabsEl) {
      tabsEl.querySelectorAll("button").forEach(function (btn) {
        const t = (btn.textContent || "").trim();
        if (/^Фото\s*\(\d+\)$/.test(t)) btn.textContent = "Фото (" + photos.length + ")";
        if (/^Видео\s*\(\d+\)$/.test(t)) btn.textContent = "Видео (" + videos.length + ")";
      });
    }

    const kind = tabsEl ? detectActiveTab(tabsEl) : "photo";
    const visible = kind === "video" ? videos : photos;

    Array.from(newBox.children).forEach(function (child) {
      if ((child.textContent || "").trim() === "Пусто" && child.children.length === 0) {
        child.style.display = visible.length > 0 ? "none" : "";
      }
    });

    let grid = newBox.querySelector(".v-sc-grid");
    if (!grid) {
      grid = document.createElement("div");
      grid.className = "v-sc-grid";
      newBox.appendChild(grid);
    }

    const sig = kind + ":" + visible.map(function (m) { return m.url; }).join("|");
    if (grid.dataset.varaSig === sig) {
      grid.style.display = visible.length > 0 ? "grid" : "none";
      return;
    }

    grid.dataset.varaSig = sig;
    grid.style.display = visible.length > 0 ? "grid" : "none";
    grid.innerHTML = "";

    visible.forEach(function (item) {
      const a = document.createElement("a");
      a.href = item.url;
      a.target = "_blank";
      a.rel = "noopener";
      if (item.isVideo) {
        const v = document.createElement("video");
        v.src = item.url;
        v.controls = true;
        v.playsInline = true;
        a.appendChild(v);
      } else {
        const img = document.createElement("img");
        img.src = item.url;
        a.appendChild(img);
      }
      grid.appendChild(a);
    });
  }

  injectShowcaseCss();
  setInterval(syncShowcase, 400);
})();
