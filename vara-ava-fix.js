(() => {
  const SB_URL = "https://hysonxcuylcjbwlmnjyt.supabase.co";
  const SB_KEY = "sb_publishable_WGqugrZoLoJPi6KwZO8hAg_VgPyXLZr";

  function isAvatarInput(el) {
    if (!el || el.tagName !== 'INPUT' || el.type !== 'file') return false;
    const hint = [
      el.id, el.name, el.className,
      el.getAttribute('aria-label') || '',
      el.parentElement ? el.parentElement.textContent : '',
      el.parentElement && el.parentElement.parentElement ? el.parentElement.parentElement.textContent : ''
    ].join(' ').toLowerCase();
    if (/видео|video/.test(hint) && !/ава|ava|avatar/.test(hint)) return false;
    return /ава|ava|avatar/.test(hint);
  }

  function compressImage(file, maxSide = 320, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Формат фото не поддерживается браузером'));
        img.onload = () => {
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function getCachedProfile() {
    try {
      return JSON.parse(localStorage.getItem('vara_cached_profile_v1') || 'null');
    } catch (_) {
      return null;
    }
  }

  async function patchSupabaseAvatar(dataUrl) {
    if (!SB_URL || !SB_KEY) return;
    const prof = getCachedProfile();
    if (!prof) return;
    const headers = {
      apikey: SB_KEY,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal'
    };
    if (SB_KEY.startsWith('eyJ')) headers.Authorization = `Bearer ${SB_KEY}`;

    const filter = prof.id
      ? `id=eq.${encodeURIComponent(prof.id)}`
      : (prof.username || prof.login)
        ? `username=eq.${encodeURIComponent(prof.username || prof.login)}`
        : null;
    if (!filter) return;

    const col = ['avatar_url', 'avatar', 'ava', 'photo_url'].find((k) => k in prof) || 'avatar_url';
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    try {
      const r = await fetch(`${SB_URL}/rest/v1/profiles?${filter}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ [col]: dataUrl }),
        signal: ctrl.signal
      });
      if (!r.ok) {
        const msg = await r.text();
        throw new Error(`PATCH ${r.status} (${col}): ${msg.slice(0, 120)}`);
      }
      prof[col] = dataUrl;
      localStorage.setItem('vara_cached_profile_v1', JSON.stringify(prof));
    } finally {
      clearTimeout(timer);
    }
  }

  function showBadge(el, text) {
    let b = el.parentElement && el.parentElement.querySelector('.vara-ava-status');
    if (!b && el.parentElement) {
      b = document.createElement('div');
      b.className = 'vara-ava-status';
      b.style.cssText = 'font-size:12px;color:#ff9aa8;margin-top:4px;';
      el.insertAdjacentElement('afterend', b);
    }
    if (b) b.textContent = text;
  }

  document.addEventListener('change', async (e) => {
    const input = e.target;
    if (!isAvatarInput(input)) return;
    const file = input.files && input.files[0];
    if (!file) return;

    e.stopImmediatePropagation();
    showBadge(input, 'Сжимаю фото...');

    try {
      const dataUrl = await compressImage(file, 320, 0.82);

      document.querySelectorAll('input[type="text"], input[type="url"], textarea').forEach((f) => {
        const h = (f.id + ' ' + f.name + ' ' + (f.placeholder || '')).toLowerCase();
        if (/ава|ava|avatar/.test(h)) {
          f.value = dataUrl;
          f.dispatchEvent(new Event('input', { bubbles: true }));
          f.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });

      document.querySelectorAll('img').forEach((img) => {
        const h = (img.id + ' ' + img.className + ' ' + (img.alt || '')).toLowerCase();
        if (/ава|ava|avatar/.test(h)) img.src = dataUrl;
      });

      await patchSupabaseAvatar(dataUrl);
      input.value = '';
      showBadge(input, 'Аватарка обновлена');
    } catch (err) {
      input.value = '';
      showBadge(input, 'Ошибка: ' + (err && err.message ? err.message : err));
    } finally {
      document.querySelectorAll('button[disabled]').forEach((btn) => {
        btn.disabled = false;
      });
    }
  }, true);
})();
