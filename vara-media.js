(() => {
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

  function detectKind(inp) {
    if (!inp || inp.tagName !== "INPUT" || inp.type !== "file") return null;
    const lab = inp.id ? document.querySelector('label[for="' + inp.id + '"]') : null;
    const prev = inp.previousElementSibling;
    const text = [
      inp.id,
      inp.name,
      lab ? lab.textContent : "",
      prev ? prev.textContent : "",
      inp.parentElement ? inp.parentElement.textContent.slice(0, 60) : ""
    ].join(" ").toLowerCase();
    if (text.includes("витрина")) return null;
    if (text.includes("баннер") || text.includes("banner")) return "banner";
    if (text.includes("аватар") || text.includes("ava")) return "avatar";
    return null;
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

  function status(inp, msg) {
    let el = inp.parentElement && inp.parentElement.querySelector(".vara-media-note");
    if (!el && inp.parentElement) {
      el = document.createElement("div");
      el.className = "vara-media-note";
      el.style.cssText = "font-size:12px;color:#ffd6dc;margin-top:3px;";
      inp.insertAdjacentElement("afterend", el);
    }
    if (el) el.textContent = msg;
  }

  window.addEventListener("change", async (e) => {
    const inp = e.target;
    const kind = detectKind(inp);
    if (!kind || !inp.files || !inp.files[0]) return;
    e.stopImmediatePropagation();
    e.stopPropagation();

    const c = cfg();
    const s = ses(c);
    if (!c || !s || !s.user || !s.user.id) {
      status(inp, "Нет сессии — перезайди");
      return;
    }

    status(inp, "Загружаю...");
    try {
      const out = kind === "banner"
        ? await shrink(inp.files[0], 1200, 420)
        : await shrink(inp.files[0], 320, 320);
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
      paint(kind, finalUrl);
      status(inp, kind === "banner" ? "Баннер сохранён" : "Аватарка сохранена");
    } catch (err) {
      status(inp, "Ошибка: " + (err && err.message ? err.message : err));
    }
  }, true);
})();
