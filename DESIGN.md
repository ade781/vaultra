# Vaultra Design System (Woodcraft Atelier)

## Design Read
Reading this as: Personal woodcraft Link Vault and Quick-Capture web app ("Vaultra") for individual daily archiving of web links, Google Drive folders, and fast text notes, in a warm artisanal walnut-and-parchment joinery style with full Light Parchment and Dark Walnut modes, dial **ENERGY 2 / RHYTHM 2 / MOTION 1**.

## Three Dials
- **ENERGY: 2 (Balanced)**: Tactile hardwood planks frame key headers, QR mounts, and link card caps against warm parchment (light) or smoked walnut (dark) workspaces.
- **RHYTHM: 2 (Consistent with intentional breaks)**:
  - **Beranda Brankas (Link Vault)**: Asymmetric woodcraft hero strip, fast client-side search bar + Grid/List toggle, and deterministic hardwood-capped link cards with 1-click Salin/Buka actions, Publik/Privat sharing badges, and wood-framed QR detail modal.
  - **Catatan Link**: Dedicated editorial workbench layout with single-line capture rail (1 input + 1-tap Tempel + `+` button) above a chronologically grouped ledger (Hari Ini, Kemarin, Sebelumnya) and 5-second Undo toast.
  - **Halaman Masuk**: Signature hanging lamp with pull cord, clear unlit prompt, and smoked-walnut vault panel.
- **MOTION: 1 (Hover and crisp state transitions only)**: Instant `duration-100` color transitions on inputs and controls, subtle lift on interactive cards, and zero endless pulse/ping/bounce loops.

## Verified Palette (WCAG AA Checked via `contrast-check.py`)

### Light Mode (Warm Parchment)
- Canvas `#F7F2EA`, Surface `#FFFDF9`, Inset `#EFE6D8`
- Primary Ink `#1F140D` (16.19:1 on canvas, 17.76:1 on surface)
- Secondary Ink `#5A4332` (8.25:1 on canvas, 9.05:1 on surface)
- Subtle Caption `#6D533E` (6.37:1 on canvas, 6.99:1 on surface)
- Interactive Border `#8E7458` (4.32:1 on surface, 3.93:1 on canvas)
- Brass Accent `#8C5A1E` (`#FFFFFF` text = 5.84:1; `#7A4E1D` on surface = 7.04:1)
- Semantic Badges: Danger `#9B2226` on `#FDF2F2` (7.23:1), Safe `#1B5E38` on `#EEF7F1` (7.10:1), Warning `#8A4B08` on `#FEF6E6` (6.32:1)

### Dark Mode (Smoked Walnut)
- Canvas `#160E09`, Surface `#21150E`, Inset `#2B1C13`
- Primary Ink `#F5EDE0` (16.42:1 on canvas, 15.34:1 on surface)
- Secondary Ink `#D6C3AE` (11.15:1 on canvas, 10.42:1 on surface, 9.60:1 on inset)
- Subtle Caption `#BBA289` (7.33:1 on surface)
- Interactive Border `#9E8264` (4.56:1 on inset) / `#8E7256` (3.98:1 on surface)
- Brass Accent `#E2B574` (9.42:1 on surface, 10.08:1 on canvas; `#160E09` ink on `#E2B574` CTA = 10.08:1)
- Semantic Badges: Danger `#F8B4B4` on `#3B1517` (9.33:1), Safe `#A7F3D0` on `#123222` (10.88:1), Warning `#FDE68A` on `#3A2609` (11.54:1)

## Hardwood Grain System (`woodTextures.js`)
- `WOOD_MEDIA`: 7 compressed `.webp` wood textures (`atelierBanner`, `workbenchStrip`, `grainWalnut`, `cedar`, `oak`, `maple`, `smoked`) for structural plaques, navigation accents, and form headers.
- `WOOD_PLANKS` + `getWoodPlank(seed)`: Deterministic plank selector rotating across Walnut, Cedar, Oak, Maple, and Smoked Timber by item ID or title seed so every link card, list badge, and QR modal frame displays authentic woodcraft variety with high-contrast dark scrim overlays.

## Typography (R-06)
- **Display / Headings**: `Fraunces` (optical serif)
- **UI Body & Forms**: `IBM Plex Sans`
- **Data / URLs / IDs**: `IBM Plex Mono` strictly for technical values

## Performance & Accessibility Guardrails
- Zero `.png` or `.jpg` raster files; all 7 wood assets are `.webp` under 65 kB.
- Above-the-fold main canvas uses pure CSS gradient (`.vaultra-canvas`) in both themes for instant LCP (< 250ms).
- Zero `transition-all` on `<input>`, `<textarea>`, or `<select>`; zero `backdrop-filter: blur(...)` on active modals.
- Minimum 44x44px touch targets on mobile controls; visible `:focus-visible` outline or ring in both light and dark modes.
- Zero em dashes, zero decorative emojis, zero fake metrics, zero dead controls.
