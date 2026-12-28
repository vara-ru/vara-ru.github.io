(() => {
  const STYLE_ID = "varaRoleTabsCss";

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = [
      'html[data-vtab="profile"] [data-vrole="friends"],',
      'html[data-vtab="profile"] [data-vrole="clans"],',
      'html[data-vtab="profile"] [data-vrole="feed"] { display: none !important; }',
      'html[data-vtab="friends"] [data-vrole="profile"],',
      'html[data-vtab="friends"] [data-vrole="clans"],',
      'html[data-vtab="friends"] [data-vrole="feed"] { display: none !important; }',
      'html[data-vtab="friends"] [data-vrole="friends"] { display: block !important; }',
      'html[data-vtab="clans"] [data-vrole="profile"],',
      'html[data-vtab="clans"] [data-vrole="friends"],',
      'html[data-vtab="clans"] [data-vrole="feed"] { display: none !important; }',
      'html[data-vtab="clans"] [data-vrole="clans"] { display: block !important; }',
      'html[data-vtab="feed"] [data-vrole="profile"],',
      'html[data-vtab="feed"] [data-vrole="friends"],',
      'html[data-vtab="feed"] [data-vrole="clans"] { display: none !important; }',
      'html[data-vtab="feed"] [data-vrole="feed"] { display: block !important; }',
      '#varaDrawerBackdrop:not(.open) { display: none !important; pointer-events: none !important; opacity: 0 !important; }'
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  function tagAll() {
    const fb = document.getElementById("fb");
    if (fb) fb.setAttribute("data-vrole", "friends");

    const cb = document.getElementById("cb");
    if (cb) cb.setAttribute("data-vrole", "clans");

    const feed = document.getElementById("varaFeedBox");
    if (feed) feed.setAttribute("data-vrole", "feed");

    const pb = document.getElementById("pb");
    if (pb) pb.setAttribute("data-vrole", "profile");

    const editTog = document.getElementById("varaEditToggle");
    if (editTog) editTog.setAttribute("data-vrole", "profile");

    document.querySelectorAll(".sec, .card > div").forEach((el) => {
      if (el.hasAttribute("data-vrole")) return;
      if (el.querySelector && el.querySelector("#fb, #cb, #varaFeedBox, #varaDrawer, #varaMenuBtn")) return;
      const t = (el.textContent || "");
      if (t.includes("Поиск по @логину") && t.includes("Входящие заявки") && t.length < 3000) {
        el.setAttribute("data-vrole", "friends");
      } else if ((t.includes(":: О себе ::") || t.includes(":: Лог обновлений ::")) && t.length < 8000) {
        el.setAttribute("data-vrole", "profile");
      }
    });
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

  function switchTo(tab) {
    injectStyle();
    tagAll();
    closeDrawer();
    document.documentElement.setAttribute("data-vtab", tab);
    const feed = document.getElementById("varaFeedBox");
    if (feed && feed.classList) feed.classList.toggle("open", tab === "feed");
    window.__VARA_NAV_STATE = {
      active: tab,
      items: ["profile", "feed", "friends", "clans"].map((k) => {
        const el = document.querySelector('[data-vrole="' + k + '"]');
        return {
          label: k,
          hasSection: !!el,
          visible: !!(el && getComputedStyle(el).display !== "none")
        };
      })
    };
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  window.__VARA_NAV_RESET = () => switchTo("profile");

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
    const btn = t.closest && t.closest("#vdMyProf, #vdFeed, #vdFriends, #vdClans, #vdEdit");
    if (!btn) return;
    const map = {
      vdMyProf: "profile",
      vdEdit: "profile",
      vdFriends: "friends",
      vdClans: "clans",
      vdFeed: "feed"
    };
    const next = map[btn.id];
    if (next) setTimeout(() => switchTo(next), 50);
  });

  injectStyle();
  document.documentElement.setAttribute("data-vtab", "profile");
  new MutationObserver(tagAll).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => switchTo("profile"));
  } else {
    tagAll();
  }
})();
