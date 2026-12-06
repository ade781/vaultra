# Vaultra Design System (Woodcraft Atelier)

## Design Read
Reading this as: Personal woodcraft link, compartment, and quick-capture web app ("Vaultra") for individual daily archiving, in a warm artisanal walnut-and-parchment joinery style, dial **ENERGY 2 / RHYTHM 2 / MOTION 1**.

## Three Dials
- **ENERGY: 2 (Balanced)**: Tactile hardwood planks (smoked walnut, honey teak, cedar, oak) frame key headers and cabinet caps against warm handmade parchment workspaces, avoiding both sterile flat white and noisy neon effects.
- **RHYTHM: 2 (Consistent with intentional breaks)**:
  - **Beranda Brankas**: Asymmetric woodcraft hero strip, single fast search bar, conditional urgent alert bar, and structured compartment grid with varied internal layouts per item type.
  - **Catatan Link**: Dedicated editorial workbench layout: single-line capture rail (one input + `+` button) above a chronological ledger list rather than a repeated card grid.
  - **Halaman Masuk**: Signature hanging lamp with pull cord alongside a smoked-walnut vault panel.
- **MOTION: 1 (Hover and crisp state transitions only)**: Instant `duration-100` color transitions on inputs and controls, subtle lift on interactive cards, and zero endless pulse/ping/bounce loops.

## Verified Palette (WCAG AA Checked via `contrast-check.py`)
Limit: 2 core brand neutrals/woods + 1 brass accent (semantic colors reserved strictly for status feedback).

| Role | Token | Hex | Verified Contrast |
|---|---|---|---|
| Canvas (Parchment) | `--canvas` | `#F7F2EA` | Base surface |
| Card / Sheet (Paper) | `--surface` | `#FFFDF9` | Elevated surface |
| Secondary Surface | `--surface-warm` | `#EFE6D8` | Grouped fields |
| Primary Brand Wood | `--walnut` | `#26180F` | `#FAF4EA` text = 15.73:1 (PASS) |
| Deep Wood Accent | `--oak` | `#472D1C` | `#FAF4EA` text > 10:1 (PASS) |
| Primary Ink | `--ink` | `#1F140D` | On `#F7F2EA` = 16.19:1, on `#FFFDF9` = 17.76:1 (PASS) |
| Secondary Ink | `--ink-muted` | `#5A4332` | On `#F7F2EA` = 8.25:1, on `#FFFDF9` = 9.05:1 (PASS) |
| Subtle Caption Ink | `--ink-subtle` | `#6D533E` | On `#F7F2EA` = 6.37:1, on `#FFFDF9` = 6.99:1 (PASS) |
| Interactive Border | `--border-control` | `#8E7458` | On `#FFFDF9` = 4.32:1, on `#F7F2EA` = 3.93:1 (PASS >= 3:1) |
| Subtle Hairline Border | `--border-hairline` | `#DDD0BE` | Structural dividers |
| Deliberate Accent (Brass) | `--brass` | `#8C5A1E` | `#FFFFFF` text = 5.84:1 (PASS); `#7A4E1D` on paper = 7.04:1 |
| Warm Brass Highlight | `--brass-light` | `#E2B574` | `#1F140D` ink = 9.53:1 (PASS); `#F3DEC0` on walnut = 13.13:1 |
| Semantic Error / Expired | `--danger` | `#9B2226` | On `#FDF2F2` = 7.23:1 (PASS) |
| Semantic Safe / Public | `--safe` | `#1B5E38` | On `#EEF7F1` = 7.10:1 (PASS) |
| Semantic Warning | `--warn` | `#8A4B08` | On `#FEF6E6` = 6.32:1 (PASS) |

## Typography (R-06)
- **Display / Headings**: `Fraunces` (optical serif) selected because Vaultra models a handcrafted wooden filing cabinet and ledger rather than a generic SaaS dashboard.
- **UI Body & Forms**: `IBM Plex Sans` selected for crisp legibility at 12px to 16px across long lists, forms, and Indonesian labels.
- **Data / URLs / IDs**: `IBM Plex Mono` strictly for URLs, card last-4 digits, NIK/document numbers, usernames, and dates. Never used for decorative headings.

## Woodcraft Media Standard (WebP Only)
- Zero `.png` or `.jpg` raster files in `client/src/assets/` or `client/public/`.
- All wood textures and bespoke studio woodcraft images are encoded as `.webp` under 65 kB each.
- Above-the-fold page canvas uses pure CSS warm parchment gradient for instant LCP (< 250ms).

## Performance & Accessibility Guardrails
- Zero `transition-all` on `<input>` or `<textarea>` (use `transition-colors duration-100`).
- Zero `backdrop-filter: blur(...)` on active modal overlays containing form inputs.
- Minimum 44x44px touch targets on mobile interactive controls.
- Visible `:focus-visible` brass outline (`#8C5A1E` on light, `#E2B574` on dark) on every focusable control.
- Zero em dashes, zero decorative emojis, zero fake metrics, zero dead controls.
