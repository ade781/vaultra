# Vaultra Design System (Woodcraft Atelier)

## Design Read
Reading this as: Personal woodcraft Link Vault and Quick-Capture web app ("Vaultra") for individual daily archiving of web links, Google Drive folders, and fast text notes, in a warm artisanal walnut-and-parchment joinery style with full Light Parchment and Dark Walnut modes, dial **ENERGY 2 / RHYTHM 2 / MOTION 1**.

## Three Dials
- **ENERGY: 2 (Balanced)**: Tactile hardwood planks frame key headers, QR mounts, and link card caps against warm parchment (light) or smoked walnut (dark) workspaces.
- **RHYTHM: 2 (Consistent with intentional breaks)**:
  - **Beranda Brankas (Link Vault)**: Asymmetric woodcraft hero strip, fast client-side search bar + Grid/List toggle, and deterministic hardwood-capped link cards with 1-click Salin/Buka actions, Publik/Privat sharing badges, and wood-framed QR detail modal.
  - **Catatan Link**: Dedicated editorial workbench layout with single-line capture rail (1 input + 1-tap Tempel + `+` button) above a chronologically grouped ledger (Hari Ini, Kemarin, Sebelumnya) and 5-second Undo toast.
  - **Halaman Masuk**: Architectural Offset Brass-Arm Atelier Lamp (desktop) and Suspended Brass Pendant (mobile) with hinged shade physics (`PullCord`), feathered radial/mask volumetric light beam (zero sharp `clip-path: polygon`), 3-layer grounded plinth shadow + warm workbench light pool, persistent Top Utility Bar (`Kembali ke Beranda` + sound mute toggle), centered-to-split stage choreography (zero ghost space when unlit), clear unlit prompt plaque, and smoked-walnut vault cabinet.
- **MOTION: 1 (Hover and crisp state transitions only)**: Instant `duration-100` color transitions on inputs and controls, tactile `active:translate-y-[1px]` press feedback, subtle lift on interactive cards, GPU-composited stage and spring physics reserved strictly for physical atelier hardware, and zero endless pulse/ping/bounce loops.

## Verified Palette (WCAG AA Checked via `contrast-check.py`)

### Light Mode (Warm Parchment)
- Canvas `#F7F2EA` (`--canvas`), Surface `#FFFDF9` (`--surface`), Inset `#EFE6D8` (`--surface-warm`), Hairline Divider `#DDD0BE` (`--border-hairline`)
- Primary Ink `#1F140D` (16.19:1 on canvas, 17.76:1 on surface)
- Secondary Ink `#5A4332` (8.25:1 on canvas, 9.05:1 on surface)
- Subtle Caption `#6D533E` (6.37:1 on canvas, 6.99:1 on surface)
- Interactive Border `#8E7458` (4.32:1 on surface, 3.93:1 on canvas)
- Brass Accent `#8C5A1E` (`#FFFFFF` text = 5.84:1; `#7A4E1D` on surface = 7.04:1)
- Semantic Badges: Danger `#9B2226` on `#FDF2F2` (7.23:1), Safe `#1B5E38` on `#EEF7F1` (7.10:1), Warning `#8A4B08` on `#FEF6E6` (6.32:1)

### Dark Mode (Smoked Walnut)
- Canvas `#160E09` (`--canvas`), Surface `#21150E` (`--surface`), Inset `#2B1C13` (`--surface-warm`), Hairline Divider `#432D1F` (`--border-hairline`)
- Primary Ink `#F5EDE0` (16.42:1 on canvas, 15.34:1 on surface)
- Secondary Ink `#D6C3AE` (11.15:1 on canvas, 10.42:1 on surface, 9.60:1 on inset)
- Subtle Caption `#BBA289` (7.33:1 on surface)
- Interactive Border `#9E8264` (4.56:1 on inset) / `#8E7256` (3.98:1 on surface)
- Brass Accent `#E2B574` (9.42:1 on surface, 10.08:1 on canvas; `#160E09` ink on `#E2B574` CTA = 10.08:1)
- Semantic Badges: Danger `#F8B4B4` on `#3B1517` (9.33:1), Safe `#A7F3D0` on `#123222` (10.88:1), Warning `#FDE68A` on `#3A2609` (11.54:1)

## Hardwood Grain System (`woodTextures.js`)
- `WOOD_MEDIA`: 7 compressed `.webp` wood textures (`atelierBanner`, `workbenchStrip`, `grainWalnut`, `cedar`, `oak`, `maple`, `smoked`) for structural plaques, navigation accents, and form headers.
- `WOOD_PLANKS` + `getWoodPlank(seed)`: Deterministic plank selector rotating across Walnut, Cedar, Oak, Maple, and Smoked Timber by item ID or title seed so every link card, list badge, and QR modal frame displays authentic woodcraft variety with high-contrast dark scrim overlays (`linear-gradient(rgba(28, 17, 10, 0.64), rgba(34, 20, 11, 0.84))`).

## Typography (R-06)
- **Display / Headings**: `Fraunces` (optical serif) for page titles, modal plaques, and link card titles.
- **UI Body & Forms**: `IBM Plex Sans` for labels, controls, descriptions, and navigation.
- **Data / URLs / IDs**: `IBM Plex Mono` strictly for technical values (URLs, `@username` handles, email metadata, item codes, and formatted timestamps).

## Directional Lighting & Atelier Stage System
- **Halaman Masuk Fixture & Stage Mechanics**:
  - **Responsive Lamp Hardware**: Desktop (`md+`) renders an Architectural Offset Brass-Arm Atelier Lamp (`340x420` stage) featuring a G1-continuous swan-neck brass tube, turned walnut grip sleeve, brass ferrules, and stepped walnut-brass plinth with open air beneath the bulb. Mobile (`< md`) switches cleanly to a Suspended Brass Ceiling Canopy and braided pendant cord (`280x220` / `310x230` stage).
  - **Volumetric Light & Grounded Plinth Layers**: Illumination uses a feathered radial gradient combined with optical `mask-image` / `-webkit-mask-image` feathering (`.vaultra-lamp-beam`), strictly forbidding sharp polygonal `clip-path: polygon(...)` cones. The desktop base is anchored by a 3-layer ground system: penumbra floor shadow (`z-0`), warm workbench light pool with horizon glint (`z-[5]`, `.vaultra-lamp-pool`), and tight plinth crease umbra (`z-10`).
  - **Centered-to-Split Stage Choreography**: When unlit, the lamp sits centered on the stage (`md:[transform:translate3d(230px,0,0)] lg:[transform:translate3d(248px,0,0)]`) accompanied by a clear unlit prompt plaque, while the vault cabinet remains `inert` and collapsed on mobile (`hidden md:block md:opacity-0`) so zero ghost space appears. Pulling `PullCord` or tapping the dome shade glides the stage into a balanced two-column split and collapses the prompt plaque cleanly.
  - **Persistent Top Utility Bar**: Kept permanently accessible at `z-30` regardless of whether the vault lamp is lit or unlit, housing `Kembali ke Beranda` and the global audio mute toggle (`Volume2` / `VolumeX`).
- **Directional Specular & Shadow Rules**:
  - **Warm Brass Specular Rim**: Surfaces and dark walnut cabinets facing an active light source carry a directional inner specular edge (`inset 1px 1px 0 rgba(247, 224, 186, 0.24)`) or top crown bevel highlight (`via-[#E2B574]/60`) to simulate real brass-and-varnish reflection.
  - **Walnut-Tinted Elevation Shadows**: Elevation shadows use walnut-tinted umber tones in Light Mode (`hover:shadow-[#26180F]/10`) and deep ambient umber paired with warm brass bloom (`0 0 32px -12px rgba(226, 181, 116, 0.14)`) on illuminated dark cabinets. Never place generic opaque black block drop-shadows over illuminated brass rims, filament lenses, or lit timber edges.

## Two-Tier Motion Architecture & Tailwind CSS v4 Transform Rule
- **Tier 1: Forms, Inputs & Standard Controls (Strict Low-INP)**:
  - Apply `transition-colors duration-100` on `<input>`, `<textarea>`, `<select>`, and utility buttons for instantaneous response (`< 16ms` INP) with zero layout recalculation.
  - Use subtle tactile depression (`active:translate-y-[1px]`) on primary CTAs and restrained elevation (`hover:-translate-y-0.5`, `duration-150` to `duration-200`) on interactive vault cards.
  - Never apply `transition-all` to form controls, and never run decorative endless `animate-pulse`, `animate-ping`, or `animate-bounce` loops.
- **Tier 2: Physical Atelier Widgets & Stage Choreography**:
  - **Direct-DOM Delta-Time Physics**: Interactive physical hardware (`PullCord` and the coupled hinged lamp head via `lampHeadRef`) runs a delta-time normalized (`dt` scaled to `16.6667ms` for 60Hz/120Hz/144Hz parity) damped harmonic spring and pendulum loop using direct DOM/SVG `ref` mutations (`setAttribute` and `el.style.transform`), causing **zero React re-renders** during drag or oscillation.
  - **GPU-Composited Curves**: Stage and lighting transitions animate exclusively `transform` and `opacity` using `cubic-bezier(0.22, 1, 0.36, 1)` for optical illumination (`.vaultra-lamp-beam`, `.vaultra-lamp-pool`) and `cubic-bezier(0.16, 1, 0.3, 1)` for physical stage glides and mobile card reveals (`.vaultra-stage-shift`, `vaultraCardReveal`).
  - **Tailwind CSS v4 Standalone Transform Rule**: Because Tailwind CSS v4 utilities (`translate-x-*`, `scale-*`) compile to standalone CSS `translate` and `scale` properties rather than `transform`, any element paired with custom CSS `transition: transform ...` MUST use explicit arbitrary transform syntax (`[transform:translate3d(...)]`, `[transform:scale3d(...)]`) so properties never conflict and animations stay smoothly composited on the GPU.
  - **Reduced Motion Compliance**: Always honor `@media (prefers-reduced-motion: reduce)` by disabling beam/stage transitions, resetting `will-change: auto`, and showing card reveals immediately (`animation: none; opacity: 1; transform: none`).

## Component Joinery & Spatial Anatomy (Anti-Collision Standards)
- **Cabinet & Modal Framing**:
  - Anchor cabinets and modals with either a top woodcraft crown strip (`h-1` to `h-1.5` with `border-b border-[#E2B574]/40`) or a full walnut header plaque (`WOOD_MEDIA.grainWalnut` / `WOOD_MEDIA.atelierBanner`) with a subtle bottom inlay edge (`h-1.5` on grid cards).
  - Maintain a minimum `inset-3.5` clearance on decorative inner brass hairline frames (`absolute inset-3.5 border border-[#E2B574]/16 rounded-[14px] sm:rounded-[18px] pointer-events-none`) so crown strips, outer borders, and content padding never collide.
  - Use generous interior padding (`p-6 sm:p-8` on standalone cabinets; `p-4 sm:p-6` on scrollable modal bodies with sticky action footers respecting `pb-[max(0.875rem,env(safe-area-inset-bottom))]`).
- **Form Slots & Interactive Controls**:
  - Guarantee a minimum `44x44px` hit area (`min-w-[44px] min-h-[44px]`) on all mobile icon buttons, copy/open actions, password visibility toggles, and modal close controls; size standard text inputs at `min-h-[46px]` and primary submit CTAs at `min-h-[48px]`.
  - Place explicit uppercase tracking labels cleanly above every input (`text-xs font-semibold uppercase tracking-wider mb-1.5`) rather than floating labels.
  - Surface validation feedback via inline `role="alert"` banners and field-level helper captions using semantic Danger/Safe tokens (zero `window.alert`, `window.confirm`, or `window.prompt`). Never trigger network fetches while the user is typing in an input.

## Procedural Audio, Haptics & React 19 SVG Hygiene
- **Single-Source Procedural Audio (`soundHelper.js`)**:
  - All tactile audio (`playSwitchSound`, `playTumblerTick`, `playDrawerGlide`) is synthesized procedurally via the Web Audio API inside `requestAnimationFrame` with zero external MP3/WAV assets, paired with subtle `triggerHaptic` vibration pulses.
  - **Single-Source Trigger Rule**: Low-level interactive primitives (such as `PullCord`) emit pure semantic callbacks (`onToggle`) while the parent state owner invokes `playSwitchSound`, `playTumblerTick`, or `playDrawerGlide` **once** per state change. Never fire audio inside both child pointer handlers and parent toggle callbacks, preventing double-oscillator overlap.
  - Every sound trigger must respect `vaultra_sound_muted` in `localStorage` and stay synchronized through the `vaultra:sound-mute-changed` custom window event.
- **React 19 SVG Hygiene**:
  - Every SVG `<linearGradient>`, `<radialGradient>`, `<mask>`, or `<clipPath>` ID MUST use React `useId()` sanitized via `rawId.replace(/[^a-zA-Z0-9_-]/g, '_')` (e.g., `vaultraBrass_${safeId}`) so colons or special characters never break `url(#id)` references and multiple mounted logos or fixtures never collide or turn transparent.
  - Ban CPU-heavy `<filter>`, `<feDropShadow>`, and `<feGaussianBlur>` primitives inside interactive cards, form modals, and animated SVG hardware; achieve metallic depth with pure vector `<linearGradient>` stops and layered strokes.

## Scalability Blueprints for Future Modules
Upcoming screens (Category & Tag Manager, Admin User Management, Vault Filters, Share Drawers, and Workspace Settings) must adhere to five structural invariants:
1. **Light Parchment & Dark Smoked Walnut Parity**: Every new module must ship with complete token parity across Warm Parchment (`#F7F2EA` / `#FFFDF9` / `#EFE6D8`) and Smoked Walnut (`#160E09` / `#21150E` / `#2B1C13`), maintaining WCAG AA contrast (`>= 4.5:1` text, `>= 3:1` interactive borders). Only `Halaman Masuk` operates as an intentional dark vault stage prior to lamp illumination.
2. **Zero Backdrop Blur on Active Form Surfaces**: Filter popovers, share drawers, tag editors, and admin user modals must use tinted walnut scrim overlays (`bg-[#1F140D]/65 dark:bg-[#0A0503]/78`) with **zero** `backdrop-filter: blur(...)` so typing never forces full-screen GPU re-rasterization.
3. **Warm Hairline Ledger Dividers**: Data-dense views (user management tables, tag directories, permission ledgers, and filtered lists) must separate rows with 1px warm hairline borders (`border-[#DDD0BE]` light / `border-[#432D1F]` dark) instead of nested cards-inside-cards, formatting handles, roles, counts, and timestamps in `IBM Plex Mono`.
4. **Geometry-Matched Skeleton Loaders**: Asynchronous fetches must render calm parchment/walnut skeleton placeholders (`bg-[#EFE6D8]` light / `bg-[#2B1C13]` dark) matching the exact dimensions and border radius of target rows or `ItemCard` frames (`rounded-2xl` with `h-12` header cap in Grid view; `rounded-xl` compact bar in List view) to eliminate layout shift.
5. **5-Second Undo Toasts for Destructive Actions**: Deleting links, revoking user share access, or removing tags must provide a non-blocking 5-second `Toast` with an `Urungkan` action (`duration: 5000`) or an inline confirmation drawer rather than blocking browser dialogs.

## Performance & Accessibility Guardrails
- Zero `.png` or `.jpg` raster files; all 7 wood assets are `.webp` under 65 kB.
- Above-the-fold main canvas uses pure CSS gradient (`.vaultra-canvas`) in both themes for instant LCP (`< 250ms`).
- Zero `transition-all` on `<input>`, `<textarea>`, or `<select>`; zero `backdrop-filter: blur(...)` on active modals or drawers.
- Minimum `44x44px` touch targets on mobile controls; visible `:focus-visible` outline or ring (`2px solid var(--brass)`) in both light and dark modes.
- Zero em dashes, zero decorative emojis, zero fake metrics, zero dead controls.
