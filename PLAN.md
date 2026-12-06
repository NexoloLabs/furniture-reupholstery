# PLAN — Motion Design & Finalization («Вторая форма»)

## 1. Execution Mode & Tracking
- **Mode**: MODE B (§3.2) — guided by static design system `morrow-form-furniture-design-system-v4.4`.
- **Tracking Note**: Native persistent Codex Goal tool unavailable here; tracked via `update_steps` and this `PLAN.md`.
- **Gate Status**: **APPROVED (All Recommendations Accepted)** via Single Consolidated Gate (§3.3).

## 2. Production Baseline vs Final (§17.1)
| Metric | Baseline | Final | Delta |
| :--- | :--- | :--- | :--- |
| Framework & Route | Next.js `16.5.0` App Router, static RSC `/` | Next.js `16.5.0` App Router, static RSC `/` | Preserved |
| External Motion Deps | `0` | `0` | `+0` |
| Prerendered `/` HTML | `83,697 B` | `86,737 B` | `+3,040 B` |
| `.next/static/chunks/` | `611 KB` (`22 KB` CSS) | `628 KB` (`31 KB` CSS) | `+17 KB` total |
| Typecheck (`tsc --noEmit`) | Pass | Pass | Clean |
| Production Build (`next build`) | Pass | Pass | Clean |

- **Browser / Device QA Limitation**: Headless Chromium / Chrome / Playwright and physical touch hardware are unavailable in this runtime container (`which` confirmed Node/npm/npx only). Live CWV/Lighthouse metrics and multi-viewport pixel captures require visual inspection in a desktop/mobile browser.

## 3. Approved Motion Map & Implemented Files
1. **`Startup` Preloader (`app/startup.tsx`, `app/style.css`)**:
   - Real fractional progress rule (`.startup-track span`) mapped strictly to decoded critical assets (`brand`, `h1`, `hero-shadow`, `hero`, `boucle-macro`) + `Inter` fonts (`ready / total`); zero fake timers.
   - Cream veil lifts smoothly (`320ms` desktop, `200ms` mobile, instant `reduced-motion`), handling `Escape`, `#hash` deep-link bypass, and bfcache `pageshow`.
2. **Hero First Viewport & Fabric Switch (`app/page.tsx`, `app/upholstery-motion.tsx`, `app/motion-director.tsx`)**:
   - Synchronized post-startup entrance (`h1` clip, chair + shadow floor settle, immediate CTA legibility, right swatch slide).
   - `UpholsteryMotion` preserves cyclic triple-fabric dissolve + pause/play AND supports single click/tap + keyboard (`Enter`/`Space`) on `.swatch-photo` to step between `boucle`, `olive`, and `terracotta`.
   - Desktop scroll parallax (`#hero` chair/shadow/floor/swatch depth separation) gated strictly to fine-pointer desktop (`>=701px`, non-reduced).
3. **Header & Mobile Menu (`app/request.tsx`, `app/motion-director.tsx`, `app/style.css`)**:
   - `.masthead[data-scrolled="true"]` hairline bottom seam; desktop underline grow (`::after scaleX`).
   - `.mobile-menu` smooth drawer transition with `aria-hidden` + `inert` + staggered links + `.menu-icon` cross morph.
4. **Sections & Interactive Controls (`app/motion-director.tsx`, `app/page.tsx`, `app/style.css`)**:
   - `#work`: `h2.webp` vertical clip, `.hatching` `111deg` left-to-right weave wipe, `.project-pair` `После` horizontal reveal wipe, desktop hover photo zoom `1.025`.
   - `#services` & `#materials`: 60 ms staggered editorial card reveals + desktop-only image lens zoom.
   - `#prices` & `#benefits`: top rule draw (`::before scaleX`) + tight row sequence + desktop row hover emphasis.
   - `#b2b`: 3-plane (`rear` / `middle` / `front`) chair+shadow floor-locked entrance + desktop-only continuous scroll depth parallax (transforms cleanly isolated after `settled` state).
   - `#process`: sequential `01`–`04` cadence.
   - `#faq`: smooth WAAPI `<details>/<summary>` open/close height expansion + `.plus` 90° rotation (`reduced-motion` instant toggle).
   - `#request` & `<dialog id="contact">`: smooth `#request` anchor scroll respecting `prefers-reduced-motion`; soft `.file-list`, `.error`, and `.copy-note` appearance; native `@starting-style` `<dialog>` panel & backdrop reveal.
   - **Rest Zones & Video**: `#reviews` empty placeholder, `#warranty` body copy, `#request` form inputs, and `footer` remain calm/static. No video generated/added.

## 4. Verification Summary
- `npm run build` (`compile_applet`): Passed (`/` static SSG, exit 0).
- `tsc --noEmit` (`lint_applet`): Passed (exit 0).
- Dev server restarted on port `3000` (`restart_dev_server`) + live `curl http://127.0.0.1:3000/` returned `HTTP/1.1 200 OK` with Cyrillic font preload, 12 sections, 40 `data-reveal` hooks, startup progress track, `inert` mobile nav, and zero error markers.
- **Unverified in container**: Live Chromium/device visual playback, CLS/LCP/INP telemetry, and physical mobile touch/keyboard viewport behavior (due to absence of browser binary).
