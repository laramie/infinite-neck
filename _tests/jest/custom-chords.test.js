import { Note } from '../../Note.js';
import { Section } from '../../Section.js';
import { SectionNotes } from '../../SectionNotes.js';
import { Song } from '../../Song.js';
import { SongPersistence } from '../../SongPersistence.js';
import * as Globals from '../../globals.js';
import { getTonalForTable } from '../../TonalFunctions.js';
import { getDefaultChordTypeSymbols } from '../../ChartInput.js';
import { printChartOptions } from '../../section-printer.js';
import {
    parseCustomChordsText,
    formatCustomChordsText,
    formatCustomChordErrors,
    normalizeCustomChords,
    applyCustomChords
} from '../../CustomChords.js';
import { songFileV2Schema } from '../../bin/song-file-schema.js';
import * as Constants from '../../Constants.js';

const { Chord, ChordType } = globalThis.Tonal?.Chord ? globalThis.Tonal : await import('tonal');

// Sprint 161 it7: per-Song custom Tonal.js chord types (Song.customChords), edited as text on Chart > Options.

const MAJ7SUS2_LINE = 'maj7sus2, M7sus2 = 1P 2M 5P 7M';
const BASELINE_COUNT = ChordType.all().length;
const tableID = 'tblP46_1';

afterEach(() => {
    applyCustomChords([]);
});

function parsed(text) {
    const result = parseCustomChordsText(text);
    return { ...result, messages: formatCustomChordErrors(result.errors) };
}

describe('parseCustomChordsText', () => {
    test('one line gives the name, aliases and intervals', () => {
        const { chords, errors } = parsed(MAJ7SUS2_LINE);

        expect(errors).toEqual([]);
        expect(chords).toEqual([{ name: 'maj7sus2', aliases: ['M7sus2'], intervals: ['1P', '2M', '5P', '7M'] }]);
    });

    test('Greek delta names, extra spaces, commas between intervals, and blank lines are accepted', () => {
        const { chords, errors } = parsed('\n  maj7sus2 ,  M7sus2,\u0394sus2 =   1P, 2M   5P 7M \n\n');

        expect(errors).toEqual([]);
        expect(chords[0].aliases).toEqual(['M7sus2', '\u0394sus2']);
        expect(chords[0].intervals).toEqual(['1P', '2M', '5P', '7M']);
    });

    test('the M2 spelling of an interval is stored as Tonal names it (2M)', () => {
        expect(parsed('foo = 1P M2 M6').chords[0].intervals).toEqual(['1P', '2M', '6M']);
    });

    test('format and parse round-trip', () => {
        const text = `${MAJ7SUS2_LINE}\nfoo = 1P 3M 6M 9M`;
        const { chords } = parsed(text);

        expect(formatCustomChordsText(chords)).toBe(text);
        expect(parsed(formatCustomChordsText(chords)).chords).toEqual(chords);
    });

    test('empty text is no chords and no errors', () => {
        expect(parsed('')).toMatchObject({ chords: [], errors: [] });
        expect(parsed(undefined)).toMatchObject({ chords: [], errors: [] });
    });
});

describe('validation messages', () => {
    test('a missing = explains the grammar', () => {
        expect(parsed('maj7sus2 1P 2M 5P 7M').messages[0]).toMatch(/^Line 1: write each chord as: name, alias = intervals/);
    });

    test('a missing name', () => {
        expect(parsed(' = 1P 2M 5P').messages[0]).toMatch(/^Line 1: a chord name is missing/);
        expect(parsed('a, , b = 1P 2M 5P').messages[0]).toMatch(/^Line 1: a chord name is missing/);
    });

    test('an unknown interval', () => {
        expect(parsed('foo = 1P 2M 5X').messages[0]).toMatch(/^Line 1: "5X" is not a Tonal\.js interval/);
    });

    test('intervals must start with 1P and have at least two', () => {
        expect(parsed('foo = 2M 5P').messages[0]).toMatch(/must start with 1P/);
        expect(parsed('foo = 1P').messages[0]).toMatch(/at least 2 intervals/);
    });

    test('two intervals with the same pitch', () => {
        expect(parsed('foo = 1P 5P 12P').messages[0]).toMatch(/same pitch/);
    });

    test('names Tonal.js cannot parse back, or that would break the HTML', () => {
        expect(parsed('a<b = 1P 5P').messages[0]).toMatch(/must not contain/);
        expect(parsed('a/b = 1P 5P').messages[0]).toMatch(/must not contain/);
        expect(parsed('a b = 1P 5P').messages[0]).toMatch(/must not contain/);
        // "Cbfoo" reads as the root Cb
        expect(parsed('bfoo = 1P 3M 5P').messages[0]).toMatch(/Tonal\.js reads "Cbfoo" as root "Cb"/);
    });

    test('a name that is a built-in chord: the error repeats the built-in chord in the grammar', () => {
        const { chords, messages } = parsed('maj7 = 1P 2M 5P 7M');

        expect(chords).toEqual([]);
        expect(messages).toEqual(['Line 1: "maj7" is already a chord: maj7, \u0394, \u03947, ma7, M7, Maj7, ^7 = 1P 3M 5P 7M']);
    });

    test('an alias that is a built-in chord is also refused', () => {
        expect(parsed('foo, M7 = 1P 2M 5P 7M').messages[0]).toMatch(/"M7" is already a chord: maj7, /);
    });

    test('the same notes as a built-in chord: the error repeats the built-in chord', () => {
        const { messages } = parsed('mymaj7 = 1P 3M 5P 7M');

        expect(messages).toEqual(['Line 1: these notes are already a chord: maj7, \u0394, \u03947, ma7, M7, Maj7, ^7 = 1P 3M 5P 7M']);
    });

    test('a collision between two custom lines names the earlier chord, and later lines still report on their own line', () => {
        const { chords, messages } = parsed(`${MAJ7SUS2_LINE}\nM7sus2 = 1P 2M 5P 6M\nok = 1P 3M 6M 9M\nother = 1P 2M 5P 7M`);

        expect(chords.map((chord) => chord.name)).toEqual(['maj7sus2', 'ok']);
        expect(messages).toEqual([
            'Line 2: "M7sus2" is already a chord: maj7sus2, M7sus2 = 1P 2M 5P 7M',
            'Line 4: these notes are already a chord: maj7sus2, M7sus2 = 1P 2M 5P 7M'
        ]);
    });

    test('the same name listed twice on one line', () => {
        expect(parsed('foo, foo = 1P 2M 5P').messages[0]).toMatch(/listed twice/);
    });
});

describe('applyCustomChords (Tonal.js dictionary)', () => {
    const cdgb = ['C', 'D', 'G', 'B'];

    test('before: C D G B is not Cmaj7sus2; after: it is, first, and slash bass works', () => {
        expect(Chord.detect(cdgb)).not.toContain('Cmaj7sus2');

        applyCustomChords(parsed(MAJ7SUS2_LINE).chords);

        expect(Chord.detect(cdgb)[0]).toBe('Cmaj7sus2');
        expect(Chord.detect(['D', 'G', 'B', 'C'])[0]).toBe('Cmaj7sus2/D');
        expect(Chord.get('CM7sus2').notes).toEqual(cdgb);
        expect(Chord.get('Emaj7sus2').notes).toEqual(['E', 'F#', 'B', 'D#']);
    });

    test('applying twice does not duplicate the type (ChordType.add alone would)', () => {
        const { chords } = parsed(MAJ7SUS2_LINE);

        applyCustomChords(chords);
        applyCustomChords(chords);

        expect(ChordType.all().length).toBe(BASELINE_COUNT + 1);
    });

    test('a different Song gets a clean dictionary: the previous Song chord is gone', () => {
        applyCustomChords(parsed(MAJ7SUS2_LINE).chords);
        applyCustomChords(parsed('foo = 1P 3M 6M 9M').chords);

        expect(Chord.get('Cmaj7sus2').aliases).toEqual([]);
        expect(Chord.get('Cfoo').empty).toBe(false);
        expect(ChordType.all().length).toBe(BASELINE_COUNT + 1);
    });

    test('an empty list restores the built-in chords exactly', () => {
        const before = JSON.stringify(ChordType.all().map((chordType) => [chordType.name, chordType.aliases, chordType.intervals]));
        const detectBefore = JSON.stringify([Chord.detect(['C', 'E', 'G']), Chord.detect(['C', 'E', 'G', 'B']), Chord.detect(['E', 'G', 'B', 'C'])]);

        applyCustomChords(parsed(MAJ7SUS2_LINE).chords);
        applyCustomChords([]);

        expect(JSON.stringify(ChordType.all().map((chordType) => [chordType.name, chordType.aliases, chordType.intervals]))).toBe(before);
        expect(JSON.stringify([Chord.detect(['C', 'E', 'G']), Chord.detect(['C', 'E', 'G', 'B']), Chord.detect(['E', 'G', 'B', 'C'])])).toBe(detectBefore);
    });

    test('built-in chords keep their names (a collision was refused, not applied)', () => {
        const { chords } = parsed('maj7 = 1P 2M 5P 7M');

        applyCustomChords(chords);

        expect(Chord.get('Cmaj7').notes).toEqual(['C', 'E', 'G', 'B']);
    });

    test('a bad chord in a hand-edited file is skipped and reported, the good ones are applied', () => {
        const { applied, skipped } = applyCustomChords([
            { name: 'maj7', aliases: [], intervals: ['1P', '2M', '5P', '7M'] },
            { name: 'maj7sus2', aliases: ['M7sus2'], intervals: ['1P', '2M', '5P', '7M'] },
            { name: 'junk', aliases: [], intervals: ['1P', 'zz'] }
        ]);

        expect(applied.map((chord) => chord.name)).toEqual(['maj7sus2']);
        expect(skipped.map((entry) => entry.chord.name)).toEqual(['maj7', 'junk']);
        expect(Chord.get('Cmaj7sus2').aliases).toEqual(['maj7sus2', 'M7sus2']);
    });
});

describe('suggestions', () => {
    function sectionWithNamed(noteNames, rootID = 3) {
        const section = new Section({ rootID: `${rootID}`, rootIDLead: '-1', sharps: false });
        const namedNotes = Object.fromEntries(noteNames.map((noteName) => [
            noteName,
            { noteName, styleNum: Note.STYLENUM_NAMED, colorClass: 'noteTransparent' }
        ]));
        section.sectionNotesByTable = { [tableID]: new SectionNotes({ namedNotes }) };
        return section;
    }

    test('the Tonal picker suggestion for named notes D G B (Key C) gains Cmaj7sus2', () => {
        const song = { chartOptions: {} };
        expect(getTonalForTable(song, sectionWithNamed(['D', 'G', 'B']), tableID).chords).not.toContain('Cmaj7sus2');

        applyCustomChords(parsed(MAJ7SUS2_LINE).chords);

        expect(getTonalForTable(song, sectionWithNamed(['D', 'G', 'B']), tableID).chords[0]).toBe('Cmaj7sus2');
    });

    test('the Chart Input chord types include the custom chord, and its no5 spelling', () => {
        expect(getDefaultChordTypeSymbols()).not.toContain('maj7sus2');

        applyCustomChords(parsed(MAJ7SUS2_LINE).chords);

        expect(getDefaultChordTypeSymbols()).toContain('maj7sus2');
        expect(getDefaultChordTypeSymbols()).toContain('maj7sus2no5');
    });
});

describe('Song persistence and Globals.setSong', () => {
    test('defaults to none; malformed entries are cleaned; a good one is kept', () => {
        expect(new Song({ sections: [{}] }).customChords).toEqual([]);
        expect(normalizeCustomChords('nope')).toEqual([]);
        expect(normalizeCustomChords([null, { name: '' }, { name: 'x' }, { name: ' maj7sus2 ', aliases: ['M7sus2', 'M7sus2', 'maj7sus2', ''], intervals: ['1P', '2M'] }]))
            .toEqual([{ name: 'maj7sus2', aliases: ['M7sus2'], intervals: ['1P', '2M'] }]);
        expect(new Song({ sections: [{}], customChords: [{ name: 'maj7sus2', aliases: [], intervals: ['1P', '2M', '5P', '7M'] }] }).customChords).toHaveLength(1);
    });

    test('an empty list is not written to the Song file; a non-empty one is', () => {
        const empty = JSON.parse(JSON.stringify(new Song({ sections: [{}] }), SongPersistence.persistentSongFileReplacer));
        const full = JSON.parse(JSON.stringify(
            new Song({ sections: [{}], customChords: parsed(MAJ7SUS2_LINE).chords }), SongPersistence.persistentSongFileReplacer));

        expect('customChords' in empty).toBe(false);
        expect(full.customChords).toEqual([{ name: 'maj7sus2', aliases: ['M7sus2'], intervals: ['1P', '2M', '5P', '7M'] }]);
    });

    test('the Song file schema describes customChords', () => {
        const schema = songFileV2Schema.properties.customChords;

        expect(schema.type).toBe('array');
        expect(schema.items.required).toEqual(['name', 'aliases', 'intervals']);
        expect(schema.items.additionalProperties).toBe(false);
    });

    test('setSong installs the Song chords in Tonal.js, and the next Song replaces them', () => {
        Globals.setSong(new Song({ sections: [{}], customChords: parsed(MAJ7SUS2_LINE).chords }));
        expect(Chord.get('Cmaj7sus2').aliases).toEqual(['maj7sus2', 'M7sus2']);

        Globals.setSong(new Song({ sections: [{}] }));
        expect(Chord.get('Cmaj7sus2').aliases).toEqual([]);

        Globals.setSong(null);
        expect(ChordType.all().length).toBe(BASELINE_COUNT);
    });
});

describe('Chart Options textarea', () => {
    function optionsHtmlFor(customChords) {
        return printChartOptions({
            chartOptions: {},
            customChords,
            getCurrentSection: () => new Section(),
            gSectionsCurrentIndex: 0,
            noteIDToNoteName: (noteID) => Constants.noteIDToNoteNameRaw(noteID)
        });
    }

    test('shows the Song chords in the grammar, with a hidden red error label below it', () => {
        const html = optionsHtmlFor(parsed(MAJ7SUS2_LINE).chords);

        expect(html).toContain(`class='songCustomChordsTextarea'`);
        expect(html).toContain(`>${MAJ7SUS2_LINE}</textarea>`);
        expect(html.indexOf('songCustomChordsError')).toBeGreaterThan(html.indexOf('songCustomChordsTextarea'));
        expect(html).toMatch(/<div class='songCustomChordsError' role='alert' hidden><\/div>/);
    });

    test('is empty when the Song has no custom chords', () => {
        expect(optionsHtmlFor(undefined)).toMatch(/placeholder='[^']*'><\/textarea>/);
    });
});
