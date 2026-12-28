(() => {
  const TABS = [
    { btnId: "vdMyProf", secId: "pb", label: "Мой профиль" },
    { btnId: "vdFeed", secId: "varaFeedBox", label: "Лента новостей" },
    { btnId: "vdFriends", secId: "fb", label: "Люди и друзья" },
    { btnId: "vdClans", secId: "cb", label: "Кланы" }
  ];

  const TAB_IDS = new Set(["pb", "varaFeedBox", "fb", "cb"]);
  const DARK_POSTER =
    "data:image/svg+xml," +
    encodeURIComponent(
      '<svg xmlns="http://w3.org" viewBox="0 0 320 180">' +
      '<rect width="320" height="180" fill="#0d0508"/>' +
      '<rect x="1" y="1" width="318" height="178" fill="none" stroke="#3a1620" stroke-width="2"/>' +
      '<polygon points="146,68 146,112 184,90" fill="#b8324a"/>' +
      '</svg>'
    );

  function isProtected(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.tagName === "SCRIPT" || el.tagName === "STYLE") return true;
    const id = el.id || "";
    if (
      id === "top-banner" ||
      id === "varaDrawer" ||
      id === "varaDrawerBackdrop" ||
      id === "varaChatModal" ||
      id === "varaDiagBtn" ||
      id === "varaDiagBox"
    ) return true;
    if (
      el.querySelector &&
      el.querySelector("#top-banner, #varaDrawer, #varaChatModal, #varaDiagBtn, [aria-controls='varaDrawer']")
    ) return true;
    const txt = (el.textContent || "").trim();
    if (txt.length < 40 && txt.indexOf("Меню") !== -1) return true;
    return false;
  }



  function findFriendsContainer() {
    const byId = document.getElementById("fb");
    if (byId && (byId.textContent || "").includes("Поиск по @логину")) return byId;
    const hit = Array.from(document.querySelectorAll("div, section"))
      .filter((el) => {
        const t = el.textContent || "";
        return t.includes("Поиск по @логину") && t.includes("Входящие заявки") && !t.includes(":: О себе ::");
      })
      .sort((a, b) => (b.textContent || "").length - (a.textContent || "").length)[0];
    return hit || byId;
  }

  function syncFriendsTab() {
    const box = findFriendsContainer();
    if (!box) return;
    if (box.id !== "fb") box.id = "fb";
    const active = (window.__VARA_NAV_STATE && window.__VARA_NAV_STATE.active) || "vdMyProf";
    const show = active === "vdFriends";
    box.hidden = !show;
    box.style.setProperty("display", show ? "block" : "none", "important");
  }

  function enforceActiveTab() {
    syncFriendsTab();
    const active = (window.__VARA_NAV_STATE && window.__VARA_NAV_STATE.active) || "vdMyProf";
    if (active === "vdMyProf" || active === "vdEdit") {
      ["varaFeedBox", "fb", "cb"].forEach((id) => {
        const el = document.getElementById(id);
        if (el && (el.style.display !== "none" || !el.hidden)) {
          el.hidden = true;
          el.style.display = "none";
        }
      });
    }
    const showcases = Array.from(document.querySelectorAll("div, section"))
      .filter((el) => {
        const h = el.firstElementChild;
        return h && (h.textContent || "").trim() === ":: Витрина ::";
      });
    if (showcases.length > 1) {
      showcases.forEach((box) => {
        const hasTabs = /Фото\s*\(\d+\)/.test(box.textContent || "");
        if (!hasTabs) {
          box.hidden = true;
          box.style.display = "none";
        }
      });
    }
  }

  function fixVideos() {
    document.querySelectorAll("video").forEach((v) => {
      if (!v.getAttribute("poster")) {
        v.setAttribute("poster", DARK_POSTER);
      }
      v.style.background = "#0d0508";
      v.style.objectFit = "cover";
      v.style.maxHeight = "260px";
    });
  }

  let hiddenNodes = [];

  function restoreNodes() {
    hiddenNodes.forEach((el) => {
      el.hidden = false;
      el.style.display = "";
    });
    hiddenNodes = [];
  }

  function hideSiblingsAround(sec) {
    let cur = sec;
    while (cur && cur !== document.body) {
      const parent = cur.parentElement;
      if (!parent) break;
      Array.from(parent.children).forEach((sib) => {
        if (sib === cur || isProtected(sib)) return;
        hiddenNodes.push(sib);
        sib.hidden = true;
        sib.style.display = "none";
      });
      cur = parent;
    }
  }

  function openTab(btnId) {
    restoreNodes();

    if (btnId === "vdMyProf" || btnId === "vdEdit") {
      ["varaFeedBox", "fb", "cb"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
          el.hidden = true;
          el.style.display = "none";
        }
      });
      const pb = document.getElementById("pb");
      if (pb) {
        pb.hidden = false;
        pb.style.display = "block";
      }
      if (btnId === "vdEdit") {
        const tog = document.getElementById("varaEditToggle");
        if (tog) {
          tog.click();
          tog.scrollIntoView({ behavior: "instant", block: "center" });
        }
      }
    } else {
      const tab = TABS.find((t) => t.btnId === btnId);
      const sec = tab && document.getElementById(tab.secId);
      if (sec) {
        TAB_IDS.forEach((id) => {
          if (id === tab.secId) return;
          const other = document.getElementById(id);
          if (other) {
            other.hidden = true;
            other.style.display = "none";
          }
        });
        sec.hidden = false;
        sec.style.display = "block";
        hideSiblingsAround(sec);
      }
    }

    const drawer = document.getElementById("varaDrawer");
    const backdrop = document.getElementById("varaDrawerBackdrop");
    if (drawer) drawer.classList.remove("open");
    if (backdrop) backdrop.classList.remove("open");

    fixVideos();
    window.__VARA_NAV_STATE = {
      active: btnId,
      items: TABS.map((t) => {
        const el = document.getElementById(t.secId);
        return {
          label: t.label,
          hasSection: !!el,
          visible: !!(el && getComputedStyle(el).display !== "none" && !el.hidden)
        };
      })
    };
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  window.__VARA_NAV_RESET = () => openTab("vdMyProf");

  window.addEventListener("click", (e) => {
    const btn = e.target && e.target.closest && e.target.closest("#vdMyProf, #vdFeed, #vdFriends, #vdClans, #vdEdit");
    if (!btn) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    openTab(btn.id);
  }, true);

  function boot() {
    if (!document.body) return;
    fixVideos();
    if (!window.__VARA_NAV_BOOTED) {
      window.__VARA_NAV_BOOTED = true;
      openTab("vdMyProf");
    }
  }

  new MutationObserver(() => { fixVideos(); enforceActiveTab(); }).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
