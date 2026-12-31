# Admin rebuilt with WordPress components: plan

> Executed natively in one session; one task at a time, each checked on
> WordPress 7.1.5 and 7.2.

**Goal:** Ship the approved round 5 design as the plugin's real admin.
**Architecture:** Keep `api/`, `hooks/`, `media.js`, `format.js` and the other
logic modules as they are. Replace `components/pr/*`, `screens/*` and
`styles/*` with `ui/*` (building blocks) and new `screens/*` made only of
WordPress components. The live preview becomes its own bundle in an iframe.
**Tech stack:** @wordpress/ui 0.29.1, dataviews 22.3.1, icons 21.2.1 (bundled);
components, theme, compose, element, i18n, a11y, api-fetch (from core);
@dnd-kit as today.
**Spec:** ../specs/2026-12-25-admin-wordpress-components-design.md

## Global constraints
- `Requires at least: 7.1`, version 1.2.0. PHP 7.4.
- No `style=`, `className=`, `.scss` or `.css` of ours in `admin/src`.
- Saved data, REST routes, option keys and slider ranges don't change.
- Every string through `__()` / `_n()` / `sprintf()`, domain `productreels`,
  keeping the 1.1.8 wording where the meaning is the same.
- No commits in the owner's repository unless asked.

## Review focus
1. Reel dialog open over the editor, both unsaved: closing one keeps the
   other's guard. (Task 4, 6)
2. Stored values outside a slider's range, or colours with alpha, open and
   save unchanged. (Task 6)
3. A widget with 0 reels, "Current product's reels", or a deleted widget
   opened from a bookmark. (Task 6)
4. WooCommerce off: no product picker, orders, revenue or product pages, and
   no errors. (Tasks 3 to 6)
5. WordPress older than 7.1: a clear notice, never a blank screen; the
   storefront keeps working. (Task 2)

## Tasks
- [ ] 1. Test sites: 7.1.5 and 7.2, WooCommerce, demo reels and widgets, and
      a baseline of what 1.1.8 saves for each setting.
- [ ] 2. Base: packages, webpack entries, PHP (styles, boot data, old-version
      notice), `ui/` blocks, app shell, toasts, confirm dialogs, Settings.
- [ ] 3. Widgets: list, sort, search, menu, top reels, guide, offer, Create.
- [ ] 4. Reels: grid, list, filters, bulk delete, reel dialog (videos, links,
      upload progress, cover picker, products, buttons).
- [ ] 5. Statistics: ranges, chart, tables, empty and error states.
- [ ] 6. Widget editor: seven steps, preview bundle, player, save, discard,
      duplicate, delete, rename, leave guard, Ctrl+S.
- [ ] 7. Clean up: old components, styles, fonts and notices; readme, POT;
      lint, unit tests, PHP checks, click tests and every size on both sites.
- [ ] 8. Move into the plugin folder and build there.
