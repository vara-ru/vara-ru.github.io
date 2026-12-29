# VARA — контекст проекта для нового чата

## Сайт и репозиторий
- Официальный адрес: `https://github.io` (другие домены не использовать).
- Локальная папка в Termux: `~/vrazhesk1y-site`.
- Ветка: `main`, базовый коммит: `e492d63` (build `1798539842`).
- Версионирование: `version.json` (`{"build":"<TS>"}`) + `?t=<TS>` на скриптах в `index.html`.
- PWA: подключён `manifest.json` и мета-теги установки (`avatar.jpg`).

## Правила работы
1. Сначала читать реальные строки (`nl -ba` / `grep -nC`), потом править — без догадок.
2. Одно изменение за шаг, проверка `node --check` для изменённых `.js`, затем обновление `version.json`, `?t=$BUILD`, `git commit`, `git push`.
3. Вывод команд для передачи в чат отправлять в буфер телефона через `| termux-clipboard-set`.

## Модули
- `vara-live.js` — тихая подмена `<script>` раз в 8 сек по `version.json`, без `location.reload()`, без повторного `DOMContentLoaded` и без сброса `body.dataset.varaTab`.
- `vara-nav.js` — меню `#varaMenuBtn`, `#varaDrawer.open`, `#varaBackdrop.open`; отдельные экраны внутри `#varaTabStage` (`#varaFeedBox`, `#fb`, `#cb`, `#vEditBox`), скрытие `#top-banner`, `#varaRetroCard` и `body > .wrap` через `body[data-vara-tab="..."]`; кнопка сохранения `#vSaveAllBtn` видна внутри `#vEditBox`, старые кнопки (`#vAboutEditCorner`, `#vBottomEditBtn`, `#varaEditToggle`, `#bo`) скрыты.
- `vara-showcase-merge.js` — прячет старый `#vUserShowcaseBox`, подгружает `showcase_photos` / `showcase_videos` из Supabase REST в `#vCardShowcase` (`.v-sc-tabs`, `.v-sc-grid`, кэш `vara_showcase_cache_v1`), убирает дубль `.va-grid` и `Пусто`, добавляет золотой бейдж `.vara-admin-badge` (`ADMIN`) для `Vrazhesk1y`.
- `vara-media.js` — загрузка аватара/баннера, синхронизация `avatar_url` из `profiles` в `localStorage` (`vara_has_avatar`, `vara_avatar_url`, `vara_ava_<username>`).
- `vara-chat.js` — единый модуль ЛС (`vara-dm.js` удалён), без подстановки `Vrazhesk1y` по умолчанию, обновление открытого треда через `window.__varaRefreshChatThread` + резервный опрос раз в 15 сек.
- `vara-realtime.js` — единый WebSocket-канал `vara-instant-sync` (`postgres_changes` на схему `public`), мгновенно обновляет онлайн, витрину и открытый диалог ЛС.
- `vara-core.js`, `vara-app.js`, `vara-admin.js`, `vara-diag.js` — ядро, рендер профиля/витрины, админка и панель диагностики (`window.__VARA_NAV_STATE`).

## Supabase и безопасность
- Единый конфиг: `window.__VARA_SB_CFG` (`index.html:690`, `url` + `key`).
- Таблицы и RPC: `public.profiles` (`id`, `username`, `avatar_url`, `banner_url`, `bio`, `display_name`, `birth_date`, `city`, `occupation`, `links`, `banner_name`, `showcase_photos`, `showcase_videos`, `last_seen`), `public.messages` (`id`, `room`, `sender`, `recipient`, `body`), `rpc/set_my_avatar`.
- RLS включён на `public.profiles` (`select` всем, `insert`/`update` при `auth.uid() = id`) и `public.messages` (`select` участникам по `lower(p.username)`, `insert` только при совпадении `sender` с `username` текущего `auth.uid()`).
- Профиль `Vrazhesk1y` переведён на общий пользовательский шаблон (без `.vr-info-orig`, `ORIG_LOG`, `ORIG_LINKS`, `ORIG_SHOWCASE`), с бейджем `ADMIN`.
