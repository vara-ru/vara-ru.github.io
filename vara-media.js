(() => {
  function cfg() {
    if (window.__VARA_SB_CFG && window.__VARA_SB_CFG.url) return window.__VARA_SB_CFG;
    const sc = document.getElementById("vauthFix");
    const m = sc && sc.textContent.match(/var CFG = (\{[^\n]+\});/);
    if (m) {
      try { return JSON.parse(m[1]); } catch (_) {}
    }
    return null;
  }

  function ses(c) {
    if (!c || !c.url) return null;
    const ref = c.ref || (c.url.match(/https:\/\/([a-z0-9-]+)\./i) || [])[1];
    if (!ref) return null;
    try {
      return JSON.parse(localStorage.getItem("sb-" + ref + "-auth-token") || "null");
    } catch (_) {
      return null;
    }
  }

  function hdr(c, s, extra) {
    const tok = (s && s.access_token) || (c.key.startsWith("eyJ") ? c.key : "");
    const h = Object.assign({ apikey: c.key }, extra || {});
    if (tok) h.Authorization = "Bearer " + tok;
    return h;
  }

  function findInputs() {
    const all = Array.from(document.querySelectorAll('input[type="file"]'))
      .filter((el) => !el.multiple);
    return {
      avatar: all[0] || null,
      banner: all[1] || null
    };
  }

  async function shrink(file, maxW, maxH) {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, maxW / (bmp.width || 1), maxH / (bmp.height || 1));
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(bmp.width * s));
    cv.height = Math.max(1, Math.round(bmp.height * s));
    cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
    if (bmp.close) bmp.close();
    const dataUrl = cv.toDataURL("image/jpeg", 0.84);
    const blob = await new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.84));
    return { dataUrl, blob };
  }

  function paint(kind, url) {
    if (kind === "banner") {
      const b = document.getElementById("top-banner");
      if (b) b.style.backgroundImage = 'url("' + url + '")';
      return;
    }
    document.querySelectorAll(".v-ava-box").forEach((box) => {
      let im = box.querySelector("img");
      if (!im) {
        box.textContent = "";
        im = document.createElement("img");
        im.alt = "avatar";
        box.appendChild(im);
      }
      im.src = url;
    });
    document.querySelectorAll(".avatar-img, img.v-ava").forEach((im) => {
      im.src = url;
    });
  }

  function showMsg(anchor, msg) {
    let el = document.getElementById("varaMediaStatus");
    if (!el && anchor && anchor.parentElement) {
      el = document.createElement("div");
      el.id = "varaMediaStatus";
      el.style.cssText = "font-size:12px;color:#ffd6dc;margin:6px 0;";
      anchor.insertAdjacentElement("afterend", el);
    }
    if (el) el.textContent = msg;
  }

  async function uploadKind(kind, inp) {
    const file = inp && inp.files && inp.files[0];
    if (!file) return false;
    const c = cfg();
    const s = ses(c);
    if (!c || !s || !s.user || !s.user.id) {
      showMsg(inp, "Нет сессии — перезайди в аккаунт");
      return false;
    }
    showMsg(inp, kind === "banner" ? "Загружаю баннер..." : "Загружаю аватарку...");
    const out = kind === "banner"
      ? await shrink(file, 1200, 420)
      : await shrink(file, 320, 320);
    paint(kind, out.dataUrl);

    const base = c.url.replace(/\/+$/, "");
    const fname = encodeURIComponent(s.user.id) + (kind === "banner" ? "-banner.jpg" : ".jpg");
    const up = await fetch(base + "/storage/v1/object/avatars/" + fname, {
      method: "POST",
      headers: hdr(c, s, { "Content-Type": "image/jpeg", "x-upsert": "true" }),
      body: out.blob
    });
    const finalUrl = up.ok
      ? base + "/storage/v1/object/public/avatars/" + fname + "?t=" + Date.now()
      : out.dataUrl;

    const field = kind === "banner" ? "banner_url" : "avatar_url";
    const body = {};
    body[field] = finalUrl;

    const p = await fetch(base + "/rest/v1/profiles?id=eq." + encodeURIComponent(s.user.id), {
      method: "PATCH",
      headers: hdr(c, s, { "Content-Type": "application/json", Prefer: "return=representation" }),
      body: JSON.stringify(body)
    });
    if (!p.ok && kind === "avatar") {
      await fetch(base + "/rest/v1/rpc/set_my_avatar", {
        method: "POST",
        headers: hdr(c, s, { "Content-Type": "application/json" }),
        body: JSON.stringify({ new_url: finalUrl, new_hash: null })
      });
    }
    if (kind === "avatar" && finalUrl) {
  try {
    localStorage.setItem("vara_avatar_url", String(finalUrl));
    localStorage.setItem("avatar_url", String(finalUrl));
    localStorage.setItem("vara_has_avatar", "1");
    try { const uName = (s.user && s.user.user_metadata && s.user.user_metadata.username) || ""; if (uName) localStorage.setItem("vara_ava_" + String(uName).trim().toLowerCase(), String(finalUrl)); } catch (_) {}
  } catch (_) {}
}
paint(kind, finalUrl);
    showMsg(inp, kind === "banner" ? "Баннер обновлён" : "Аватарка обновлена");
    return true;
  }

  window.addEventListener("change", async (e) => {
    const inp = e.target;
    if (!inp || inp.tagName !== "INPUT" || inp.type !== "file" || inp.multiple) return;
    const list = findInputs();
    const kind = inp === list.avatar ? "avatar" : (inp === list.banner ? "banner" : null);
    if (!kind) return;
    e.stopImmediatePropagation();
    e.stopPropagation();
    try {
      await uploadKind(kind, inp);
    } catch (err) {
      showMsg(inp, "Ошибка: " + (err && err.message ? err.message : err));
    }
  }, true);

  window.addEventListener("click", async (e) => {
    const btn = e.target && e.target.closest && e.target.closest("button");
    if (!btn || !btn.textContent.includes("Сохранить профиль")) return;
    const list = findInputs();
    try {
      if (list.avatar && list.avatar.files && list.avatar.files[0]) {
        await uploadKind("avatar", list.avatar);
      }
      if (list.banner && list.banner.files && list.banner.files[0]) {
        await uploadKind("banner", list.banner);
      }
    } catch (err) {
      showMsg(btn, "Ошибка: " + (err && err.message ? err.message : err));
    }
  }, true);
})();


(async function varaSyncOwnAvatarFlag() {
  try {
    const cfg = window.__VARA_SB_CFG || (typeof window.getCfg === "function" ? window.getCfg() : null);
    if (!cfg || !cfg.url || !cfg.key) return;
    const sesKey = Object.keys(localStorage).find(function (k) { return /^sb-.*-auth-token$/i.test(k); });
    if (!sesKey) return;
    const ses = JSON.parse(localStorage.getItem(sesKey) || "null");
    const uid = ses && ses.user && ses.user.id;
    const token = (ses && ses.access_token) || cfg.key;
    if (!uid) return;
    const res = await fetch(
      cfg.url.replace(/\/+$/, "") + "/rest/v1/profiles?id=eq." + encodeURIComponent(uid) + "&select=username,avatar_url&limit=1",
      { headers: { apikey: cfg.key, Authorization: "Bearer " + token } }
    );
    if (!res.ok) return;
    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    const ava = row && row.avatar_url ? String(row.avatar_url).trim() : "";
    if (!ava) return;
    localStorage.setItem("vara_avatar_url", ava);
    localStorage.setItem("avatar_url", ava);
    localStorage.setItem("vara_has_avatar", "1");
    if (row.username) {
      localStorage.setItem("vara_ava_" + String(row.username).trim().toLowerCase(), ava);
    }
  } catch (_) {}
})();
