# A TO Z Properties — Repository Audit Report

**Target website:** https://www.atozproperties.co.in/  
**Audit scope:** Repository inspection (routes, components, pages, data/helpers, Firebase integration, serverless APIs, Cloud Functions, build config, SEO files, and baseline `npm run lint`, `npm run test`, `npm run build`).  
**Note:** Live production network/Lighthouse measurements from an external browser were not run in this workspace session; all findings below are verified directly against source files and build output.

---

## Architecture Snapshot

- **Frontend:** React 18 + TypeScript + Vite 5 (`@vitejs/plugin-react-swc`), Tailwind CSS + shadcn/ui + Radix UI, `react-router-dom` v6, `framer-motion`.
- **State / Data:** Firebase Auth + Cloud Firestore + Firebase Storage + Firebase Messaging (`src/integrations/firebase/client.ts`), `@tanstack/react-query` mounted in `src/App.tsx` (previously unused in pages).
- **Serverless / Backend:**
  - Vercel API routes: `api/deleteUser.ts`, `api/sendNotification.ts`
  - Firebase Cloud Functions (express): `functions/src/index.ts` (includes `deleteUser`, `sendNotification`, `uploadImage`, `uploadBase64`, plus placeholder skeletons `createBooking`, `confirmBooking`, `createPaymentIntent`)
  - Client image upload: unsigned Cloudinary upload (`src/lib/cloudinary.ts`) with server fallback to `/uploadImage` and Firebase Storage.
- **Hosting:** Vercel (`vercel.json` SPA rewrites + `/__/auth/*` proxy to `atozproperties-5ab23.firebaseapp.com`).

---

## Findings Classification

### 1. Security & Reliability Risks (Critical / High)

| Severity | Finding | Evidence | Recommendation |
|---|---|---|---|
| **CRITICAL** | **Firebase Service Account key is tracked in Git** | `git ls-files` includes `serviceAccountKey.json` even though `.gitignore` lists it (committed prior to or bypassing ignore). | **Owner action required immediately:** Rotate/revoke the key in Google Cloud / Firebase Console, delete `serviceAccountKey.json` from working tree, and purge it from git history (`git filter-repo` / BFG). |
| **HIGH** | **No Firestore / Storage security rules in repository** | No `firestore.rules` or `storage.rules` tracked in the repo to audit or version-control access controls. | Export current rules from Firebase Console, verify public read-only for available listings, staff-only read/write for `bookings`, `inquiries`, `notifications`, `roles`, `fcm_tokens`, and commit verified rules. |
| **HIGH** | **Booking validation & slot capacity enforced only on client** | `src/pages/BookSlot.tsx` checks `MAX_PROPERTIES_PER_VISIT` and slot count (`>= 3`) via client Firestore reads without a Firestore transaction; `functions/src/index.ts` `/createBooking` is a placeholder stub. | Move booking creation/slot capacity check to a server endpoint / Firestore transaction when ready (kept current flow intact pending owner approval). |
| **MEDIUM** | **Sensitive FCM token logged to browser console** | `src/integrations/firebase/client.ts` logs `FCM token:` in `generateFirebaseToken()`. | Remove token `console.log`. |
| **MEDIUM** | **Leftover unused dependencies & dead Supabase files** | `package.json` includes unused `@supabase/supabase-js`, `cloudinary` (Node SDK), `multer` in frontend deps; `src/integrations/supabase/` is unused. | Remove unused frontend imports/dead references; audit `package.json` cleanup separately if desired. |

---

### 2. Confirmed Defects (P0 / P1)

| Priority | Defect | Evidence | Status / Plan |
|---|---|---|---|
| **P0** | **Unverified / wrong phone number in Password Reset dialog** | `src/pages/Auth.tsx` displayed `+91 94285 24072` instead of owner primary contact `63533 88626`. | **Fix:** Use `MAIN_PHONE_DISPLAY` from centralized config. |
| **P0** | **Wrong city ("Palitana") hardcoded in multiple UI strings** | `src/pages/Auth.tsx`, `src/pages/BookSlot.tsx`, `src/pages/Dashboard.tsx`, `src/pages/AddEditProperty.tsx` reference `Palitana` instead of `Rajkot`. | **Fix:** Replace with `Rajkot` / centralized `BUSINESS_CITY`. |
| **P0** | **Booking fee & policy contradiction across site + unconfirmed "non-refundable" claim** | `index.html`, `About.tsx`, `BookSlot.tsx` SEO title, and `Index.tsx` feature card say `₹200 site visits`, while `Footer.tsx`, `Properties.tsx`, `Index.tsx` CTA, `PropertyDetail.tsx`, `LandingPage.tsx`, and `BookSlot.tsx` implement **"First site visit free, ₹200 after"**. Additionally, `BookSlot.tsx` claimed `"non-refundable site visit fee"` without owner confirmation and lacked cancellation/rescheduling/staff-approval disclosures. | **Fix:** Preserve existing `isFirstBooking` logic (no unapproved business-rule change), remove unconfirmed `"non-refundable"` wording, align `Footer` / `BookSlot` / `PropertyDetail` copy, add pre-confirmation policy & scope summary, and flag final fee/refund confirmation for owner. |
| **P0** | **Fabricated fallback specs on Property Detail page** | `src/pages/PropertyDetail.tsx` guessed `"Semi-Furnished"`, `"Spacious"` (+ `"sqft"` -> `"Spacious sqft"`), `"1st Floor"`, `"1 Month (Standard)"`, and `"1 Month Rent (Standard)"` when fields were empty in Firestore; also read `property.floor` instead of `property.floor_no`. | **Fix:** Display `"Not provided"` when unknown, read `floor_no` / `floorNo` / `floor`, and add `availability_status` & `last_verified` admin fields in `AddEditProperty.tsx`. |
| **P0** | **Broken WhatsApp country code & missing `rel="noopener,noreferrer"`** | `src/components/ContactMenu.tsx` opened `https://wa.me/6353388626` without `91` prefix and without `noopener,noreferrer`. | **Fix:** Route all WhatsApp links through centralized `buildWhatsAppUrl()` helper. |
| **P1** | **404 search query parameter mismatch** | `src/pages/NotFound.tsx` navigated to `/properties?q=...`, while `src/pages/Properties.tsx` only read `?search=...`. | **Fix:** Support both `search` and `q` in `Properties.tsx` and sync filter state to URL query params. |
| **P1** | **`BookSlot` eligibility deadlock & WhatsApp fee mismatch** | `src/pages/BookSlot.tsx` blocked submission forever if `previousBookingCount` failed to load (`=== null`), and sent `VISIT_CHARGE` (₹200) in WhatsApp message even when `totalDueNow === 0`. | **Fix:** Add proper loading/fallback handling and pass `totalDueNow` in WhatsApp payload. |
| **P1** | **Inquiry budget chip vs HTML5 `pattern="[0-9]*"` mismatch** | `src/pages/Inquiry.tsx` quick-select chips set `"₹15,000"` / `"₹50,000+"` into an input with `pattern="[0-9]*"`, risking native validation failure on submit. | **Fix:** Remove conflicting `pattern` attribute and validate cleanly in JS. |
| **P1** | **Unverified RERA claim in Footer** | `src/components/Footer.tsx` displays `"RERA Compliant Brokerage"` without an owner-confirmed RERA registration number. | **Flagged for owner confirmation** (replace or add verified RERA ID once owner confirms). |

---

### 3. Performance Issues

| Issue | Evidence | Impact | Fix Plan |
|---|---|---|---|
| **Double Hero Image download** | `index.html` preloads `/hero-bg.jpg` (285 KB), while `src/pages/Index.tsx` imports `src/assets/hero-bg.jpg` bundled as `dist/assets/hero-bg-*.jpg`. | Two 285 KB hero downloads on initial page load. | Use `/hero-bg.jpg` in `Index.tsx` matching the `index.html` preload. |
| **Duplicate Google Fonts request** | `index.html` loads Google Fonts `<link>`, AND `src/index.css` repeats `@import url(...)`. | CSSOM-blocking `@import` + redundant font stylesheet request. | Remove `@import url(...)` from `src/index.css`. |
| **Artificial blocking preloader** | `WebsitePreloader.tsx` locks scroll and covers viewport for ~720ms on mount after React already replaced `#initial-preloader`. | Delays LCP and blocks first interaction. | Fade out immediately once React mounts (preserve `window.showWebsiteLoader()` for manual replay). |
| **Redundant Firestore reads & persistent `onSnapshot` on public pages** | `Index.tsx` fires 2 `properties` queries; `Properties.tsx`, `LandingPage.tsx`, `PropertyDetail.tsx`, `BookSlot.tsx` each re-fetch all properties without caching; `BookSlot.tsx` runs 2 identical `bookings` queries + N+1 `getDoc` calls; `Properties.tsx` adds artificial `300ms` `setTimeout`. | Excessive Firestore read billing, slow route transitions, wasted bandwidth. | Add shared React Query hook (`useProperties()`) with caching, remove artificial `setTimeout`, deduplicate `BookSlot` slot query & reuse cached property titles. |
| **Eager `firebase/storage` & `firebase/messaging` imports + global `reviewswidget.app/embed.js`** | `src/integrations/firebase/client.ts` eagerly bundles `storage` and `messaging`; `index.html` loads `reviewswidget.app/embed.js` globally on all routes. | Larger initial `vendor-firebase` bundle (592 KB) and unnecessary third-party script execution on non-home routes. | Lazy-load `firebase/storage` and `firebase/messaging` on demand; remove unused global `embed.js` from `index.html` (Home already fetches widget JSON directly with fallback). |
| **Over-eager image priority in `PropertyCard`** | `PropertyCard.tsx` sets `priority={index < 4 && i < 2}` across carousel slides (up to 8 high-priority eager images). | Contention with hero LCP image and slower mobile load. | Set `priority` only on the first image (`i === 0`) of top cards (`index < 2`). |

---

### 4. Code Duplication & Centralization Opportunities

1. **Cloudinary URL helpers** duplicated in `src/lib/images.ts`, `src/lib/data.ts`, `src/components/PropertyCard.tsx` (dead `getOptimizedUrl`), and `src/pages/PropertyDetail.tsx` (dead `getOptimizedUrl`).
2. **Contact / WhatsApp / Business config** hardcoded across `data.ts`, `whatsapp.ts`, `WhatsAppButton.tsx`, `ContactMenu.tsx`, `Index.tsx`, `PropertyDetail.tsx`, `LandingPage.tsx`, `Inquiry.tsx`, `Auth.tsx`, `Footer.tsx`.
3. **IST Date & Time-Slot parsing** duplicated 4 times (`BookSlot.tsx` x2, `PropertyDetail.tsx`, `calendar.ts`).
4. **Property normalization, image extraction, filtering & similarity scoring** duplicated across `Properties.tsx`, `PropertyDetail.tsx`, `PropertyCard.tsx`, `BookSlot.tsx`, `MyBookings.tsx`, `Dashboard.tsx`, `landingPagesData.ts`.
5. **Admin notification + Apps Script webhook + Payment screenshot upload** duplicated across `BookSlot.tsx`, `Inquiry.tsx`, `Index.tsx`, `PropertyDetail.tsx`, `PropertyModal.tsx`.
6. **Dead code** in `PropertyDetail.tsx` (~250 lines of unused booking/lightbox state), `PropertyCard.tsx` (unused pan/zoom state), `PropertyModal.tsx` (unused component), and `ReviewsWidget.tsx` (unused component duplicating reviews data).
7. **Landing page route links** duplicated across `Properties.tsx`, `Footer.tsx`, `NotFound.tsx`, `Index.tsx`, and `landingPagesData.ts`.

---

### 5. Items Already Implemented / Not Applicable

- Code-splitting via `React.lazy` + `Suspense` in `src/App.tsx` (already implemented).
- Responsive `srcSet` via `ResponsiveImage.tsx` and fullscreen pinch/swipe `ImageLightbox.tsx` (already implemented).
- Route-level `SEO.tsx` with canonical URLs, Open Graph tags, `noindex` on `/auth`, `/book`, `/404`, and JSON-LD on `index.html`, `PropertyDetail`, and `LandingPage` (already implemented).
- Rate limiting + admin token verification on `/api/sendNotification` and `/api/deleteUser` (already implemented).
- `sitemap.xml` and `robots.txt` + `scripts/generate-sitemap.mjs` (already implemented).

---

### 6. Baseline Verification (Before Changes)

- `npm run test`: 1 test file passed (1 placeholder test).
- `npm run lint`: 0 errors, 8 existing `react-refresh/only-export-components` warnings in shadcn/ui + `useAuth.tsx`.
- `npm run build`: Passed in 17.48s (`vendor-firebase` 592.47 kB, `index` 303.91 kB, `vendor-motion` 132.48 kB, `hero-bg` duplicated in `dist/assets/`).
