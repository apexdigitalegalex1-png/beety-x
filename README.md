# BEETY X (v0.1.2, MVP foundation — see docs/REVIEW.md)
Egyptian real-estate marketplace: static frontend (GitHub Pages) + Google Apps Script API + Google Sheets database.

- `backend/src` layers: Config / Errors / Utils (crypto) / Validation / Schema / Db (data access) / Auth / RateLimit / Adapters / Setup / Services (business logic) / Router + Routes (API) / Main (entry points)
- `frontend` plain HTML/CSS/ES6 pages, API service layer (`js/api.js`), AR/EN, light/dark, manifest + service worker
- `docs` SETUP, INTEGRATIONS, LIMITS, MIGRATION, SCHEMA (41 sheets), API (routes), TESTS
- `tests` Node tests with an in-memory Apps Script fake

Start with docs/SETUP.md. Read docs/LIMITS.md and the status table below before you trust any feature.

## Status (honest)
Built and tested against the fake: auth (register/OTP/login/lockout/reset/sessions/devices), properties (create/edit/moderate/search/privacy), favorites, requests, chat, notifications, tickets, reports, reviews, plans, coupons, manual payments, subscriptions, invoices, admin moderation/payments/users/audit/settings/stats.
Built but only partially: SEO (robots/sitemap/meta only), PWA (manifest without icons, basic service worker), Leaflet map (approximate area only), admin UI (4 actions only).
NOT built: image/document upload (Drive adapter), SMS provider hookup, CAPTCHA widget, Google Sign-In, 2FA, email/WhatsApp/push, online payment gateway, refunds, featured properties flow, commercial ads, disputes, backups job, FAQ/static pages, admin roles & permissions UI, analytics charts, chat UI, ticket UI, review UI, property edit UI, Cloudflare config. Sheets for several of these exist already (schema), without logic.
Nothing has been run on real Google infrastructure or in a browser.

## v0.1.2
- Signup is now plain (name + phone + password, email optional): NO SMS code by default. To bring the code back later set Script Property `REQUIRE_OTP=true` (needs an SMS provider). Phone ownership is not verified while it is off.
- New admin dashboard (`admin.html`): overview, listing review (approve/reject + note + verified badge), payments (payer/plan shown), users (search, suspend/activate), plans, coupons, site settings, audit log. New API: `admin.user.list`, `admin.coupon.list`. Admins are sent to it after login.
- Not opened in a real browser yet; only the Node tests ran.

## v0.2.0 (UI)
- Logo (header, footer, loader, favicon, app icons), the two property photos (hero + CTA band), loading screen, scroll animations, hover effects, mobile bottom navigation, footer, full homepage (hero search, types, governorates, latest listings, why us, add-property CTA). Honours `prefers-reduced-motion`.
- New static data `js/data.js` (27 governorates, property types). The add-property form now uses a governorate select so search-by-governorate works.
- Listing cards show a placeholder (no photo upload yet). Featured section and testimonials are NOT built (no data/flow yet; no fake content added).
- Upload to GitHub: everything in `frontend/` EXCEPT `js/config.js` (keep yours with the real API_URL).

## v0.4.0
- Add-property page rebuilt: type-aware fields (land hides rooms/floor/finishing...), price, floor, finishing, furnished, private contact phone (defaults to the account phone), map picker (Leaflet, exact point is private, visitors get ~1 km), up to 10 photos (compressed in the browser, real JPEG/PNG/WebP bytes verified on the server, stored in Google Drive).
- Property page: photo gallery + facts grid. Listing cards show the cover photo. Admin review shows all photos and the private contact phone.
- Full Arabic/English: ~100 new keys; browser-checked that Arabic mode shows no English text and English mode no Arabic text on the add-property page (other pages were covered by earlier tests).
- New tests: `tests/photos.js` (owner-only, fake files refused, limits, privacy, body-size rules). Not yet run against real Drive/Sheets, and the Leaflet map needs unpkg.com, so it was not exercised in the sandbox.
