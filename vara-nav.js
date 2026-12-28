(() => {
  const MAP = {
    vdFriends: { id: "fb", title: "Люди и друзья" },
    vdClans: { id: "cb", title: "Кланы" },
    vdFeed: { id: "varaFeedBox", title: "Лента новостей" }
  };

  let activeEl = null;
  let placeholder = null;

  function ensureStage() {
    let stage = document.getElementById("varaTabStage");
    if (stage) return stage;

    stage = document.createElement("div");
    stage.id = "varaTabStage";
    stage.style.cssText = [
      "position:fixed",
      "inset:0",
      "z-index:9000",
      "background:#0c0608",
      "color:#efe5e8",
      "overflow-y:auto",
      "padding:12px",
      "display:none"
    ].join(";");

    const inner = document.createElement("div");
    inner.id = "varaTabStageInner";
    inner.style.cssText = "max-width:920px;margin:0 auto;";

    const bar = document.createElement("div");
    bar.style.cssText = [
      "display:flex",
      "justify-content:space-between",
      "align-items:center",
      "gap:8px",
      "padding:8px 10px",
      "margin-bottom:12px",
      "background:#14090c",
      "border:1px solid #3a1620"
    ].join(";");

    const back = document.createElement("button");
    back.type = "button";
    back.textContent = "← Мой профиль";
    back.style.cssText = [
      "background:#210d13",
      "color:#efe5e8",
      "border:1px solid #6b2434",
      "padding:5px 10px",
      "cursor:pointer",
      "font:inherit"
    ].join(";");
    back.onclick = restore;

    const heading = document.createElement("strong");
    heading.id = "varaTabStageTitle";
    heading.style.cssText = "color:#ffccd5;font-size:14px;";

    bar.append(back, heading);

    const slot = document.createElement("div");
    slot.id = "varaTabStageSlot";

    inner.append(bar, slot);
    stage.appendChild(inner);
    document.body.appendChild(stage);
    return stage;
  }

  function closeDrawer() {
    const drawer = document.getElementById("varaDrawer");
    const backdrop = document.getElementById("varaDrawerBackdrop");
    if (drawer) {
      drawer.classList.remove("open");
      drawer.style.transform = "";
    }
    if (backdrop) {
      backdrop.classList.remove("open");
      backdrop.style.display = "none";
      backdrop.style.pointerEvents = "none";
      backdrop.style.opacity = "0";
    }
    if (document.body) {
      document.body.classList.remove("drawer-open", "menu-open", "no-scroll");
      document.body.style.overflow = "";
    }
    document.documentElement.style.overflow = "";
  }

  function restore() {
    if (activeEl && placeholder && placeholder.parentNode) {
      placeholder.parentNode.insertBefore(activeEl, placeholder);
      placeholder.parentNode.removeChild(placeholder);
    }
    activeEl = null;
    placeholder = null;
    const stage = document.getElementById("varaTabStage");
    if (stage) stage.style.display = "none";
    closeDrawer();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function openSection(btnId) {
    const meta = MAP[btnId];
    if (!meta) return;
    const el = document.getElementById(meta.id);
    if (!el) return;

    restore();
    closeDrawer();

    const stage = ensureStage();
    const slot = document.getElementById("varaTabStageSlot");
    const title = document.getElementById("varaTabStageTitle");

    placeholder = document.createComment("vara-tab-home");
    el.parentNode.insertBefore(placeholder, el);
    el.hidden = false;
    el.style.display = "block";
    if (el.classList) el.classList.add("open");
    slot.appendChild(el);
    activeEl = el;

    title.textContent = meta.title;
    stage.style.display = "block";
    stage.scrollTop = 0;
  }

  window.__VARA_NAV_RESET = restore;

  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!t) return;
    if (t.id === "varaDrawerBackdrop") {
      closeDrawer();
      return;
    }
    if (t.closest && t.closest("#varaMenuBtn, [aria-controls='varaDrawer']")) {
      const bd = document.getElementById("varaDrawerBackdrop");
      if (bd) {
        bd.style.display = "";
        bd.style.pointerEvents = "";
        bd.style.opacity = "";
      }
      return;
    }
    const btn = t.closest && t.closest("#vdMyProf, #vdEdit, #vdFriends, #vdClans, #vdFeed");
    if (!btn) return;
    if (btn.id === "vdMyProf" || btn.id === "vdEdit") {
      setTimeout(restore, 30);
    } else {
      setTimeout(() => openSection(btn.id), 40);
    }
  });
})();
