import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as Constants from '../../Constants.js';
import { TonalSourceSet, describeTonalBass } from '../../TonalFunctions.js';
import { buildTonalPickerSet, TonalPickerOrientation } from '../../tonalPicker.js';
import {
    buildTonalBassWidgetModel,
    computeTonalBassPopupPosition,
    formatTonalBassButton,
    formatTonalBassPopupHtml,
    closeTonalBassPopup,
    TONAL_BASS_HELP_HREF
} from '../../tonalBassWidget.js';

// Sprint 161 it8: the Tonal bass note circle button and its pop-up.  Pure model / markup / position math only;
// the DOM behaviour (click, Escape, checkboxes, viewport) is validated in the browser.

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const readRepoFile = (name) => fs.readFileSync(path.join(ROOT_DIR, name), 'utf8');

function bass(overrides = {}) {
    return describeTonalBass({
        tonalBassModeRequested: 'root',
        tonalBassMode: 'root',
        chordDetectNotes: ['C', 'E', 'G'],
        tonalFilters: [],
        ...overrides
    });
}

describe('Constants.TONAL_BASS_MODE_CHOICES', () => {
    test('covers every mode once, with a distinct letter, caption and row text', () => {
        expect(Constants.TONAL_BASS_MODE_CHOICES.map((choice) => choice.value)).toEqual(Constants.TONAL_BASS_MODE_VALUES);
        expect(Constants.TONAL_BASS_MODE_CHOICES.map((choice) => choice.letter)).toEqual(['R', 'L', 'A']);
        expect(new Set(Constants.TONAL_BASS_MODE_CHOICES.map((choice) => choice.rowText)).size).toBe(3);
        expect(Constants.TONAL_BASS_MODE_CHOICES.map((choice) => choice.rowText)).toEqual([
            'Root note is bass (default)',
            'Lowest pitch is bass',
            'Any notes are tried as bass'
        ]);
    });
});

describe('no auto-switch: the global choice is never changed by a table', () => {
    test('switching a table to Named leaves the global bass mode alone', () => {
        const main = readRepoFile('infinite-neck.js');
        const body = main.slice(main.indexOf('export function linkToSectionTableTonalSourceSet'));
        const fn = body.slice(0, body.indexOf('export function linkToSectionTableChord'));
        expect(fn).not.toContain('tonalBassMode');
        expect(fn).not.toContain('linkToSongChartOption');
        expect(Constants.resolveTonalBassModeForSource).toBeUndefined();
    });
});

describe('describeTonalBass extras', () => {
    test('note count and names come from chordDetectNotes', () => {
        const described = bass({ chordDetectNotes: ['C3', 'E3', 'G3', 'Bb3', 'D4'] });
        expect(described.noteCount).toBe(5);
        expect(described.notes).toEqual(['C3', 'E3', 'G3', 'Bb3', 'D4']);
    });

    test('fallback note, filters and modes note are carried; text and isDefault are unchanged', () => {
        const described = describeTonalBass({
            tonalBassModeRequested: 'lowest',
            tonalBassMode: 'any',
            tonalBassModeNote: 'no pitch',
            tonalFilters: ['assume perfect fifth'],
            tonalAssumePerfectFifth: true,
            rootKey: 'C',
            rootKeySource: 'Key'
        });
        expect(described.fallbackNote).toBe('no pitch');
        expect(described.filters).toEqual(['assume perfect fifth']);
        expect(described.assumePerfectFifth).toBe(true);
        expect(described.hide_mb6).toBe(false);
        expect(described.modesNote).toBe('modes use Key C');
        expect(described.text).toBe('bass:lowest\u2192any');
        expect(described.isDefault).toBe(false);
    });

    test('an empty result is the default with no notes', () => {
        const described = describeTonalBass({});
        expect(described.isDefault).toBe(true);
        expect(described.noteCount).toBe(0);
        expect(described.notes).toEqual([]);
    });
});

describe('buildTonalBassWidgetModel', () => {
    test('default root on a Single table: R, Single, note count, three available rows', () => {
        const model = buildTonalBassWidgetModel(bass(), TonalSourceSet.SINGLENOTE);
        expect(model.letter).toBe('R');
        expect(model.modeCaption).toBe('Root');
        expect(model.sourceLabel).toBe('Single');
        expect(model.noteCount).toBe(3);
        expect(model.choices.map((choice) => choice.current)).toEqual([true, false, false]);
        expect(model.overridden).toBe(false);
    });

    test('source labels', () => {
        expect(buildTonalBassWidgetModel(bass(), TonalSourceSet.NAMEDNOTE).sourceLabel).toBe('Named');
        expect(buildTonalBassWidgetModel(bass(), TonalSourceSet.TINYNOTE).sourceLabel).toBe('Tiny');
    });

    test('Lowest on a Named table is an ordinary row that writes lowest; the table is marked overridden, not the row', () => {
        const model = buildTonalBassWidgetModel(bass(), TonalSourceSet.NAMEDNOTE);
        const lowest = model.choices.find((choice) => choice.value === 'lowest');
        expect(lowest.unavailable).toBeUndefined();
        expect(lowest.selectValue).toBeUndefined();
        expect(model.overridden).toBe(false);
        expect(formatTonalBassPopupHtml(model)).toMatch(/class="tonalBassPopupChoice" data-value="lowest"/);
        expect(formatTonalBassPopupHtml(model)).not.toContain('--unavailable');
    });

    test('requested lowest that fell back to any: the letter is the Song-wide choice, the table is overridden, the facts say why', () => {
        const model = buildTonalBassWidgetModel(
            bass({ tonalBassModeRequested: 'lowest', tonalBassMode: 'any', tonalBassModeReason: 'named-source' }),
            TonalSourceSet.NAMEDNOTE
        );
        expect(model.letter).toBe('L');
        expect(model.modeCaption).toBe('Lowest');
        expect(model.requested).toBe('lowest');
        expect(model.effective).toBe('any');
        expect(model.overridden).toBe(true);
        expect(model.choices.find((choice) => choice.current).value).toBe('lowest');
        expect(model.facts.slice(0, 2)).toEqual(['Named notes have no pitch.', 'This table uses [any] instead.']);
    });

    test('Single or Tiny with no notes: the red circle has a fact saying so', () => {
        [[TonalSourceSet.SINGLENOTE, 'Single'], [TonalSourceSet.TINYNOTE, 'Tiny']].forEach(([source, label]) => {
            const model = buildTonalBassWidgetModel(
                bass({ tonalBassModeRequested: 'lowest', tonalBassMode: 'any', tonalBassModeReason: 'no-played-notes', chordDetectNotes: [] }),
                source
            );
            expect(model.overridden).toBe(true);
            expect(model.facts).toEqual([`This table has no ${label} notes.`, 'This table uses [any] instead.', 'No notes are sent to Tonal.js.']);
        });
    });

    test('each reason code is one fact', () => {
        const factsFor = (reason, extra = {}) => buildTonalBassWidgetModel(bass({ tonalBassModeReason: reason, ...extra }), TonalSourceSet.SINGLENOTE).facts;
        expect(factsFor('missing-midi')).toContain('Some Single notes have no MIDI number.');
        expect(factsFor('noteRoot-forces', { tonalBassModeRequested: 'any', tonalBassMode: 'root' })).toEqual(
            expect.arrayContaining(['This table uses [root] instead.', 'A placed noteRoot forces the bass.'])
        );
        expect(factsFor('noteRoot-below')).toContain('The placed noteRoot is put just below the lowest pitch, so it is the bass.');
    });

    test('facts are only state: nothing when the table follows the choice, except the notes and the modes Key', () => {
        expect(buildTonalBassWidgetModel(bass(), TonalSourceSet.SINGLENOTE).facts).toEqual(['Notes sent to Tonal.js: C, E, G.']);
        const withKey = buildTonalBassWidgetModel(bass({ rootKey: 'C', rootKeySource: 'LeadKey' }), TonalSourceSet.SINGLENOTE).facts;
        expect(withKey).toEqual(['Modes use LeadKey C.', 'Notes sent to Tonal.js: C, E, G.']);
        expect(buildTonalBassWidgetModel(bass({ tonalFilters: ['mb6 shown (only reading)'] }), TonalSourceSet.SINGLENOTE).facts)
            .toContain('mb6 is shown because it is the only reading.');
        const onOff = buildTonalBassWidgetModel(bass({ tonalFilters: ['assume perfect fifth', 'mb6 hidden'] }), TonalSourceSet.SINGLENOTE).facts;
        expect(onOff).toEqual(['Notes sent to Tonal.js: C, E, G.']);
    });

    test('checkbox state follows the Song settings', () => {
        const model = buildTonalBassWidgetModel(bass({ tonalAssumePerfectFifth: true }), TonalSourceSet.SINGLENOTE);
        expect(model.checkboxes).toEqual([
            { option: 'tonalAssumePerfectFifth', label: 'Assume Perfect Fifth', checked: true },
            { option: 'tonalHide_mb6', label: 'Hide mb6 chords', checked: false }
        ]);
    });

    test('no bass information builds a default model', () => {
        const model = buildTonalBassWidgetModel(null);
        expect(model.letter).toBe('R');
        expect(model.noteCount).toBe(0);
    });
});

describe('formatTonalBassButton', () => {
    test('the same Song-wide choice gives the same letter on Named, Single and Tiny tables', () => {
        const lowest = (mode) => bass({ tonalBassModeRequested: 'lowest', tonalBassMode: mode });
        const letters = [
            buildTonalBassWidgetModel(lowest('any'), TonalSourceSet.NAMEDNOTE).letter,
            buildTonalBassWidgetModel(lowest('lowest'), TonalSourceSet.SINGLENOTE).letter,
            buildTonalBassWidgetModel(lowest('any'), TonalSourceSet.TINYNOTE).letter
        ];
        expect(letters).toEqual(['L', 'L', 'L']);
        expect(formatTonalBassButton('o', 't', 0, lowest('any'), TonalSourceSet.TINYNOTE)).toMatch(/data-tonal-bass-mode="lowest"[^]*>L<\/button>$/);
    });

    test('a table that cannot follow the choice gets the overridden class; one that can, does not', () => {
        const lowest = (mode) => bass({ tonalBassModeRequested: 'lowest', tonalBassMode: mode });
        const struck = formatTonalBassButton('o', 't', 0, lowest('any'), TonalSourceSet.NAMEDNOTE);
        expect(struck).toMatch(/^<button type="button" class="tonalBassBtn tonalBassBtn--overridden"/);
        expect(struck).toContain('aria-label="Tonal bass note: lowest; this table uses any"');
        expect(struck).toContain('in effect: any');
        expect(struck).toMatch(/>L<\/button>$/);
        const plain = formatTonalBassButton('o', 't', 0, lowest('lowest'), TonalSourceSet.SINGLENOTE);
        expect(plain).toMatch(/^<button type="button" class="tonalBassBtn"/);
        expect(plain).not.toContain('--overridden');
    });

    test('the pop-up top row is marked overridden the same way', () => {
        const model = buildTonalBassWidgetModel(bass({ tonalBassModeRequested: 'lowest', tonalBassMode: 'any' }), TonalSourceSet.NAMEDNOTE);
        expect(formatTonalBassPopupHtml(model)).toContain("class='tonalBassPopupMode tonalBassPopupMode--overridden'");
        expect(formatTonalBassPopupHtml(buildTonalBassWidgetModel(bass(), TonalSourceSet.NAMEDNOTE))).toContain("class='tonalBassPopupMode'");
    });
    test('is empty without bass information', () => {
        expect(formatTonalBassButton('o', 't', 0, null, TonalSourceSet.NAMEDNOTE)).toBe('');
    });

    test('is one letter, carries identity and a round-trippable model, and is a button', () => {
        const html = formatTonalBassButton('CaptionRowTonal', 'tblP46_1', 2, bass({ tonalBassModeRequested: 'any', tonalBassMode: 'any' }), TonalSourceSet.SINGLENOTE);
        expect(html).toMatch(/^<button type="button" class="tonalBassBtn"/);
        expect(html).toMatch(/>A<\/button>$/);
        expect(html).toContain('data-tonal-bass-mode="any"');
        expect(html).toContain('data-owner="CaptionRowTonal"');
        expect(html).toContain('data-table="tblP46_1"');
        expect(html).toContain('data-section="2"');
        expect(html).not.toContain('*');
        const encoded = /data-model="([^"]*)"/.exec(html)[1]
            .replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
        const payload = JSON.parse(encoded);
        expect(payload.tonalSourceSet).toBe('SingleNote');
        expect(payload.tonalBass.requested).toBe('any');
    });
});

describe('formatTonalBassPopupHtml', () => {
    const html = formatTonalBassPopupHtml(buildTonalBassWidgetModel(
        bass({ hide_mb6: true, tonalHide_mb6: true, tonalFilters: ['mb6 hidden'], rootKey: 'C', rootKeySource: 'Key' }),
        TonalSourceSet.NAMEDNOTE
    ));

    test('top row, three rows, two checkboxes, help link and the bold global text, in that order', () => {
        const order = [
            'tonalBassPopupSummary',
            'tonalBassPopupChoices',
            'tonalBassPopupOptions',
            'tonalBassPopupHelpRow',
            'tonalBassPopupText'
        ].map((name) => html.indexOf(name));
        expect(order.every((position) => position >= 0)).toBe(true);
        expect([...order].sort((left, right) => left - right)).toEqual(order);
        expect(html).toContain('<b>R</b>oot');
        expect(html).toContain('>Named<');
        expect(html).toContain("<b>global tonal bass note</b>");
        expect(html.match(/class="tonalBassPopupChoice[ "]/g)).toHaveLength(3);
        expect(html.match(/class='tonalBassPopupOptionInput'/g)).toHaveLength(2);
        expect(html).toContain(`href='${TONAL_BASS_HELP_HREF}'`);
        expect(TONAL_BASS_HELP_HREF).toBe('help.html#tonalBassNote');
    });

    test('rows are buttons, not radios; the checkboxes are not the Chart Options checkbox class', () => {
        expect(html).not.toContain('type="radio"');
        expect(html).not.toContain('songChartOptionsCheckbox');
        expect(html).toContain("data-chart-option='tonalHide_mb6' checked");
        expect(html).not.toContain("data-chart-option='tonalAssumePerfectFifth' checked");
    });

    test('the current row is marked, and no row is struck through', () => {
        expect(html).not.toContain('--unavailable');
        expect(html).toMatch(/class="tonalBassPopupChoice tonalBassPopupChoice--current" data-value="root"/);
        expect(html).toMatch(/class="tonalBassPopupChoice" data-value="lowest"/);
    });

    test('the count shows the number of notes, the names are in the tooltip', () => {
        expect(html).toMatch(/class='tonalBassPopupCount' title="Notes sent to Tonal.js: C, E, G">3</);
    });

    test('the facts are a bullet list under the bold heading, and there is no static help text', () => {
        expect(html).toMatch(/<div class='tonalBassPopupText'><b>global tonal bass note<\/b><ul class='tonalBassPopupFacts'><li>/);
        expect(html).toContain('<li>Modes use Key C.</li>');
        expect(html).toContain('<li>Notes sent to Tonal.js: C, E, G.</li>');
        const textBlock = html.slice(html.indexOf("<div class='tonalBassPopupText'>"));
        expect(textBlock).not.toContain('Song-wide');
        expect(textBlock).not.toContain('root: the Section Key');
        expect(html.match(/<li>/g)).toHaveLength(2);
    });

    test('text escapes markup', () => {
        const nasty = formatTonalBassPopupHtml(buildTonalBassWidgetModel(
            bass({ chordDetectNotes: ['<img src=x onerror=alert(1)>'] }),
            TonalSourceSet.SINGLENOTE
        ));
        expect(nasty).not.toContain('<img');
        expect(nasty).toContain('&lt;img');
    });
});

describe('computeTonalBassPopupPosition', () => {
    const viewport = { width: 1000, height: 800 };
    const popupSize = { width: 300, height: 200 };
    const rect = (left, top) => ({ left, top, bottom: top + 24, width: 24, height: 24 });

    test('opens below the button bottom-left corner when there is room', () => {
        expect(computeTonalBassPopupPosition(rect(100, 100), popupSize, viewport)).toEqual({ left: 100, top: 128 });
    });

    test('flips above when there is no room below', () => {
        expect(computeTonalBassPopupPosition(rect(100, 700), popupSize, viewport)).toEqual({ left: 100, top: 496 });
    });

    test('shifts left when it would run off the right edge', () => {
        expect(computeTonalBassPopupPosition(rect(900, 100), popupSize, viewport).left).toBe(692);
    });

    test('never leaves the margin, even in a tiny viewport', () => {
        const position = computeTonalBassPopupPosition(rect(10, 10), { width: 500, height: 500 }, { width: 300, height: 300 });
        expect(position.left).toBe(8);
        expect(position.top).toBe(8);
    });
});

describe('closeTonalBassPopup', () => {
    test('is a no-op without a document', () => {
        expect(() => closeTonalBassPopup()).not.toThrow();
    });
});

describe('the button in the picker set', () => {
    const chords = ['CM', 'Am/C'];
    const modes = ['C major'];
    const build = (orientation) => buildTonalPickerSet('CaptionRowTonal', orientation, 'tblP46_1', 0,
        chords, 'CM', modes, 'C major', 'CM', 'C major', TonalSourceSet.SINGLENOTE, bass());

    test.each([TonalPickerOrientation.VERTICAL, TonalPickerOrientation.HORIZONTAL])('%s: the circle follows the source select, and there is no old marker', (orientation) => {
        const html = build(orientation);
        expect(html).toContain('class="tonalBassBtn"');
        expect(html).not.toContain('tonalBassMarker');
        expect(html.indexOf('</select></label><button type="button" class="tonalBassBtn"')).toBeGreaterThan(-1);
    });

    test('the source select tooltip no longer carries the bass text', () => {
        const html = build(TonalPickerOrientation.HORIZONTAL);
        expect(html).toMatch(/class="tonalSourceSelectLabel"[^>]* title="SingleNote">/);
    });

    test('without bass information there is no button', () => {
        const html = buildTonalPickerSet('o', TonalPickerOrientation.HORIZONTAL, 't', 0, chords, '', modes, '', '', '', TonalSourceSet.NAMEDNOTE);
        expect(html).not.toContain('tonalBassBtn');
    });
});

describe('stylesheet and wiring files', () => {
    test('tonal-picker.css exists, holds the picker and widget rules, and index.html links it after print.css', () => {
        const css = readRepoFile('tonal-picker.css');
        expect(css).toContain('.tonalSourceSelect');
        expect(css).toContain('.tonalBassBtn');
        expect(css).toContain('.tonalBassPopup');
        expect(css).toMatch(/\.tonalBassBtn--overridden[^{]*\{[^}]*color: var\(--tonal-overridden-fg\)/);
        expect(css).not.toContain('line-through');
        expect(css).toContain('--tonal-overridden-fg: #d00000');
        expect(css).toContain('--tonal-bass-letter-fg: #000');
        expect(css).not.toContain('--unavailable');
        expect(css).toContain('--tonal-bass-popup-left');
        expect(css).not.toContain('.tonalBassMarker');
        const index = readRepoFile('index.html');
        expect(index).toContain('href="tonal-picker.css"');
        expect(index.indexOf('href="tonal-picker.css"')).toBeGreaterThan(index.indexOf('href="print.css"'));
    });

    test('tonalPicker.js no longer injects a style tag', () => {
        const source = readRepoFile('tonalPicker.js');
        expect(source).not.toContain('registerCSS');
        expect(source).not.toContain('CSS_TEXT');
    });

    test('the Section Printer no longer prints the bass label', () => {
        expect(readRepoFile('section-printer.js')).not.toContain('formatTonalBassNoteLabel');
        expect(readRepoFile('section-printer.css')).not.toContain('.tonalBassNote');
    });

    test('Escape closes the pop-up, Section changes close it, and the widget is installed', () => {
        expect(readRepoFile('key-handlers.js')).toContain('closeTonalBassPopup()');
        const main = readRepoFile('infinite-neck.js');
        expect(main).toMatch(/EventBus\.on\('SectionChanged'[^]*?closeTonalBassPopup\(\)/);
        expect(main).toContain('installTonalBassWidget({ setOption: linkToSongChartOption })');
    });

    test('help.html has the topic and both table-of-contents links', () => {
        const help = readRepoFile('help.html');
        expect(help).toContain('<a name="tonalBassNote"></a>');
        expect(help.match(/href="#tonalBassNote"/g).length).toBeGreaterThanOrEqual(2);
    });
});
