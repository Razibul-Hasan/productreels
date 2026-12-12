# Admin UX fixes (1.1.7) — short design

## Intent
Fewer lost-work moments, silent failures and dead ends for a non-technical
store owner going install → reel → widget → placed → stats. No visual
redesign. Source: code walkthrough of admin/src (no browser available).

## Goals (approved: Tier 1 + Tier 2, banner hidden during guide)
Tier 1
1. Reel sheet gets the app's unsaved-changes guard (router gate + beforeunload).
2. Widget with no reels: warning in Place step and on save, with "Choose reels".
3. Widget load failure: full-panel error (Try again / Back to widgets); don't
   treat the id as saved until load succeeds.
4. Upload size: boot data carries wp_max_upload_size(); drop hint shows the
   limit; oversized files rejected up front; HTTP 413 mapped to "too large".
5. Link check request failures reported as "couldn't check", not as a bad link.

Tier 2
6. "Select videos" button (hidden file input) in the source drop zone.
7. Button form: Campaign optional (defaults server-safe); CSS class under an
   "Advanced" disclosure.
8. Product picker, no products: "Add a button instead" + link to add product.
9. Widgets list: views/clicks cells link to the widget's Statistics.
10. Statistics default range: last 30 days (widget-scoped). (Claude's call,
    user did not choose between the two options.)
11. Statistics: ignore stale responses when the range changes quickly.
12. Error toasts stay until dismissed.
13. Create-widget name help no longer says "Only you see this."
14. New widget drafts always open on the Reels step.
+ PromoBanner hidden while the first-run guide shows.

## Non-goals / anti-goals
- No changes to LookStep.js / PlayerStep.js (author's in-progress work).
- No restyling, no new screens, no Tier 3 items.
- Don't change saved data shapes; campaign must still save as a string the
  server accepts.

## Approaches
Considered: (a) contained per-screen fixes using existing pieces
(useUnsavedChanges, Notice, Toast action/sticky, boot data); (b) a shared
error/feedback layer refactor first. Chose (a): smaller diff on a release
branch, reuses what exists.

## Left to the builder
Exact copy wording (keep the existing voice), where the no-reels warning sits
inside PlaceStep, campaign default value (check what the server validates).
