import { Note } from '../../Note.js';
import { Section } from '../../Section.js';
import { SectionNotes } from '../../SectionNotes.js';
import { Song } from '../../Song.js';
import { getTonalForTable, getTonalDetectOptions, describeTonalBass, filterNo5Suggestions, TonalSourceSet } from '../../TonalFunctions.js';
import { getChartDisplayValue, printChartOptions } from '../../section-printer.js';
import * as Constants from '../../Constants.js';
import { songFileV2Schema } from '../../bin/song-file-schema.js';

// Sprint 161 it6: suggestion filters (assume a perfect fifth, hide mb6) and the view-only Delta display for maj7.

const tableID = 'tblP46_1';

function songWith(chartOptions) {
    return { chartOptions };
}

function sectionWithNamed(noteNames, rootID = 3) {
    const section = new Section({ rootID: `${rootID}`, rootIDLead: '-1', sharps: false });
    const namedNotes = Object.fromEntries(noteNames.map((noteName) => [
        noteName,
        { noteName, styleNum: Note.STYLENUM_NAMED, colorClass: 'noteTransparent' }
    ]));
    section.sectionNotesByTable = { [tableID]: new SectionNotes({ namedNotes }) };
    return section;
}

function chordsFor(chartOptions, noteNames, rootID = 3) {
    return getTonalForTable(songWith(chartOptions), sectionWithNamed(noteNames, rootID), tableID);
}

describe('assume a perfect fifth', () => {
    test('off (default): an omitted fifth is named no5', () => {
        expect(chordsFor({}, ['C', 'E', 'Bb']).chords).toEqual(['C7no5']);
        expect(chordsFor({}, ['C', 'E', 'B']).chords).toEqual(['Cmaj7no5']);
    });

    test('on: C,E,Bb suggests C7 (the leftover C7no5 is dropped), C,E,B suggests Cmaj7', () => {
        const chartOptions = { tonalAssumePerfectFifth: true };

        expect(chordsFor(chartOptions, ['E', 'Bb']).chords).toEqual(['C7']);
        expect(chordsFor(chartOptions, ['E', 'B']).chords).toEqual(['Cmaj7']);
        expect(chordsFor(chartOptions, ['E', 'Bb']).tonalFilters).toEqual(['assume perfect fifth']);
    });

    test('on: chords with a real fifth are unchanged', () => {
        expect(chordsFor({ tonalAssumePerfectFifth: true }, ['E', 'G']).chords).toEqual(['CM', 'Em#5/C']);
    });

    test('filterNo5Suggestions drops no5 names only while another reading remains', () => {
        expect(filterNo5Suggestions(['C7no5', 'C7'])).toEqual(['C7']);
        expect(filterNo5Suggestions(['Cmaj7no5/E', 'Cm7no5'])).toEqual(['Cmaj7no5/E', 'Cm7no5']);
        expect(filterNo5Suggestions([])).toEqual([]);
    });
});

describe('hide mb6', () => {
    test('off (default): the mb6 reading is offered', () => {
        expect(chordsFor({}, ['E', 'G', 'B']).chords).toEqual(['Cmaj7', 'Emb6/C']);
    });

    test('on: Emb6/C is gone, Cmaj7 stays', () => {
        const result = chordsFor({ tonalHide_mb6: true }, ['E', 'G', 'B']);

        expect(result.chords).toEqual(['Cmaj7']);
        expect(result.tonalFilters).toEqual(['mb6 hidden']);
    });

    test('on: only the mb6 type is hidden; other flat-sixth types (m7b6) are still offered', () => {
        // C Eb G Ab Bb: a "b6" chord that is not the mb6 type.
        const chords = chordsFor({ tonalHide_mb6: true }, ['Eb', 'G', 'Ab', 'Bb']).chords;

        expect(chords.some((name) => /\/?[A-G][b#]?mb6(\/|$)/.test(name))).toBe(false);
        expect(chordsFor({}, ['Eb', 'G', 'Ab', 'Bb']).chords.filter((name) => !/mb6(\/|$)/.test(name))).toEqual(chords);
    });

    test('on: a set with no mb6 reading is unchanged, and nothing else moves', () => {
        expect(chordsFor({ tonalHide_mb6: true }, ['E', 'G']).chords).toEqual(['CM', 'Em#5/C']);
    });
});

describe('both filters together, and getTonalDetectOptions', () => {
    test('options are read from the Song, default false, and garbage is false', () => {
        expect(getTonalDetectOptions(songWith({}))).toEqual({ tonalBassMode: 'root', assumePerfectFifth: false, hide_mb6: false });
        expect(getTonalDetectOptions(songWith({ tonalAssumePerfectFifth: true, tonalHide_mb6: true }))).toEqual({
            tonalBassMode: 'root', assumePerfectFifth: true, hide_mb6: true
        });
        expect(getTonalDetectOptions(songWith({ tonalAssumePerfectFifth: 'yes' })).assumePerfectFifth).toBe(false);
        expect(getTonalDetectOptions(songWith({}), { tonalHide_mb6: true }).hide_mb6).toBe(true);
    });

    test('filters work in the lowest and any bass modes, and show in the tooltip', () => {
        const section = sectionWithNamed(['C', 'E', 'Bb']);  // 'any' injects no Key, so C is a named note here
        const result = getTonalForTable(songWith({ tonalBassMode: 'any', tonalAssumePerfectFifth: true }), section, tableID);

        expect(result.chords).toContain('C7');
        expect(result.chords.some((name) => name.includes('no5'))).toBe(false);
        expect(describeTonalBass(result).title).toContain('filters: assume perfect fifth');
    });

    test('lowest with played pitches: assume a perfect fifth names C3 E4 Bb4 as C7', () => {
        const section = new Section({ rootID: '3', rootIDLead: '-1', sharps: false });
        section.sectionNotesByTable = {
            [tableID]: new SectionNotes({
                tonalSourceSet: TonalSourceSet.SINGLENOTE,
                playedNotes: [
                    { noteName: 'C', styleNum: Note.STYLENUM_SINGLE, midinum: '48', row: '0', col: '0', colorClass: 'noteTransparent' },
                    { noteName: 'E', styleNum: Note.STYLENUM_SINGLE, midinum: '64', row: '0', col: '1', colorClass: 'noteTransparent' },
                    { noteName: 'Bb', styleNum: Note.STYLENUM_SINGLE, midinum: '70', row: '0', col: '2', colorClass: 'noteTransparent' }
                ]
            })
        };

        const result = getTonalForTable(songWith({ tonalBassMode: 'lowest', tonalAssumePerfectFifth: true }), section, tableID);

        expect(result.chords).toEqual(['C7']);
    });
});

describe('Song persistence and schema for the it6 options', () => {
    const keys = ['tonalAssumePerfectFifth', 'tonalHide_mb6', 'chartDeltaForMaj7'];

    test('default false; true persists; non-boolean normalizes to false', () => {
        const defaults = new Song({ sections: [{}] }).chartOptions;
        keys.forEach((key) => expect(defaults[key]).toBe(false));

        const on = new Song({ sections: [{}], chartOptions: Object.fromEntries(keys.map((key) => [key, true])) }).chartOptions;
        keys.forEach((key) => expect(on[key]).toBe(true));

        const bad = new Song({ sections: [{}], chartOptions: Object.fromEntries(keys.map((key) => [key, 'yes'])) }).chartOptions;
        keys.forEach((key) => expect(bad[key]).toBe(false));
    });

    test('the Song file schema knows the three booleans', () => {
        keys.forEach((key) => {
            expect(songFileV2Schema.properties.chartOptions.properties[key]).toEqual({ type: 'boolean' });
        });
    });
});

describe('Delta display for maj7 (view only)', () => {
    const on = { chartDeltaForMaj7: true };

    test('off (default): chords print as stored', () => {
        expect(getChartDisplayValue('Cmaj7', 'chord', {})).toBe('Cmaj7');
    });

    test('on: the maj7 type becomes a bare delta, never delta-7', () => {
        ['Cmaj7', 'CMaj7', 'CM7', 'Cma7', 'C^7', 'C\u03947'].forEach((stored) => {
            expect(getChartDisplayValue(stored, 'chord', on)).toBe('C\u0394');
        });
        expect(getChartDisplayValue('Bbmaj7', 'chord', on)).toBe('Bb\u0394');
    });

    test('on: extensions and anything glued after the 7 are left alone', () => {
        ['Cmaj9', 'Cmaj13', 'Cmaj11', 'CM7add13', 'Cmaj7#11', 'Cmaj7no5', 'Cm7', 'C7', 'CM', 'Cmaj7sus4', 'Cmb6'].forEach((stored) => {
            expect(getChartDisplayValue(stored, 'chord', on)).toBe(stored);
        });
    });

    test('on: a slash bass is kept; %, empty and non-chord text are untouched', () => {
        expect(getChartDisplayValue('Cmaj7/E', 'chord', on)).toBe('C\u0394/E');
        expect(getChartDisplayValue('%', 'chord', on)).toBe('%');
        expect(getChartDisplayValue('', 'chord', on)).toBe('');
        expect(getChartDisplayValue('Ionian', 'mode', on)).toBe('Ionian');
        expect(getChartDisplayValue('Cmaj7', 'text', on)).toBe('Cmaj7');
    });

    test('on, with Strip Tonal roots and Add transposed root', () => {
        const section = new Section({ rootID: '3', sharps: false });

        expect(getChartDisplayValue('Cmaj7', 'chord', { ...on, stripTonalRoots: true })).toBe('\u0394');
        expect(getChartDisplayValue('Cmaj9', 'chord', { ...on, stripTonalRoots: true })).toBe('maj9');
        expect(getChartDisplayValue('Cmaj7', 'chord', { ...on, stripTonalRoots: true, addTransposedRootToChord: true }, { section }))
            .toBe("<b class='chartTransposedRoot'>C</b>\u0394");
    });

    test('the stored text is never changed', () => {
        const section = new Section({ chartChord: 'Cmaj7' });
        getChartDisplayValue(section.chartChord, 'chord', on);
        expect(section.chartChord).toBe('Cmaj7');
    });
});

describe('Chart Options groups for the it6 options', () => {
    function optionsHtmlFor(chartOptions) {
        return printChartOptions({
            chartOptions,
            getCurrentSection: () => new Section(),
            gSectionsCurrentIndex: 0,
            noteIDToNoteName: (noteID) => Constants.noteIDToNoteNameRaw(noteID)
        });
    }

    test('the two suggestion checkboxes are in the Tonal.js: Suggestions group, the delta box in its own display group', () => {
        const html = optionsHtmlFor({ tonalAssumePerfectFifth: true });
        const suggestions = html.slice(html.indexOf('Tonal.js: Suggestions'));

        expect(html).toContain("data-chart-option='tonalAssumePerfectFifth' checked");
        expect(html).toContain("data-chart-option='tonalHide_mb6'>");
        expect(suggestions.indexOf("data-chart-option='tonalAssumePerfectFifth'")).toBeGreaterThan(-1);
        expect(html).toContain('Chart: display');
        expect(html).toContain("data-chart-option='chartDeltaForMaj7'>");
        expect(html.indexOf("data-chart-option='chartDeltaForMaj7'")).toBeLessThan(html.indexOf('Tonal.js: Suggestions'));
    });

    test('chartDeltaForMaj7 shows checked when on', () => {
        expect(optionsHtmlFor({ chartDeltaForMaj7: true })).toContain("data-chart-option='chartDeltaForMaj7' checked");
    });
});
