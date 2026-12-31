# Admin rebuilt with WordPress components (1.2.0), design

## Intent
Same screens, order, names and colours as 1.1.8, built from WordPress's own
React components instead of our 3,800 lines of admin CSS. Easier for a
beginner, a believable live preview, and right at every size from 1920 to
360 px. The approved picture of every screen, option and state is the
"ProductReels redesign" canvas, round 5.

## Goals
- Every screen, dialog, option and state of 1.1.8 keeps working.
- No admin stylesheet of ours, no `style=`, no `className=` in admin/src.
  Colours and corners come from one `ThemeProvider`.
- The preview shows the real storefront code on a desktop, tablet or phone
  screen, "On the page" or "When tapped".
- Requires WordPress 7.1 (decided by the owner, 2026-12-25). 1.1.8 stays for
  older sites.

## Non-goals
- No change to saved data, REST routes, shortcodes, the block, Elementor or
  WPBakery elements, or anything a shopper sees.

## Approaches considered
1. Bundle `@wordpress/ui` + `dataviews` + `icons`; take everything else from
   core. **Chosen.** Checked: ui 0.29.1 and dataviews 22.3.1 need nothing that
   core 7.1.5 or 7.2 lacks, and every newer design token has a fallback.
2. Use only `wp.components`. No bundle growth, but no Dialog, Menu, Notice or
   EmptyState in this style, so the approved design could not be matched.
3. Bundle the 7.1-era ui (0.18.1). Lacks Menu, Meter, Progress and Item.

## The preview
The stage holds an iframe laid out at the device's real width and scaled down.
Inside it a small `preview` bundle renders the shared WidgetRenderer and
Player with the storefront's own stylesheet. The real media queries, fixed
popups and full-screen player then behave as they do for a shopper, and
wp-admin's CSS can't leak in. Around the widget sits a simple shop page with
the site's name and its own newest products.
