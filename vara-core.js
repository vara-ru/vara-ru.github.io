(() => {
  const MEMO = "vara_ava_memo_v1";

  const DEFAULT_AVA = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320">' +
    '<rect width="320" height="320" fill="#000000"/>' +
    '<rect x="6" y="6" width="308" height="308" fill="none" stroke="#ffffff" stroke-width="3"/>' +
    "</svg>"
  );

  function cfg() {
    return window.__VARA_SB_CFG || null;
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

  function memoRead() {
    try { return JSON.parse(localStorage.getItem(MEMO) || "{}"); }
    catch (_) { return {}; }
  }

  function memoSave(uid, url) {
    const m = memoRead();
    m[uid] = url;
    try { localStorage.setItem(MEMO, JSON.stringify(m)); } catch (_) {}
  }

  function ensureAvaStyle() {
    if (!document.head || document.getElementById("vara-ava-default-style")) return;
    const st = document.createElement("style");
    st.id = "vara-ava-default-style";
    st.textContent =
      ".v-ava-box{background:#000 !important;box-shadow:inset 0 0 0 1px #fff !important;}" +
      ".v-ava-box img{width:100%;height:100%;object-fit:cover;display:block;}";
    document.head.appendChild(st);
  }

  function hookIm(im) {
    if (im.dataset.avaHooked) return;
    im.dataset.avaHooked = "1";
    im.addEventListener("error", () => { im.src = DEFAULT_AVA; });
  }

  function ensureBoxDefault(box) {
    if (box.querySelector("img")) return;
    box.textContent = "";
    const im = document.createElement("img");
    im.alt = "avatar";
    im.src = DEFAULT_AVA;
    hookIm(im);
    box.appendChild(im);
  }

  function dedupeAva() {
    document.querySelectorAll("img.vr-ava").forEach((st) => {
      const p = st.parentElement;
      if (!p) return;
      p.querySelectorAll(".v-ava-box").forEach((b) => b.remove());
      Array.from(p.children).forEach((el) => {
        if (el !== st && el.querySelector && el.querySelector(".v-ava-box")) {
          el.querySelectorAll(".v-ava-box").forEach((b) => b.remove());
        }
      });
    });
  }

  function ensureDefaultAvas() {
    ensureAvaStyle();
    dedupeAva();
    document.querySelectorAll(".v-ava-box").forEach(ensureBoxDefault);
    document.querySelectorAll(".avatar-img, img.v-ava, img.vr-ava").forEach((im) => {
      hookIm(im);
      if (!im.getAttribute("src")) im.src = DEFAULT_AVA;
    });
  }

  const mo = new MutationObserver(() => {
    if (mo._raf) return;
    mo._raf = requestAnimationFrame(() => {
      mo._raf = null;
      ensureDefaultAvas();
    });
  });
  if (document.documentElement) {
    mo.observe(document.documentElement, { childList: true, subtree: true });
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      mo.observe(document.documentElement, { childList: true, subtree: true });
      ensureDefaultAvas();
    }, { once: true });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureDefaultAvas, { once: true });
  } else {
    ensureDefaultAvas();
  }

  function paintAva(url) {
    document.querySelectorAll(".v-ava-box").forEach((box) => {
      let im = box.querySelector("img");
      if (!im) {
        box.textContent = "";
        im = document.createElement("img");
        im.alt = "avatar";
        box.appendChild(im);
      }
      hookIm(im);
      im.src = url || DEFAULT_AVA;
    });
    document.querySelectorAll(".avatar-img, img.v-ava, img.vr-ava").forEach((im) => {
      hookIm(im);
      im.src = url || DEFAULT_AVA;
    });
  }

  const rawFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const res = await rawFetch(input, init);
    try {
      const u = typeof input === "string" ? input : (input && input.url) || "";
      const m = ((init && init.method) || "GET").toUpperCase();
      if (m === "GET" && u.includes("/rest/v1/profiles") && res.ok) {
        const memo = memoRead();
        const rows = await res.clone().json();
        if (Array.isArray(rows)) {
          let dirty = false;
          rows.forEach((r) => {
            if (!r || !r.id) return;
            if (memo[r.id] && r.avatar_url !== memo[r.id]) {
              r.avatar_url = memo[r.id];
              dirty = true;
            } else if (!r.avatar_url) {
              r.avatar_url = DEFAULT_AVA;
              dirty = true;
            }
          });
          if (dirty) {
            return new Response(JSON.stringify(rows), {
              status: res.status,
              statusText: res.statusText,
              headers: res.headers
            });
          }
        }
      }
    } catch (_) {}
    return res;
  };

  function note(inp, text, err) {
    let el = document.getElementById("vAvaNote");
    if (!el && inp && inp.parentElement) {
      el = document.createElement("div");
      el.id = "vAvaNote";
      inp.insertAdjacentElement("afterend", el);
    }
    if (el) {
      el.style.cssText = "font-size:12px;margin-top:4px;color:" + (err ? "#ff7b8e" : "#ffd6dc");
      el.textContent = text;
    }
  }

  async function shrink(file) {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, 320 / Math.max(bmp.width || 1, bmp.height || 1));
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(bmp.width * s));
    cv.height = Math.max(1, Math.round(bmp.height * s));
    cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
    if (bmp.close) bmp.close();
    const dataUrl = cv.toDataURL("image/jpeg", 0.84);
    const blob = await new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.84));
    return { dataUrl, blob };
  }

  window.addEventListener("change", async (e) => {
    const inp = e.target;
    if (!inp || inp.id !== "vAvaFile" || !inp.files || !inp.files[0]) return;
    e.stopImmediatePropagation();
    e.stopPropagation();
    const c = cfg();
    const s = ses(c);
    if (!c || !s || !s.user || !s.user.id) {
      note(inp, "Перезайди в аккаунт", true);
      inp.value = "";
      return;
    }
    note(inp, "Загружаю...", false);
    try {
      const out = await shrink(inp.files[0]);
      paintAva(out.dataUrl);
      const base = c.url.replace(/\/+$/, "");
      const obj = encodeURIComponent(s.user.id) + ".jpg";
      const up = await rawFetch(base + "/storage/v1/object/avatars/" + obj, {
        method: "POST",
        headers: hdr(c, s, { "Content-Type": "image/jpeg", "x-upsert": "true" }),
        body: out.blob
      });
      const finalUrl = up.ok
        ? base + "/storage/v1/object/public/avatars/" + obj + "?t=" + Date.now()
        : out.dataUrl;
      const rpc = await rawFetch(base + "/rest/v1/rpc/set_my_avatar", {
        method: "POST",
        headers: hdr(c, s, { "Content-Type": "application/json" }),
        body: JSON.stringify({ new_url: finalUrl, new_hash: null })
      });
      if (!rpc.ok) {
        const p = await rawFetch(base + "/rest/v1/profiles?id=eq." + encodeURIComponent(s.user.id), {
          method: "PATCH",
          headers: hdr(c, s, { "Content-Type": "application/json", Prefer: "return=representation" }),
          body: JSON.stringify({ avatar_url: finalUrl })
        });
        if (!p.ok) throw new Error("HTTP " + p.status);
      }
      memoSave(s.user.id, finalUrl);
      paintAva(finalUrl);
      inp.value = "";
      note(inp, "Аватарка сохранена", false);
    } catch (err) {
      inp.value = "";
      note(inp, "Ошибка: " + (err && err.message ? err.message : err), true);
    }
  }, true);
})();
