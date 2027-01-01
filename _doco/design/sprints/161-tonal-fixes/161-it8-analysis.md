# sprint-161 Iteration 8: Analysis, the tonalBassWidget

Status: analysis only, nothing coded. Input: "Iteration 8" in [161-design.md](161-design.md). Background: [161-it4-implementation-report.md](161-it4-implementation-report.md) (the Bass Note, the `roo*` marker) and [161-it6-implementation-report.md](161-it6-implementation-report.md) (the two suggestion checkboxes).

## 1. Summary

- The widget is a **third front end** to the one existing value, `Song.chartOptions.tonalBassMode` (plus the two checkboxes `tonalAssumePerfectFifth` and `tonalHide_mb6`). Chart > Options and `/ctb` already write them through `linkToSongChartOption`. So "updates Chart > Options, the command line value and the song file field immediately" costs nothing new: no new state, no new persistence, no schema change.
- **The one real hazard:** every change calls `sectionChanged()`, which rebuilds every picker (and the Options tab). A pop-up built *inside* a picker would be destroyed by the click that is supposed to keep it open (the two checkboxes). So the pop-up must be **one shared element outside the picker**, filled on open. Section 3.
- **Closing:** no focus tracking is needed. X, a row, Escape (an existing hook), the circle button again, and a Section change are enough. Section 4.
- **CSS:** the tonalPicker CSS is currently a JavaScript string. Recommend moving it to a real `tonal-picker.css` first (no visual change), then adding the widget there. Section 6.
- **Naming:** keep the option key and values; add `tonalBassWidget`-prefixed CSS classes and one module. Section 7.
- One semantic question matters (what "Lowest" does on a Named table, section 5). Questions are at the end.

## 2. What exists today

| Piece | Where |
|---|---|
| The text being replaced: a `<span class="tonalBassMarker">` (`low`, `any`, `low*`, `roo*`), shown only when the mode is not the plain default. `roo*` is *requested* `any`/`lowest` but *in effect* `root`, because a placed noteRoot forces the root. | `formatTonalSourceSetSelect` in [tonalPicker.js](../../../../tonalPicker.js), CSS `.tonalBassMarker` ([tonalPicker.js](../../../../tonalPicker.js#L193)) |
| The long Section Printer label `bass:root&raquo;` | `formatTonalBassNoteLabel` in [section-printer.js](../../../../section-printer.js), CSS `.tonalBassNote` in [section-printer.css](../../../../section-printer.css) |
| The tooltip text (mode, fallback reason, filters, "modes use Key C") | `describeTonalBass` in [TonalFunctions.js](../../../../TonalFunctions.js) |
| The per-mode explanations | `TONAL_BASS_MODE_CHOICES` in [section-printer.js](../../../../section-printer.js) (Options select) and the captions in [menu.js](../../../../menu.js) (`/ctb`) |
| The three places the picker set is built (all call `buildTonalPickerSet`) | Instrument caption row in [NoteTableController.js](../../../../NoteTableController.js) (two call sites) and Chart > Notes in [section-printer.js](../../../../section-printer.js) |

So the insertion point is one function: `formatTonalSourceSetSelect` already returns `label + marker`, and `buildTonalPickerSet` puts it in the same `<td>` in both orientations. Replace the marker with the widget button there, and all three places get it. It then appears **always** (the marker appeared only when not default), as specified.

The Section Printer `bass:root` text becomes redundant next to the button. Recommend removing `formatTonalBassNoteLabel` and `.tonalBassNote` (the pop-up text and button tooltip carry the same information).

## 3. Where the pop-up lives (the re-render hazard)

Flow of any change today: `linkToSongChartOption(...)` then `sectionChanged()` then `clearAndReplaySection()` then `updateSectionsStatus()` then `updatePrintSections()`. The caption-row picker is replaced with `.html(...)` ([NoteTableController.js](../../../../NoteTableController.js)), and Chart > Notes and Chart > Options are rebuilt too.

Consequences:

1. The button itself is a new DOM node after every change. The widget must not depend on holding a reference to it. It identifies its owner by `data-` attributes (`owner`, `table`, `section`), like the existing `selTonalSourceSet-${ownerID}-${tableID}-${sectionIdx}` id.
2. A pop-up inside the picker would be wiped by the first checkbox click. **Use one body-level element**, `#tonalBassPopup`, created on first use, hidden with the `hidden` attribute. It is never re-rendered by `sectionChanged`.
3. Because it stays up while the pickers are rebuilt, nothing in it needs to be refreshed after a checkbox click: the browser already toggled the checkbox, and the top row (current choice, source style, note count) can only change with the bass mode, which closes the pop-up anyway.
4. Because it is body-level it is not clipped by the table or by a floated Instrument window (`overflow`), and only needs one z-index. Existing layers: floated Instruments start at about 200 ([dockable.js](../../../../dockable.js)), `#transport` is 1000, the command line is 2000 ([command-line.css](../../../../command-line.css)). Recommend **1500**: above Instruments and the transport, below the command line.

Rejected alternatives:

- **Popover API** (`popover`, top layer, built-in light dismiss). Works, but light dismiss re-opens on the opener's own click unless `popovertarget` is used, and `popovertarget` wants a stable opener, which we do not have (point 1). It also adds a browser-version requirement. Not worth it for one pop-up.
- **`<dialog>`**: modal semantics; wrong for a small transient chooser.
- **CSS anchor positioning**: not universal yet, and again needs a stable anchor.

## 4. Focus and closing

What closes it, in order of importance:

| Close by | How | Cost |
|---|---|---|
| A bass row | the row's click handler writes the option then closes | none (required) |
| X | same handler, no write | none (required) |
| **Escape** | add one call, `closeTonalBassPopup()`, in the ESC branch of `document_keyup` ([key-handlers.js](../../../../key-handlers.js)), next to `hideAllMenuDivs()`. The handler is on `document`, so it fires **whatever has focus**; the pop-up never needs focus for this | one line |
| The circle button again | the open handler toggles (`if open for this owner, close`). Precedent: `showPicker` in [colorFunctions.js](../../../../colorFunctions.js) does this with `lastCaller` | a few lines |
| Section change (transport moving on, Section navigation) | subscribe once to the existing `SectionChanged` EventBus event ([Song.js](../../../../Song.js)). `sectionChanged()` itself does **not** trigger that event, so the widget's own checkbox clicks do not close it | one subscription |
| Clicking elsewhere, losing focus | **not recommended**: confirms your instinct. Rows and checkboxes do not need it, and a document-wide pointer handler is the "bunch of handlers" you want to avoid. If it is missed in QA, it is one more 5-line handler (`pointerdown` outside the pop-up and outside the button) | skip |

Focus details:

- **Rows as buttons, not radio inputs.** Radios look like the natural "styled radio buttons", but arrow keys on a radio group change the selection *and* fire `click`, so the first arrow press would commit and close. Also a click on the already selected radio fires no `change`, so the pop-up would not close. Use three `<button type="button" class="tonalBassPopupChoice">` with `aria-pressed` for the current one. Tab moves between them, Enter and Space activate, and there are no arrow-key handlers. The two checkboxes stay native `<input type="checkbox">` (they do not close the pop-up).
- **No focus trap, no focus management on open** is needed for mouse use. Optional and cheap for keyboard use: on open, `focus()` the current row; on close by row/X/Escape, put focus back on the (new) circle button found by its data attributes, or let it fall to the body.
- **Global hotkeys.** `document_keypress` ([key-handlers.js](../../../../key-handlers.js)) ignores keys only when the target is an `input` or `textarea`. While a *button* has focus, `m`, `/`, `a` and so on still trigger. That is already true for the existing picker buttons, so it is not new. While a *checkbox* in the pop-up has focus, hotkeys are suppressed, which is the behaviour you want there.
- Spacebar: if a spacebar action is mapped, `isMappedSpacebarEvent` skips only `input`/`textarea`/`select`, so a focused circle button would get both the click and the mapped action. Same as the existing picker buttons; noted, not fixed here. Calling `blur()` after the open click avoids it at the cost of the keyboard path. Recommend leaving as is.
- The circle is a `<button type="button">` with `aria-haspopup="dialog"` and `aria-expanded`; the pop-up has `role="dialog"` and `aria-label="Tonal bass note"`.

## 5. Contents of the pop-up

Layout top to bottom:

1. **Top row** `| <b>R</b>oot | Single | 5 | X |`:
   - current mode, first letter bold (requested mode; if it differs from the one in effect, e.g. `Lowest` falling back, show `Lowest (any)`, see the question below);
   - source style of the owning table: Named, Single or Tiny (read only; it is the per-table `tonalSourceSelect` next to the button);
   - note count = `tonalResult.chordDetectNotes.length` (exactly what was sent to `Chord.detect`: in Root mode that includes the injected Key; in Lowest, the distinct pitched names; in Any, the pitch classes). The title lists them (`C, E, G`), which is free and useful;
   - X.
2. **Three rows** (buttons): "Root note is bass (default)", "Lowest pitch is bass", "Any notes are tried as bass". Picking one writes `tonalBassMode`, updates everything, and closes.
3. **Two checkbox rows** that do not close it: "Assume Perfect Fifth" (`tonalAssumePerfectFifth`) and "Hide mb6 chords" (`tonalHide_mb6`). They call the same `linkToSongChartOption` as the Options tab.
4. **help** link: `help.html#tonalBassNote` (a new topic, section 8).
5. **Wrapping text**: bold **global tonal bass note**, then the chosen mode's explanation (today's tooltip text), then the dynamic lines from `describeTonalBass` (fallback reason, active filters, "modes use Key C"). The word "global" matters: the pop-up opens from one table's picker, but the setting is Song-wide and every Instrument's picker changes.

**Lowest on a Named table (needs your decision).** Today, `lowest` on a NamedNote source works as `any` and the marker shows `low*`; the *stored* value stays `lowest`. Your spec: the row is struck through and selecting it selects Any. Consequence: the option is **Song-wide**, so a Song with one Named Instrument and one Single Instrument has, after this click, changed the Single Instrument from `lowest` to `any` as well. Options:

- **(a)** Follow the spec: write `any`. Simple, honest about what is stored, but it silently changes other tables.
- **(b)** Write `lowest` (keeping the fallback behaviour), and show the row struck through with the title "named notes have no pitch: this table will use Any". Keeps the Song-wide intent; the top row shows `Lowest (any)`.

Recommendation: **(a)**, as specified, with the strikethrough row's title saying so ("Named notes have no pitch, so this selects Any for the whole Song"). It matches the "global" wording in the text, and the fallback case remains reachable from the Options tab, `/ctb` and saved files, where the button and top row still show it (`L*`, `Lowest (any)`). If you prefer (b), only the click handler changes.

Strikethrough is a class on the row (`tonalBassPopupChoice--unavailable`, `text-decoration: line-through`), not an `<s>` tag, so it is styleable.

**Closed button** (spec: a circle, 2px black border, R / L / A, tooltip Root / Lowest / Any, background as `tonalSourceSelect`):

- Show the letter of the mode **in effect**, and a trailing `*` when that differs from the requested one (the old `low*` / `roo*` idea, now in one letter: `A*` for a `lowest` request that fell back). The tooltip is the full `describeTonalBass` title, as today.
- A `data-tonal-bass-mode` attribute on the button (`root`/`lowest`/`any`) is the CSS hook for per-mode tweaks, the same way `data-tonal-source-set` is used for the source select.

## 6. Position

`position: fixed`, computed in JS from the button's `getBoundingClientRect()` at open time:

1. Preferred: `left = rect.left`, `top = rect.bottom + gap` (below, left edges aligned).
2. If `left + width > viewportWidth - margin`, shift left: `left = max(margin, viewportWidth - margin - width)`.
3. If `top + height > viewportHeight - margin`, flip above: `top = rect.top - gap - height`; if that is still `< margin`, clamp `top = margin` and let the pop-up scroll (`max-height: calc(100vh - 2 * margin); overflow-y: auto` in the CSS).

The math is a pure function `computeTonalBassPopupPosition(anchorRect, popupSize, viewport, { margin, gap })`, so it is unit-testable in Jest without a DOM. The popup is measured once by showing it with `visibility: hidden` first (class `tonalBassPopup--measuring`), then placed.

The only "inline" styling allowed is the result of that computation, and it can stay out of the element style: set two CSS custom properties, `--tonal-bass-popup-left` and `--tonal-bass-popup-top`, and let the stylesheet rule use them (`left: var(...)`). No other inline styles, no `style="display:none"` (use `hidden` plus `.tonalBassPopup[hidden]{display:none}`, as the custom chords error label does).

Scrolling: a fixed pop-up does not follow a scrolled Instrument. Mitigation if it proves a problem in QA: while open, register a passive capturing `scroll` listener that closes it, and remove it on close (not a permanent handler). Not recommended up front.

## 7. CSS: best spots

Today the picker CSS is a JavaScript template string (`CSS_TEXT` in [tonalPicker.js](../../../../tonalPicker.js#L11)) injected as `<style id="tonalPicker">` by `registerCSS()` ([tonalPicker.js](../../../../tonalPicker.js#L248)). `.tonalSourceSelect` and `.tonalBassMarker` live there. Every other module with its own look has a real stylesheet linked from [index.html](../../../../index.html) (`chart-input.css`, `section-printer.css`, `command-line.css`, `instrument.css`, and so on). So "in a CSS stylesheet, near `tonalSourceSelect`" has two readings:

| Option | Pros | Cons |
|---|---|---|
| **A.** Add the widget rules to `CSS_TEXT`, right under `.tonalSourceSelect` | Adjacent to the look you want to match; no file or load-order change | It is still CSS inside a `.js` string: no CSS tooling, escaping, edited as JS |
| **B. (recommended)** Create `tonal-picker.css`, **move the whole `CSS_TEXT` into it unchanged**, delete `registerCSS()` and its call, link it from `index.html`; then add the widget and pop-up rules at the end of the `tonalSourceSelect` block | Real stylesheet, easy to edit, matches the repo's pattern; one file for everything the TonalPicker looks like | One-time move; load-order risk (below) |

Load-order risk with B: the injected `<style>` is appended to `<head>` *after* all `<link>`s, so it currently wins ties against `infinite-neck.css` and `instrument.css` for equal specificity. A linked file takes its place in the list instead. Link it **after** `instrument.css` and `section-printer.css`, and do the move as a first, no-visual-change step in Iteration 8, with a browser look at the picker, before adding the widget. (Only [index.html](../../../../index.html) loads the app stylesheets; none of the other html pages in the repo link them.)

"Background same as `tonalSourceSelect`": today that is a gradient literal in the `.tonalSourceSelect` rule. Introduce CSS custom properties **once**, in the same file:

```css
.tonalPicker { --tonal-control-bg: linear-gradient(180deg, #fff8ec 0%, #efc97f 100%); --tonal-control-bg-hover: linear-gradient(180deg, #fffdf6 0%, #f3d28c 100%); --tonal-control-border: #4b3524; }
```

and use them in `.tonalSourceSelect` and in the new `.tonalBassBtn`. Then the two can never drift apart. (The pop-up is outside `.tonalPicker`, so define the variables on `:root` with a `--tonal-` prefix instead.)

Where the rest goes:

- Widget button and pop-up: `tonal-picker.css`, right after the `.tonalSourceSelect*` rules.
- Remove `.tonalBassMarker` (tonalPicker) and `.tonalBassNote` (section-printer.css) with the code that used them.
- `.songChartTonalBassModeSelect` stays in [section-printer.css](../../../../section-printer.css); it is the Options page, unchanged.
- The 2px black border and circle: `width`/`height` equal to the source select's height (1.6em-ish), `border: 2px solid #000; border-radius: 50%; padding: 0; line-height: 1`. The `*` fits inside at `font-size: 0.75em`.

## 8. Naming

Existing conventions in this area: classes are lowerCamelCase with a domain prefix (`tonalSourceSelect`, `tonalSourceSelectLabel`, `songChartTonalBassModeSelect`); state modifiers use BEM-style `--` (`chartInputSuggestion--current`, `sectionPrinterChartOptionsColumn--left`); variants use a kebab `data-` attribute (`data-tonal-source-set`, `data-chart-option`); a few older picker classes are PascalCase (`AllChordsBtn`, `TonalPickerAllChords`), which should not be copied. Option keys are `tonal<Thing>`; `mb6` stays lowercase and underscored (`tonalHide_mb6`).

Proposed:

| Thing | Name |
|---|---|
| The concept, in docs and commit messages | tonalBassWidget |
| Module (top-level, beside `tonalPicker.js` and `tonalPicker-functions.js`) | `tonalBassWidget.js` |
| Pure model: letter, rows, unavailable flags, note count, texts | `buildTonalBassWidgetModel(tonalResult, { tonalSourceSet })` |
| Markup | `formatTonalBassButton(ownerID, tableID, sectionIdx, model)`, `formatTonalBassPopup(model)` |
| Position math | `computeTonalBassPopupPosition(...)` |
| DOM wiring | `openTonalBassPopup(buttonEl)`, `closeTonalBassPopup()` |
| Button | `button.tonalBassBtn[data-tonal-bass-mode][data-owner][data-table][data-section]` (not the PascalCase `BassBtn` style) |
| Pop-up | `#tonalBassPopup.tonalBassPopup`; rows `.tonalBassPopupChoice` with `--current` and `--unavailable`; top row `.tonalBassPopupSummary`; close `.tonalBassPopupClose`; checkboxes `.tonalBassPopupOption[data-chart-option]` |
| Help anchor | `tonalBassNote` (matches `tonalChordNames`, `tonalModeNames`, `tonalCustomChords`) |

Not renamed: `tonalBassMode`, `root`/`lowest`/`any`, `Song.chartOptions`, `TONAL_BASS_MODE`. No song file change, so no migration. The short-letter, caption and long-text table should live **once**, beside `TONAL_BASS_MODE` in [Constants.js](../../../../Constants.js) (`TONAL_BASS_MODE_CHOICES`: value, letter, caption, popup row text, long text), and be used by the Options select, `/ctb` and the widget, instead of the copy now private to section-printer.js. Small, but it is what stops three front ends from drifting.

The `data-chart-option` on the pop-up checkboxes intentionally matches the Options tab, so the existing `change` handler pattern ([infinite-neck.js](../../../../infinite-neck.js#L4710) area) can serve both: delegated `click` on `.tonalBassPopupChoice` and `change` on `.tonalBassPopupOption`, registered with `bindDelegatedEvent` there, like the neighbouring Bass Note handlers.

## 9. Help topic

Add `tonalBassNote` to [help.html](../../../../help.html), after "Tonal.js Chord Names" (and link it from the three contents lists that already list the Tonal.js topics). Content: the three modes with examples (`E G B` and Key C: root gives `Cmaj7`, `Emb6/C`; lowest and any, as in the Iteration 4 QA recipes), the Named-note fallback, the noteRoot override, that the setting is per Song and Song-wide, the two checkboxes, and the three ways to set it (widget, Chart > Options, `/ctb`).

The link: the app opens help with `window.open(href, 'infinitehelp')`, which reuses one named window ([infinite-neck.js](../../../../infinite-neck.js#L4633)). An `<a target="infinitehelp">` with `rel="noopener"` would open a new window each time, so do not do that. Instead add `.tonalBassPopup` to the selector of that existing delegated handler (`#divInfoRendered a[href^="help.html#"]`), and write a plain `<a href="help.html#tonalBassNote">help</a>` in the pop-up.

## 10. Tests and QA

Jest (no DOM, per the repo's testing pattern):

- `buildTonalBassWidgetModel`: letter and `*` in each of the modes; fallback (`lowest` requested on Named: effective `any`); noteRoot forcing root (`roo*` case, now `R*`); the Lowest row unavailable on Named only; note count equals `chordDetectNotes.length`; the checkbox states come from the chart options.
- `computeTonalBassPopupPosition`: fits below; shifts left at the right edge; flips above at the bottom; clamps at the top.
- `formatTonalBassButton` / `formatTonalBassPopup` markup: data attributes, `hidden`, no inline `style`, the help href.
- `buildTonalPickerSet` output contains the button in both orientations and no `tonalBassMarker`.
- `TONAL_BASS_MODE_CHOICES` covers every mode and is what the Options select renders.

Browser QA recipes:

1. Instrument caption row: a circle `R` (black 2px border, same background as the source select), tooltip "Root". Same circle in Chart > Notes (vertical layout).
2. Click it: the pop-up appears below-left of the button; top row shows `Root | Named | <n> | X`.
3. Click "Lowest pitch is bass" on a Named table: it is struck through, selecting it selects Any; the pop-up closes; the circle shows `A`; Chart > Options shows `any`; `/ctb` shows `[any]`; save the Song and look for `"tonalBassMode": "any"`.
4. Tick "Assume Perfect Fifth" and "Hide mb6": the pop-up stays open, the pickers behind it update, Chart > Options checkboxes are ticked.
5. Close by X, by Escape (also with focus in the pop-up and with focus elsewhere), by clicking the circle again, and by moving to the next Section with the pop-up open.
6. Open it from a button near the right and bottom edges of the window and from a floated Instrument window: it stays in the viewport and above the floated window.
7. Help link opens `help.html#tonalBassNote` in the `infinitehelp` window, reusing it on a second click.
8. Requested `lowest` on a Single table with a note that lacks a MIDI number shows `A*` and the fallback note in the text.

## 11. Implementation sketch (after this analysis is accepted)

Top-level files change ([tonalPicker.js](../../../../tonalPicker.js), [infinite-neck.js](../../../../infinite-neck.js), [key-handlers.js](../../../../key-handlers.js), [section-printer.js](../../../../section-printer.js), [Constants.js](../../../../Constants.js), [index.html](../../../../index.html), [help.html](../../../../help.html), plus two new files: `tonalBassWidget.js`, `tonal-picker.css`). Suggested order:

1. Move `CSS_TEXT` to `tonal-picker.css` unchanged; QA the picker looks the same.
2. `TONAL_BASS_MODE_CHOICES` into Constants.js; Options select and `/ctb` captions use it (no visible change).
3. `tonalBassWidget.js` (model, markup, position math) with its Jest tests.
4. Wire the button in `formatTonalSourceSetSelect`, delegated handlers, the Escape line, the `SectionChanged` subscription; remove the marker and the Section Printer label and their CSS.
5. Help topic, report, QA recipes.

## 12. Questions

1. **Lowest on a Named table** (section 5): (a) write `any` as specified, Song-wide; or (b) keep writing `lowest` and only show the fallback? Recommended: (a).
2. **Closed button letter**: show the mode in effect with `*` on a fallback (recommended), or always the requested mode with the fallback only in the tooltip?
3. **CSS**: (B) move the picker CSS to `tonal-picker.css` first (recommended), or (A) add only the new rules to the JS string?
4. **Rows as buttons** (not radio inputs) for the three bass rows, because of arrow-key and re-click behaviour: OK?
5. **Remove** the Section Printer `bass:root` label and `.tonalBassNote` once the button is in that cell: OK?
6. **Outside click / focus loss** stays out of scope (Escape, X, a row, the circle again, and a Section change close it): OK?
7. **Note count** is `chordDetectNotes.length` (includes the injected Key in Root mode), with the note names in its tooltip: is that the number you meant?
