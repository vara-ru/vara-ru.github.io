(function () {
  if (window.__varaRealtimeChannel && typeof window.__varaRealtimeChannel.unsubscribe === "function") {
    try {
      window.__varaRealtimeChannel.unsubscribe();
    } catch (err) {
      // старый канал уже закрыт
    }
  }

  function findSupabaseClient() {
    if (window.sb && typeof window.sb.channel === "function") return window.sb;
    const keys = Object.keys(window);
    for (let i = 0; i < keys.length; i += 1) {
      try {
        const v = window[keys[i]];
        if (v && typeof v.channel === "function" && v.auth && typeof v.auth.getUser === "function") {
          return v;
        }
      } catch (err) {
        // пропускаем защищённые свойства window
      }
    }
    return null;
  }

  function normalizeMedia(val) {
    if (!val) return [];
    let arr = [];
    if (Array.isArray(val)) {
      arr = val;
    } else if (typeof val === "string") {
      const s = val.trim();
      if (!s) return [];
      if (s.startsWith("[")) {
        try {
          const parsed = JSON.parse(s);
          if (Array.isArray(parsed)) arr = parsed;
        } catch (err) {
          arr = [s];
        }
      } else if (s.startsWith("data:")) {
        arr = [s];
      } else {
        arr = s.split(/[\n,;]+/);
      }
    }
    const out = [];
    arr.forEach(function (entry) {
      const raw = typeof entry === "string" ? entry : (entry && (entry.url || entry.src));
      const url = String(raw || "").trim();
      if (/^(https?:\/\/|data:image\/|data:video\/|blob:|\/|\.\/)/i.test(url) && out.indexOf(url) === -1) {
        out.push(url);
      }
    });
    return out;
  }

  function handleDatabaseEvent(payload) {
    const table = (payload && payload.table) || "";
    const row = (payload && (payload.new || payload.old)) || null;

    if (table === "profiles" && row && row.username) {
      const key = String(row.username).trim().toLowerCase();

      if (window.__VARA_CORE__ && window.__VARA_CORE__.cache) {
        window.__VARA_CORE__.cache[key] = row.last_seen || "";
        if (typeof window.__VARA_CORE__.sync === "function") {
          window.__VARA_CORE__.sync();
        }
      }

      if (window.__varaOpenedShowcase) {
        window.__varaOpenedShowcase[key] = {
          photos: normalizeMedia(row.showcase_photos),
          videos: normalizeMedia(row.showcase_videos)
        };
      }

      const sc = document.getElementById("vCardShowcase");
      if (sc && typeof window.renderShowcase === "function" && window.__varaOpenedShowcase && window.__varaOpenedShowcase[key]) {
        window.renderShowcase(
          sc.parentNode,
          window.__varaOpenedShowcase[key].photos,
          window.__varaOpenedShowcase[key].videos
        );
      }
      return;
    }

    if (table === "messages" && typeof window.__varaRefreshChatThread === "function") {
      window.__varaRefreshChatThread();
      return;
    }

    if (/friend|request/i.test(table)) {
      const rf = document.getElementById("rf");
      if (rf && document.body && document.body.dataset.varaTab === "friends") {
        rf.click();
      }
    }

    if (typeof window.renderAll === "function") {
      try {
        window.renderAll();
      } catch (err) {
        // не прерываем обработку остальных событий
      }
    }
  }

  function connectRealtime() {
    const cl = findSupabaseClient();
    if (!cl) {
      setTimeout(connectRealtime, 300);
      return;
    }

    window.__varaRealtimeChannel = cl
      .channel("vara-instant-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public" },
        handleDatabaseEvent
      )
      .subscribe();
  }

  connectRealtime();
})();
