(function (global) {
  "use strict";

  var STYLE_ID = "vara-unified-profile-style";
  var PANEL_ID = "varaUnifiedRightProfile";

  function esc(val) {
    if (typeof global.varaEsc === "function") return global.varaEsc(val);
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeUrl(raw) {
    if (typeof global.varaSafeUrl === "function") return global.varaSafeUrl(raw);
    var s = String(raw || "").trim();
    return /^https?:\/\//i.test(s) || s.indexOf("/") === 0 ? s : "";
  }

  function injectStyles() {
    var doc = global.document;
    if (!doc || !doc.head || doc.getElementById(STYLE_ID)) return;
    var st = doc.createElement("style");
    st.id = STYLE_ID;
    st.textContent =
      "#" + PANEL_ID + "{margin:10px 0 12px;padding:10px;border:1px solid #3f1d22;background:#12080a;color:#e8d8da;font-size:12px;line-height:1.45;box-sizing:border-box;}" +
      "#" + PANEL_ID + " .vp-head{font-size:11px;color:#b8848b;border-bottom:1px solid #2e1418;padding-bottom:5px;margin-bottom:6px;letter-spacing:.3px;}" +
      "#" + PANEL_ID + " .vp-row{padding:5px 0;border-bottom:1px solid #221013;}" +
      "#" + PANEL_ID + " .vp-row:last-of-type{border-bottom:none;}" +
      "#" + PANEL_ID + " .vp-label{font-size:11px;color:#9d6b72;margin-bottom:1px;}" +
      "#" + PANEL_ID + " .vp-val{color:#f0e3e5;word-break:break-word;}" +
      "#" + PANEL_ID + " .vp-sc-title{font-weight:700;color:#f3e6e8;font-size:13px;margin:12px 0 6px;}" +
      "#" + PANEL_ID + " .vp-tabs{display:flex;gap:6px;margin-bottom:8px;}" +
      "#" + PANEL_ID + " .vp-tab{flex:1;padding:4px 0;background:#190b0e;border:1px solid #3f1d22;color:#b8848b;font-size:11px;cursor:pointer;text-align:center;}" +
      "#" + PANEL_ID + " .vp-tab.is-active{background:#341319;border-color:#8a3542;color:#fff;font-weight:700;}" +
      "#" + PANEL_ID + " .vp-stage{border:1px solid #2e1418;background:#0a0506;min-height:110px;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:6px;text-align:center;}" +
      "#" + PANEL_ID + " .vp-stage video,#" + PANEL_ID + " .vp-stage img{max-width:100%;max-height:220px;display:block;margin:0 auto;}";
    doc.head.appendChild(st);
  }

  function buildSlots(prof) {
    var slots = [];
    var videos = Array.isArray(prof.showcase_videos) ? prof.showcase_videos : [];
    var photos = Array.isArray(prof.showcase_photos) ? prof.showcase_photos : [];
    videos.forEach(function (item) {
      if (typeof item === "string") slots.push({ type: "video", url: item, title: "" });
      else if (item && typeof item === "object") slots.push({ type: "video", url: item.url || item.src || "", title: item.title || "" });
    });
    photos.forEach(function (item) {
      if (typeof item === "string") slots.push({ type: "image", url: item, title: "" });
      else if (item && typeof item === "object") slots.push({ type: "image", url: item.url || item.src || "", title: item.title || "" });
    });
    return [0, 1, 2].map(function (i) {
      return slots[i] || { type: "empty", url: "", title: "" };
    });
  }

  function readActiveProfile(bodyTxt) {
    var nickMatch = bodyTxt.match(/Ник:\s*([^\n\r|]+)/i);
    var pageNick = nickMatch && nickMatch[1] ? nickMatch[1].trim() : "пользователь";
    var cached = null;
    try {
      var raw = global.localStorage && global.localStorage.getItem("vara_cached_profile_v1");
      cached = raw ? JSON.parse(raw) : null;
    } catch (_) {}
    var isForeign = typeof global.__isForeignProfilePage === "function" && global.__isForeignProfilePage(cached);
    var src = (!isForeign && cached && typeof cached === "object") ? cached : {};
    return {
      nick: pageNick,
      display_name: src.display_name || pageNick,
      birth_date: src.birth_date || "",
      city: src.city || "",
      occupation: src.occupation || "",
      links: src.links || "",
      status: /онлайн/i.test(bodyTxt) ? "онлайн" : "офлайн",
      showcase_videos: Array.isArray(src.showcase_videos) ? src.showcase_videos : [],
      showcase_photos: Array.isArray(src.showcase_photos) ? src.showcase_photos : []
    };
  }

  function renderSlot(stageEl, slot) {
    if (!stageEl) return;
    var url = safeUrl(slot.url);
    if (!url || slot.type === "empty") {
      stageEl.innerHTML = '<span style="color:#7d545a;font-size:11px;">Слот пуст</span>';
      return;
    }
    var caption = slot.title ? '<div style="margin-bottom:6px;font-size:12px;color:#f0e3e5;">' + esc(slot.title) + "</div>" : "";
    if (slot.type === "video") {
      stageEl.innerHTML = '<div style="width:100%;">' + caption + '<video src="' + esc(url) + '" controls playsinline preload="metadata"></video></div>';
    } else {
      stageEl.innerHTML = '<div style="width:100%;">' + caption + '<img src="' + esc(url) + '" alt=""></div>';
    }
  }

  function mountUnifiedProfileSkin() {
    var doc = global.document;
    if (!doc || !doc.body) return false;
    var bodyTxt = String(doc.body.innerText || "");
    if (bodyTxt.indexOf("VRAZHE_TAPE") !== -1) return false;
    if (bodyTxt.indexOf("Ник:") === -1) return false;
    if (doc.getElementById(PANEL_ID)) return true;

    injectStyles();
    var prof = readActiveProfile(bodyTxt);
    var slots = buildSlots(prof);
    var showVal = function (v) {
      var s = String(v || "").trim();
      return s ? esc(s) : '<span style="color:#7d545a;">не указано</span>';
    };

    var box = doc.createElement("section");
    box.id = PANEL_ID;
    box.innerHTML =
      '<div class="vp-head">Анкета :: ' + esc(prof.nick) + "</div>" +
      '<div class="vp-row"><div class="vp-label">Имя</div><div class="vp-val">' + showVal(prof.display_name) + "</div></div>" +
      '<div class="vp-row"><div class="vp-label">Ник</div><div class="vp-val">' + esc(prof.nick) + "</div></div>" +
      '<div class="vp-row"><div class="vp-label">Статус</div><div class="vp-val">' + esc(prof.status) + "</div></div>" +
      '<div class="vp-row"><div class="vp-label">Дата рожд</div><div class="vp-val">' + showVal(prof.birth_date) + "</div></div>" +
      '<div class="vp-row"><div class="vp-label">Город</div><div class="vp-val">' + showVal(prof.city) + "</div></div>" +
      '<div class="vp-row"><div class="vp-label">Деятельность</div><div class="vp-val">' + showVal(prof.occupation) + "</div></div>" +
      '<div class="vp-row"><div class="vp-label">Контакты</div><div class="vp-val">' + showVal(prof.links) + "</div></div>" +
      '<div class="vp-sc-title">:: Витрина ::</div>' +
      '<div class="vp-tabs">' +
        '<button type="button" class="vp-tab is-active" data-vp-slot="0">[01]</button>' +
        '<button type="button" class="vp-tab" data-vp-slot="1">[02]</button>' +
        '<button type="button" class="vp-tab" data-vp-slot="2">[03]</button>' +
      "</div>" +
      '<div class="vp-stage" data-vp-stage="1"></div>';

    var stage = box.querySelector ? box.querySelector("[data-vp-stage]") : null;
    renderSlot(stage, slots[0]);

    var tabs = box.querySelectorAll ? box.querySelectorAll("[data-vp-slot]") : [];
    for (var i = 0; i < tabs.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          var idx = Number(btn.getAttribute("data-vp-slot")) || 0;
          for (var j = 0; j < tabs.length; j++) {
            tabs[j].classList.toggle("is-active", tabs[j] === btn);
          }
          renderSlot(stage, slots[idx]);
        });
      })(tabs[i]);
    }

    var target = null;
    var nodes = doc.querySelectorAll ? doc.querySelectorAll("div, h2, h3, h4, section") : [];
    for (var k = 0; k < nodes.length; k++) {
      if (/^Новая запись$/i.test(String(nodes[k].textContent || "").trim())) {
        target = nodes[k];
        break;
      }
    }
    if (target && target.parentNode) {
      target.parentNode.insertBefore(box, target);
    } else {
      doc.body.appendChild(box);
    }
    return true;
  }

  global.varaMountUnifiedProfileSkin = mountUnifiedProfileSkin;

  if (global.document && global.addEventListener) {
    var boot = function () {
      if (!mountUnifiedProfileSkin()) {
        setTimeout(mountUnifiedProfileSkin, 450);
      }
    };
    if (global.document.readyState === "loading") {
      global.document.addEventListener("DOMContentLoaded", boot, { once: true });
    } else {
      setTimeout(boot, 250);
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
