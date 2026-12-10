# Vaultra Design System (Woodcraft Atelier)

## Design Read
Reading this as: Personal Woodcraft Link Vault and Quick-Capture web app ("Vaultra") for individual daily archiving of web links, Google Drive folders, and fast text notes, styled in **Architectural Woodcraft + Multi-Color Jewel Accents** (Warm Honey Oak & Linen + Burnished Copper + Muted Slate in Light Mode; Smoked Charcoal-Timber + Oiled Walnut + Warm Brass + Steel Blue & Forest Sage in Dark Mode), dial **ENERGY 2 / RHYTHM 2 / MOTION 1**.

## Three Dials
- **ENERGY: 2 (Balanced)**: Authentic, seamless hardwood textures (Honey Oak in Light Mode, Oiled Smoked Walnut in Dark Mode) frame architectural touchpoints (workspace backdrop, `PageHeader`, `Sidebar` brand plaque, `2px` `Navbar` cedar trim, `4px` inset hardwood card dowels, and wood-framed QR mounts) while clean surfaces and muted multi-color accents keep scanning effortless.
- **RHYTHM: 2 (Consistent with intentional breaks)**:
  - **Beranda Brankas (Link Vault)**: Seamless woodcraft `PageHeader` (Honey Oak light / Oiled Walnut dark, zero vertical splice seam), fast client-side search bar + tonal visibility/Grid-List controls, and elevated link cards with `4px` inset deterministic hardwood dowels, semantic color-coded domain icons, recessed URL troughs, tonal Steel-Blue open actions, and Terracotta-Rose `Privat` badges.
  - **Catatan Link**: Dedicated editorial workbench layout with single-line capture rail (1 input + 1-tap Tempel + `+` CTA) above a chronologically grouped ledger (Hari Ini, Kemarin, Sebelumnya), 1-click "Ke Brankas" promotion, and 5-second Undo toast.
  - **Halaman Masuk**: Dedicated dark smoked-walnut atelier stage featuring the symmetric standing `AtelierLamp` (desktop) and suspended pendant (mobile) with 120Hz `PullCord` physics, conic-gradient volumetric beam (zero horizontal box seam), and 3-layer grounded contact shadow.
- **MOTION: 1 (Hover and crisp state transitions only)**: Instant `duration-100` color transitions on inputs and controls, tactile `active:translate-y-[1px]` press feedback, subtle lift on interactive cards, GPU-composited stage and spring physics reserved strictly for physical atelier hardware, and zero endless pulse/ping/bounce loops.

## Verified Palette (Architectural Woodcraft + Multi-Color Accents)

### Light Mode (Warm Honey Oak & Linen)
- **4-Step Surface Ladder**: Canvas `#F3EEE6` (`--canvas`) + Honey Oak backdrop (`opacity-76`/`80`, light warm veil `0.18..0.36`), Chrome Sidebar/Footer `#EFE8DC`, Navbar `#F7F2EA`, Elevated Card/Input `#FFFDF9` (`--surface`), Recessed URL Trough `#F3ECE2` (`--surface-warm`)
- **Typography Ink**: Primary `#1E1713`, Secondary `#5B4B3E`, Subtle Caption `#746457`
- **Borders**: Hairline `#DFD3C3` (`--border-hairline`), Control `#C5B49F` (`--border-control`)
- **Multi-Accent Hierarchy**:
  - Primary CTA (strictly `+ Tambah Tautan` & form submit): Burnished Copper `#9B5B22` (hover `#844B1A`, `#FFFFFF` text)
  - Active Nav/Filter Tonal Pill: `#E6D8C5` fill, `#5C3410` text, `#C9A882` border
  - Secondary Cool Accent (URLs & tonal Open Link button): Muted Slate Blue `#345C84` on `#E7EFF7` (`#C4D6E8` border)
- **Semantic Badges & Domain Tints**:
  - Drive / Warm Amber: `#A8651E` on `#F5EAD9` (`#E4CEAE` border)
  - Docs / Code / Web: `#345C84` on `#E7EFF7` (`#C8D9EA` border)
  - Sheets / Safe / Publik: Forest Sage `#1F5E3F` on `#E5F2EB` (`#BEDDCB` border)
  - Privat / Slides / Media: Soft Terracotta-Rose `#9A422B` on `#F8EAE6` (`#E4BFB4` border)
  - Notes / Project: Muted Indigo-Plum `#584B82` on `#ECEAF5` (`#D3CEE6` border)
  - Danger: `#9B2226` on `#FDF2F2`

### Dark Mode (Smoked Charcoal-Timber & Warm Brass)
- **4-Step Surface Ladder**: Canvas `#110E0C` (`--canvas`) + Smoked Walnut backdrop (`opacity-75`/`78`, warm espresso vignette `0.28..0.66`), Chrome Sidebar/Navbar/Footer `#171311`, Elevated Card/Input `#201B18` (`--surface`, with `inset 0 1px 0 rgba(242,212,166,0.12)` warm specular rim & grounded drop shadow), Hover/Tonal `#29231F` (`--surface-warm`), Recessed URL Trough `#14110F`
- **Typography Ink**: Primary `#F4F1EC`, Secondary `#C4B9AE`, Subtle Caption `#968B81`
- **Whisper Borders**: Hairline `#332B25` (`--border-hairline`), Control `#463B33` (`--border-control`)
- **Multi-Accent Hierarchy**:
  - Primary CTA (strictly `+ Tambah Tautan` & form submit): Warm Brass `#E2B574` (hover `#ECC68E`, `#14110F` ink)
  - Active Nav/Filter Tonal Pill: `#27211C` / `#29231F` fill, `#F4F1EC` text, `#E2B574`/45 border
  - Secondary Cool Accent (URLs & tonal Open Link button): Muted Steel Blue `#7AA7D4` on `#1A2532` (`#2E435A` border)
- **Semantic Badges & Domain Tints**:
  - Drive / Warm Amber: `#E2B574` on `#2B2318` (`#4A3A24` border)
  - Docs / Code / Web: `#7AA7D4` on `#1A2532` (`#2E435A` border)
  - Sheets / Safe / Publik: Forest Sage `#6CC496` on `#152B21` (`#27523D` border)
  - Privat / Slides / Media: Soft Terracotta-Rose `#E59A84` on `#2D1D19` (`#5C362C` border)
  - Notes / Project: Muted Indigo-Plum `#A69AD4` on `#221F30` (`#3C3654` border)
  - Danger: `#F29B9B` on `#361719` (`#7A2E33` border)

## Hardwood Grain & Ambient Backdrop System (`woodTextures.js`)
- `WOOD_MEDIA`: Compressed `.webp` assets all under `65 kB`, including seamless horizontal banner planks (`honeyOakBanner` `49.3 kB`, `walnutSeamlessBanner` `30.5 kB`) for `PageHeader`, `Sidebar` brand plaque, `ItemModal`, and `EmptyState`, plus dual-mode workspace backdrops (`dashboardWalnut`, `archiveStudy` for Dark Mode; `lightDashboard`, `lightArchive` for Light Mode).
- `WOOD_PLANKS` + `getWoodPlank(seed)`: Deterministic plank selector rotating across Walnut, Cedar, Oak, Maple, and Smoked Timber for the `4px` inset vertical hardwood dowel on `ItemCard` (grid), `w-1.5` left spine (list), and the signature wood-framed QR mount in `ItemDetailModal`.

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
