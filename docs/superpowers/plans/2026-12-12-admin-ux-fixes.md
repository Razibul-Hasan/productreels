# Admin UX fixes (1.1.7) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the Tier 1 + Tier 2 admin friction points (lost work, silent failures, dead ends) without restyling.

**Architecture:** Contained per-screen fixes in `admin/src`, reusing existing pieces (unsaved guard, `EmptyState`, `Notice`, toasts, boot data). Pure logic that decides behaviour goes into small modules with Jest tests; UI wiring is checked by lint, build and a manual pass.

**Tech Stack:** React via `@wordpress/element`, `@wordpress/i18n`, `@wordpress/scripts` (build, lint, Jest via `test-unit-js`), PHP for the boot payload.

**Spec:** `docs/superpowers/specs/2026-12-12-admin-ux-fixes-design.md`

## Global Constraints

- Do not edit `admin/src/screens/editor/LookStep.js` or `PlayerStep.js` (author's in-progress work).
- No visual redesign: reuse existing components and classes; new CSS only where a new element needs it, in the matching `admin/src/styles/_pr-*.scss`.
- All user-facing strings through `__()` / `_n()` / `sprintf()` with text domain `'productreels'`, matching the existing plain, second-person voice.
- Don't change saved data shapes or REST routes.
- JS tests live in `tests/js/` (outside the package.json `files` whitelist, so they never ship). Run with `npm run test:js`.
- No git commits unless the user asks: the branch carries the author's uncommitted work.
- Paths below are relative to the plugin root.

## Review Focus

1. Reel sheet opened **inside the widget editor**, both with unsaved changes: closing the sheet must not clear the editor's unsaved state (shared guard slot today).
2. Widget whose reels come **from the product** (`styles.reelSource === 'product'`) with no picked reels: valid, must NOT get the "no reels" warning.
3. Mixed drop of files: a non-video, an oversized video and a good one: each reported correctly, the good one still uploads.
4. Link check where some links fail by network and others are genuinely wrong: network wording wins (user shouldn't fix good links).
5. Statistics opened, range switched quickly, then the widget deleted/failing: last selected range's result (or error) is what shows.

Tests for 1, 3, 4 are in Tasks 1, 3, 4; 2 and 5 are pinned by pure helpers in Tasks 2 and 8.

---

### Task 1: Test harness + multi-source unsaved guard + reel sheet guard

**Files:**
- Modify: `package.json` (add `"test:js": "wp-scripts test-unit-js tests/js"`)
- Create: `admin/src/hooks/unsaved-registry.js`
- Modify: `admin/src/hooks/use-unsaved-guard.js`, `admin/src/App.js`, `admin/src/screens/ReelEditor.js`
- Test: `tests/js/unsaved-registry.test.js`

**Interfaces:**
- Produces: `mergeUnsaved( entries: Map<string,{dirty:boolean,label:string}> ) => { dirty: boolean, label: string }` — dirty if any entry is dirty; label of the most recently *set* dirty entry (Map order; callers re-insert on update).
- Produces: context `setDirty( key: string, dirty: boolean, label?: string )`. `useUnsavedChanges( dirty, label )` keeps its public signature; it creates a stable key per hook instance (`useRef` + counter) and on unmount sets that key clean.

- [ ] **Step 1: Write the failing test** `tests/js/unsaved-registry.test.js`:
  - empty map → `{ dirty: false, label: '' }`
  - `a` dirty "Homepage", `b` clean → `{ dirty: true, label: 'Homepage' }`
  - `a` dirty "Homepage", then `b` dirty "Summer reel" → label `'Summer reel'`
  - same, then `b` set clean → `{ dirty: true, label: 'Homepage' }` (Review Focus 1)
- [ ] **Step 2:** `npm run test:js` → FAIL (module not found).
- [ ] **Step 3:** Implement `mergeUnsaved` in `admin/src/hooks/unsaved-registry.js` (only `@wordpress/i18n`-free plain JS). In `App.js` keep a `useRef( new Map() )`; `setDirty( key, value, label )` deletes then re-sets the key when dirty, deletes when clean, then sets `dirty.current` and `unsaved` state from `mergeUnsaved`. `leave()` clears the map.
- [ ] **Step 4:** In `ReelEditor.js` call `useUnsavedChanges( dirty, title.trim() || __( 'this reel', 'productreels' ) )` using its existing `dirty` value; after a successful save call the returned clear function before `onSaved`.
- [ ] **Step 5:** `npm run test:js` → PASS; `npm run lint:js` → no new errors.

### Task 2: Widget editor — load failure, no-reels warning, draft step, name help

**Files:**
- Create: `admin/src/screens/editor/reel-check.js`
- Modify: `admin/src/screens/WidgetEditor.js`, `admin/src/screens/editor/PlaceStep.js`, `admin/src/screens/CreateWidget.js`
- Test: `tests/js/reel-check.test.js`

**Interfaces:**
- Produces: `showsNothing( styles: Object, attached: Array ) => boolean` — `attached.length === 0 && styles.reelSource !== 'product'`.
- PlaceStep gets two new props: `noReels: boolean`, `onChooseReels: () => void`.

- [ ] **Step 1: Failing test** `tests/js/reel-check.test.js`: `showsNothing({reelSource:'chosen'},[])` → true; `showsNothing({},[])` → true; `showsNothing({reelSource:'product'},[])` → false (Review Focus 2); `showsNothing({},[{id:1}])` → false.
- [ ] **Step 2:** Run → FAIL. **Step 3:** implement. **Step 4:** Run → PASS.
- [ ] **Step 5: Load failure.** Add `loadError` state; the `.catch` in the load effect sets it (drop the toast). Initialise `savedId` to `0` for an existing widget too and let `adopt()` set it, so the header chip/menu and Place step don't appear for an unloaded id. While `loadError`, render in place of the studio body an `EmptyState` (icon `alert`, title "Couldn't open this widget", description `loadError.message`, actions: "Try again" re-runs the load — extract the effect body into a `load` callback — and "Back to widgets" → `navigate( '#/widgets' )`). The unsaved guard must not report dirty while `loadError` (fold into `dirty`).
  - Note: `dirty` includes `! savedId`; with `savedId` now 0 during load, also require `! loading` for that term so a loading existing widget isn't "unsaved".
- [ ] **Step 6: No-reels warning.** Pass `noReels={ showsNothing( styles, attached ) }` and `onChooseReels` (sets step `'reels'`, opens panel) to PlaceStep; at the top of both PlaceStep branches render a warning `Notice` "This widget has no reels yet, so it won't show on your store." with a "Choose reels" button. In `save()`, when `showsNothing(...)`, use the warning wording in the success toast with action "Choose reels" instead of "Place it".
- [ ] **Step 7: Draft step.** In `CreateWidget.js` `submit`, call `rememberStep( 'draft', 'reels' )` (import from `./editor/step-memory`) before navigating.
- [ ] **Step 8: Name help.** Change the Widget name help to `'Shown above the reels only if you turn on the heading.'`.
- [ ] **Step 9:** `npm run test:js` PASS, `npm run lint:js` clean.

### Task 3: Upload size limit + "Select videos" button

**Files:**
- Modify: `admin/class-productreels-admin.php` (`bootstrap()`: add `'maxUploadSize' => (int) wp_max_upload_size()` and `'newProductUrl'` — see Task 5)
- Create: `admin/src/upload-limit.js`
- Modify: `admin/src/media.js` (`uploadMedia` reject branch), `admin/src/screens/ReelEditor.js` (`uploadFiles`), `admin/src/components/pr/SourcePicker.js`
- Test: `tests/js/upload-limit.test.js`

**Interfaces:**
- Produces: `splitBySize( files: Array<{name,size}>, max: number ) => { fits: File[], tooBig: string[] }` — `max <= 0` means no limit.
- Produces: `tooBigMessage( names: string[], maxLabel: string ) => string` — `''` for none; one name: `“%1$s” is larger than the %2$s upload limit.`; several: `_n('%1$s video is larger than the %2$s upload limit and was not added.', ...)`.
- Produces: `uploadFailureMessage( status: number, serverMessage?: string ) => string` — 413 → `'This video is larger than your server accepts. Ask your host to raise the upload limit, or upload a smaller file.'`; else `serverMessage` or the existing "The upload failed. Please try again."
- SourcePicker gets prop `maxUploadLabel: string` (formatted via existing `formatSize` in `media.js`; empty when no limit).

- [ ] **Step 1: Failing tests:** `splitBySize` with max 100 and sizes 50/100/101 → fits 50 & 100, tooBig the 101 name; max 0 → all fit. `tooBigMessage([],'64 MB')` → `''`; one name contains the name and `64 MB`. `uploadFailureMessage(413,'x')` contains `larger than your server accepts`; `(500,'Disk full')` → `'Disk full'`; `(500)` → generic.
- [ ] **Step 2:** Run → FAIL. **Step 3:** implement in `upload-limit.js` (imports `@wordpress/i18n` only). **Step 4:** Run → PASS.
- [ ] **Step 5: Wire it.** `uploadMedia` reject uses `uploadFailureMessage( request.status, data?.message )`. In `uploadFiles`, after the type filter run `splitBySize( allowed, boot.maxUploadSize )`; join `refusedMessage(...)` and `tooBigMessage(...)` with a space for `setUploadError` (Review Focus 3); upload only `fits`.
- [ ] **Step 6: Drop zone.** Append to the hint, when `maxUploadLabel`: ` Up to %s each.`. Add a primary `Button` "Select videos" (icon `upload`) before "Choose from Media Library", which clicks a hidden `<input type="file" accept="video/*" multiple>`; its `onChange` calls `onDropFiles( event.target.files )` then resets `event.target.value = ''`.
- [ ] **Step 7:** `npm run test:js`, `npm run lint:js`, `npm run lint:php` → clean.

### Task 4: Link check failures are not "wrong link"

**Files:**
- Modify: `admin/src/screens/ReelEditor.js` (`addLinks`), `admin/src/components/pr/SourcePicker.js` (`check` handler)
- Create: `admin/src/link-results.js`
- Test: `tests/js/link-results.test.js`

**Interfaces:**
- Produces: `sortLinkResults( rows: Array<{ok?:object}|{refused:true}|{failed:true}> ) => { refused: number[], failed: boolean }`.
- `onAddLinks( source, urls )` now resolves to `{ refused: number[], failed: boolean }` (was `number[]`). `addLinks` maps provider-mismatch → `{refused:true}`, caught request error → `{failed:true}`, success → row; adds files only when `refused.length === 0 && ! failed`.

- [ ] **Step 1: Failing test:** all ok → `{refused:[],failed:false}`; rows [ok, refused, failed] → `{refused:[1],failed:true}`.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** In SourcePicker, when `failed` show `__( "Couldn't check the links. Check your connection and try again.", 'productreels' )` (takes precedence over line errors — Review Focus 4); else existing `linkError` for `refused`; clear text only when both empty.

### Task 5: Button form and empty product store

**Files:**
- Modify: `admin/src/components/pr/LinkForm.js`, `admin/src/components/pr/ProductPicker.js`, `admin/src/screens/ReelEditor.js`, `admin/class-productreels-admin.php`
- Test: `tests/js/link-form.test.js`

**Interfaces:**
- `validateLink( draft )` no longer returns `campaignName`.
- ProductPicker new optional props: `onUseButton?: () => void`, `newProductUrl?: string`.
- Boot: `'newProductUrl' => current_user_can( 'edit_products' ) ? esc_url_raw( admin_url( 'post-new.php?post_type=product' ) ) : ''` (only meaningful with WooCommerce; empty string otherwise).

- [ ] **Step 1: Failing test:** `validateLink({buttonText:'Shop now',buttonUrl:'https://x.test',campaignName:'',openInNewTab:true,customClass:''})` → `{}`. (Mock nothing: LinkForm imports `./Fields`; if that pulls `@wordpress/element`/`@shared`, move `linkDraft`/`validateLink` into `admin/src/components/pr/link-draft.js` and re-export from LinkForm.)
- [ ] **Step 2–4:** FAIL → remove the campaign rule, label "Campaign" gets placeholder `optional` and help "Groups this button's clicks in Statistics." → PASS. Update the file header comment.
- [ ] **Step 5:** Wrap the CSS class field in a native `<details className="pr-advanced"><summary>Advanced</summary>…</details>`, open by default when `draft.customClass` is set.
- [ ] **Step 6:** ProductPicker empty-store branch (no `term`): below the text, a row with "Add a product" link button (`href=newProductUrl`, `target="_blank"`) when set, and "Add a button instead" calling `onUseButton` when given. ReelEditor passes `onUseButton` = close the picker then `openButton()`.
- [ ] **Step 7:** tests, lint JS/PHP clean.

### Task 6: Error toasts stay until dismissed

**Files:** Modify `admin/src/components/pr/Toast.js`; Create `admin/src/components/pr/toast-rules.js`; Test `tests/js/toast-rules.test.js`

**Interfaces:** `autoDismisses( variant: string ) => boolean` — false for `'loading'` and `'error'`.

- [ ] **Step 1–4:** test (`success`→true, `error`→false, `loading`→false), FAIL, implement, PASS.
- [ ] **Step 5:** Use `autoDismisses` in `push` and in the `release` re-schedule filter. Error toasts without their own `action` get `action: { label: __( 'Dismiss', 'productreels' ) }` (onClick optional — the wrapper already dismisses). Update header comment ("five seconds each" → except errors).

### Task 7: Widgets list — stats links, banner during guide

**Files:** Modify `admin/src/screens/WidgetsList.js`, `admin/src/styles/_pr-widgets.scss` (link colour inheritance only if needed)

- [ ] **Step 1:** Views, Clicks and Rate cells wrap their value in `<a href={ \`#/widgets/${ widget.id }/stats\` } className="pr-numlink">` with `aria-label` "Statistics for %s" (widget name) on the views link only; others `tabIndex={-1}` to avoid three tab stops per row.
- [ ] **Step 2:** Render `<PromoBanner />` only when `! showGuide`.
- [ ] **Step 3:** lint clean.

### Task 8: Statistics — 30-day default, stale responses ignored

**Files:** Modify `admin/src/screens/Statistics.js`; Create `admin/src/screens/stats/latest.js`; Test `tests/js/latest.test.js`

**Interfaces:** `latestOnly() => ( promise ) => Promise` — returns a wrapper; a wrapped promise resolves/rejects only if no later wrapped call has started, otherwise stays pending forever.

- [ ] **Step 1: Failing test:** wrap A (slow) then B (fast) with deferred promises; resolve B then A → only B's handler runs; a rejected stale promise doesn't call its catch (Review Focus 5).
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** `useState( '30' )` for range. In `load`, wrap the `Promise.all` with a `useRef( latestOnly() )` instance. Leave the "No stats yet" empty state's condition unchanged (it stays tied to All time); a zero day-range keeps the chart's existing "Nothing on these days yet." overlay. Better zero-range guidance is Tier 3.
- [ ] **Step 6:** tests, lint clean.

### Task 9: Verify

- [ ] `npm run test:js` → all pass.
- [ ] `npm run lint:js` and `npm run lint:php` → no new errors vs. before.
- [ ] `npm run build` → succeeds.
- [ ] Manual checklist for the user (no browser here): reel sheet back-button warning (on Reels and inside the widget editor); widget with no reels Place step; bad widget id `#/widgets/999999`; oversize upload; Select videos button; button without campaign; empty-products picker; error toast stays; stats link from list; banner hidden on first run; Statistics opens on 30 days.
