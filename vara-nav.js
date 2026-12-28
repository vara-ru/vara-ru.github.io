(() => {
  const CSS_ID = "varaExactTabsCss";

  function ensureCss() {
    if (document.getElementById(CSS_ID)) return;
    const st = document.createElement("style");
    st.id = CSS_ID;
    st.textContent = [
      'html[data-vpage="profile"] #fb,',
      'html[data-vpage="profile"] #cb { display: none !important; }',
      'html[data-vpage="profile"] #pb { display: block !important; }',
      'html[data-vpage="friends"] #pb,',
      'html[data-vpage="friends"] #cb { display: none !important; }',
      'html[data-vpage="friends"] #fb { display: block !important; }',
      'html[data-vpage="clans"] #pb,',
      'html[data-vpage="clans"] #fb { display: none !important; }',
      'html[data-vpage="clans"] #cb { display: block !important; }',
      'html[data-vpage="feed"] #pb,',
      'html[data-vpage="feed"] #fb,',
      'html[data-vpage="feed"] #cb { display: none !important; }'
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  function showPage(page) {
    ensureCss();
    document.documentElement.setAttribute("data-vpage", page);
    window.__VARA_NAV_STATE = {
      active: page,
      items: [
        { label: "Мой профиль", hasSection: !!document.getElementById("pb"), visible: page === "profile" },
        { label: "Люди и друзья", hasSection: !!document.getElementById("fb"), visible: page === "friends" },
        { label: "Кланы", hasSection: !!document.getElementById("cb"), visible: page === "clans" },
        { label: "Лента новостей", hasSection: true, visible: page === "feed" },
        { label: "Редактировать профиль", hasSection: !!document.getElementById("varaEditToggle"), visible: false }
      ]
    };
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  window.__VARA_NAV_RESET = () => showPage("profile");

  document.addEventListener("click", (e) => {
    const btn = e.target && e.target.closest && e.target.closest("#vdMyProf, #vdFeed, #vdFriends, #vdClans, #vdEdit");
    if (!btn) return;
    const map = {
      vdMyProf: "profile",
      vdEdit: "profile",
      vdFriends: "friends",
      vdClans: "clans",
      vdFeed: "feed"
    };
    const next = map[btn.id];
    if (next) setTimeout(() => showPage(next), 40);
  });

  showPage("profile");
})();
