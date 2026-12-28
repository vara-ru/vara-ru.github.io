(() => {
  const CSS_ID = "varaNavExactCss";
  const FEED_SEL = '#varaFeedBox';

  function ensureCss() {
    if (document.getElementById(CSS_ID)) return;
    const st = document.createElement("style");
    st.id = CSS_ID;
    const hideFeed = FEED_SEL ? (', ' + FEED_SEL) : '';
    const showFeed = FEED_SEL ? ('html[data-vpage="feed"] ' + FEED_SEL + ' { display: block !important; }') : '';
    st.textContent = [
      'html[data-vpage="profile"] #fb, html[data-vpage="profile"] #cb' + hideFeed + ' { display: none !important; }',
      'html[data-vpage="friends"] #pb, html[data-vpage="friends"] #cb, html[data-vpage="friends"] [data-vprof="1"]' + hideFeed + ' { display: none !important; }',
      'html[data-vpage="friends"] #fb { display: block !important; }',
      'html[data-vpage="clans"] #pb, html[data-vpage="clans"] #fb, html[data-vpage="clans"] [data-vprof="1"]' + hideFeed + ' { display: none !important; }',
      'html[data-vpage="clans"] #cb { display: block !important; }',
      'html[data-vpage="feed"] #pb, html[data-vpage="feed"] #fb, html[data-vpage="feed"] #cb, html[data-vpage="feed"] [data-vprof="1"] { display: none !important; }',
      showFeed,
      '#varaDrawerBackdrop:not(.open) { display: none !important; pointer-events: none !important; opacity: 0 !important; }'
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  function markProfileNodes() {
    const wrap = document.querySelector(".wrap") || document.body;
    if (!wrap) return;
    Array.from(wrap.children).forEach((el) => {
      if (el.tagName === "SCRIPT" || el.tagName === "STYLE") return;
      if (el.id === "fb" || el.id === "cb" || el.id === "top-banner" || el.id === "varaDrawer" || el.id === "varaDrawerBackdrop") return;
      if (FEED_SEL && el.matches && el.matches(FEED_SEL)) return;
      if (el.querySelector && el.querySelector("#fb, #cb")) return;
      const txt = (el.textContent || "").trim();
      if (txt.length < 40 && txt.indexOf("Меню") !== -1) return;
      if (el.querySelector && el.querySelector("[aria-controls='varaDrawer'], #varaMenuBtn")) return;
      el.setAttribute("data-vprof", "1");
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

  function showPage(page) {
    ensureCss();
    markProfileNodes();
    closeDrawer();
    document.documentElement.setAttribute("data-vpage", page);
    const feedEl = FEED_SEL ? document.querySelector(FEED_SEL) : null;
    if (feedEl && feedEl.classList) {
      feedEl.classList.toggle("open", page === "feed");
    }
    window.__VARA_NAV_STATE = {
      active: page,
      items: [
        { label: "Мой профиль", hasSection: !!document.getElementById("pb"), visible: page === "profile" },
        { label: "Люди и друзья", hasSection: !!document.getElementById("fb"), visible: page === "friends" },
        { label: "Кланы", hasSection: !!document.getElementById("cb"), visible: page === "clans" },
        { label: "Лента новостей", hasSection: !!feedEl, visible: page === "feed" },
        { label: "Редактировать профиль", hasSection: !!document.getElementById("varaEditToggle"), visible: false }
      ]
    };
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  window.__VARA_NAV_RESET = () => showPage("profile");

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
    const page = map[btn.id];
    if (page) setTimeout(() => showPage(page), 50);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => showPage("profile"));
  } else {
    showPage("profile");
  }
})();
