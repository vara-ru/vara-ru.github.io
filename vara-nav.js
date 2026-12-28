(() => {
  const CSS_ID = "varaTabsHardCss";

  function injectCss() {
    if (document.getElementById(CSS_ID)) return;
    const st = document.createElement("style");
    st.id = CSS_ID;
    st.textContent = [
      'html[data-vtab="profile"] [data-vsec="friends"],',
      'html[data-vtab="profile"] [data-vsec="clans"],',
      'html[data-vtab="profile"] [data-vsec="feed"] { display: none !important; }',
      'html[data-vtab="friends"] [data-vsec="profile"],',
      'html[data-vtab="friends"] [data-vsec="clans"],',
      'html[data-vtab="friends"] [data-vsec="feed"] { display: none !important; }',
      'html[data-vtab="friends"] [data-vsec="friends"] { display: block !important; }',
      'html[data-vtab="clans"] [data-vsec="profile"],',
      'html[data-vtab="clans"] [data-vsec="friends"],',
      'html[data-vtab="clans"] [data-vsec="feed"] { display: none !important; }',
      'html[data-vtab="clans"] [data-vsec="clans"] { display: block !important; }',
      'html[data-vtab="feed"] [data-vsec="profile"],',
      'html[data-vtab="feed"] [data-vsec="friends"],',
      'html[data-vtab="feed"] [data-vsec="clans"] { display: none !important; }',
      'html[data-vtab="feed"] [data-vsec="feed"] { display: block !important; }'
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  function topBlockOf(node) {
    let cur = node;
    while (cur && cur.parentElement && cur.parentElement !== document.body) {
      const pTxt = cur.parentElement.textContent || "";
      if (pTxt.includes(":: О себе ::") && pTxt.includes("Поиск по @логину")) {
        return cur;
      }
      cur = cur.parentElement;
    }
    return null;
  }

  function tagSections() {
    if (!document.body) return;
    const all = Array.from(document.querySelectorAll("div, section, form"));
    const findSmallest = (needle) =>
      all
        .filter((el) => {
          const t = el.textContent || "";
          return t.includes(needle) && t.length < 4000;
        })
        .sort((a, b) => (a.textContent || "").length - (b.textContent || "").length)[0] || null;

    const friendsLeaf = findSmallest("Поиск по @логину");
    const friendsRoot = friendsLeaf && topBlockOf(friendsLeaf);
    if (friendsRoot) friendsRoot.setAttribute("data-vsec", "friends");

    const profLeaf = findSmallest(":: О себе ::");
    const profRoot = profLeaf && topBlockOf(profLeaf);
    if (profRoot && profRoot !== friendsRoot) profRoot.setAttribute("data-vsec", "profile");

    const editBtn = document.getElementById("varaEditToggle");
    const editRoot = editBtn && topBlockOf(editBtn);
    if (editRoot && editRoot !== friendsRoot) editRoot.setAttribute("data-vsec", "profile");

    const cb = document.getElementById("cb");
    const clansRoot = (cb && topBlockOf(cb)) || cb;
    if (clansRoot && clansRoot !== profRoot && clansRoot !== friendsRoot) {
      clansRoot.setAttribute("data-vsec", "clans");
    }

    const feed = document.getElementById("varaFeedBox");
    const feedRoot = (feed && topBlockOf(feed)) || feed;
    if (feedRoot && feedRoot !== profRoot && feedRoot !== friendsRoot) {
      feedRoot.setAttribute("data-vsec", "feed");
    }
  }

  function setTab(tab) {
    injectCss();
    tagSections();
    document.documentElement.setAttribute("data-vtab", tab);

    const drawer = document.getElementById("varaDrawer");
    const backdrop = document.getElementById("varaDrawerBackdrop");
    if (drawer) drawer.classList.remove("open");
    if (backdrop) backdrop.classList.remove("open");

    window.__VARA_NAV_STATE = {
      active: tab,
      items: ["profile", "feed", "friends", "clans"].map((k) => {
        const el = document.querySelector('[data-vsec="' + k + '"]');
        return {
          label: k,
          hasSection: !!el,
          visible: !!(el && getComputedStyle(el).display !== "none")
        };
      })
    };
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  window.__VARA_NAV_RESET = () => setTab("profile");

  window.addEventListener("click", (e) => {
    const btn = e.target && e.target.closest && e.target.closest("#vdMyProf, #vdFeed, #vdFriends, #vdClans, #vdEdit");
    if (!btn) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (btn.id === "vdFriends") setTab("friends");
    else if (btn.id === "vdClans") setTab("clans");
    else if (btn.id === "vdFeed") setTab("feed");
    else if (btn.id === "vdEdit") {
      setTab("profile");
      const tog = document.getElementById("varaEditToggle");
      if (tog) {
        tog.click();
        tog.scrollIntoView({ behavior: "instant", block: "center" });
      }
    } else {
      setTab("profile");
    }
  }, true);

  injectCss();
  document.documentElement.setAttribute("data-vtab", "profile");
  new MutationObserver(tagSections).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTab("profile"));
  } else {
    tagSections();
  }
})();
