import { Note } from '../../Note.js';
import { Section } from '../../Section.js';
import { SectionNotes } from '../../SectionNotes.js';
import { Song } from '../../Song.js';
import { getTonalForTable, getTonalDetectOptions, describeTonalBass, TonalSourceSet, formatTonalBassMenuValue, getTonalBassMenuValue, getFirstTonalTableID, getTonalToggleMenuValue, midinumToScientificPitch } from '../../TonalFunctions.js';
import * as Constants from '../../Constants.js';
import { songFileV2Schema } from '../../bin/song-file-schema.js';
import { printChartOptions } from '../../section-printer.js';

// Sprint 161 it4: the Tonal "Bass note" setting (root / lowest / any), stored in Song.chartOptions.tonalBassMode.

const tableID = 'tblP46_1';

function songWith(tonalBassMode) {
    return { chartOptions: tonalBassMode === undefined ? undefined : { tonalBassMode } };
}

function createSection(sectionNotes, rootID = 3) {
    const section = new Section({ rootID: `${rootID}`, rootIDLead: '-1', sharps: false });
    section.sectionNotesByTable = { [tableID]: sectionNotes };
    return section;
}

function played(noteName, midinum, styleNum) {
    return { noteName, styleNum, midinum: `${midinum}`, row: '0', col: '0', colorClass: 'noteTransparent' };
}

function namedNotes(noteNames, rootName = '') {
    return Object.fromEntries(noteNames.map((noteName) => [
        noteName,
        { noteName, styleNum: Note.STYLENUM_NAMED, colorClass: noteName === rootName ? 'noteRoot' : 'noteTransparent' }
    ]));
}

describe('Constants.normalizeTonalBassMode', () => {
    test('accepts the three modes and turns anything else into root', () => {
        expect(Constants.TONAL_BASS_MODE_VALUES).toEqual(['root', 'lowest', 'any']);
        ['root', 'lowest', 'any'].forEach((mode) => expect(Constants.normalizeTonalBassMode(mode)).toBe(mode));
        [undefined, null, '', 'LOWEST', 'bogus', 7, {}].forEach((bad) => expect(Constants.normalizeTonalBassMode(bad)).toBe('root'));
    });
});

describe('getTonalDetectOptions', () => {
    test('reads Song.chartOptions, defaults to root, normalizes garbage, and an override wins', () => {
        expect(getTonalDetectOptions(undefined)).toEqual({ tonalBassMode: 'root', assumePerfectFifth: false, hide_mb6: false });
        expect(getTonalDetectOptions({})).toMatchObject({ tonalBassMode: 'root' });
        expect(getTonalDetectOptions(songWith('lowest'))).toMatchObject({ tonalBassMode: 'lowest' });
        expect(getTonalDetectOptions(songWith('any'))).toMatchObject({ tonalBassMode: 'any' });
        expect(getTonalDetectOptions(songWith('nope'))).toMatchObject({ tonalBassMode: 'root' });
        expect(getTonalDetectOptions(songWith('lowest'), { tonalBassMode: 'any' })).toMatchObject({ tonalBassMode: 'any' });
    });
});

describe('Song.chartOptions.tonalBassMode persistence', () => {
    test('a Song without the key gets root; each value persists; garbage normalizes', () => {
        expect(new Song({ sections: [{}] }).chartOptions.tonalBassMode).toBe('root');
        expect(new Song({ sections: [{}], chartOptions: {} }).chartOptions.tonalBassMode).toBe('root');
        ['root', 'lowest', 'any'].forEach((mode) => {
            expect(new Song({ sections: [{}], chartOptions: { tonalBassMode: mode } }).chartOptions.tonalBassMode).toBe(mode);
        });
        expect(new Song({ sections: [{}], chartOptions: { tonalBassMode: 'garbage' } }).chartOptions.tonalBassMode).toBe('root');
    });

    test('the Song file schema accepts the three values and rejects others', () => {
        const allowed = songFileV2Schema.properties.chartOptions.properties.tonalBassMode;
        expect(allowed.enum).toEqual(['root', 'lowest', 'any']);
    });
});

describe('getTonalForTable bass modes', () => {
    test('root (default) is unchanged: Key injected, and the result says so', () => {
        const section = createSection(new SectionNotes({ namedNotes: namedNotes(['E', 'G', 'C']) }));

        const result = getTonalForTable(songWith(), section, tableID);

        expect(result.tonalBassMode).toBe('root');
        expect(result.chords).toEqual(['CM', 'Em#5/C']);
        expect(result.chordDetectNotes).toEqual(result.normalizedNamedNotes);
        expect(describeTonalBass(result).isDefault).toBe(true);
    });

    test('lowest with SingleNote pitches gives the slash chord of the played bass, without injecting the Key', () => {
        const section = createSection(new SectionNotes({
            tonalSourceSet: TonalSourceSet.SINGLENOTE,
            playedNotes: [
                played('E', 52, Note.STYLENUM_SINGLE),
                played('G', 55, Note.STYLENUM_SINGLE),
                played('C', 60, Note.STYLENUM_SINGLE)
            ]
        }));

        const result = getTonalForTable(songWith('lowest'), section, tableID);

        expect(result.tonalBassMode).toBe('lowest');
        expect(result.chordDetectNotes).toEqual(['E3', 'G3', 'C4']);
        expect(result.chords).toContain('CM/E');
        expect(result.chords).not.toContain('CM');
    });

    test('lowest with TinyNote pitches ignores other styles and uses the lowest pitch of each pitch class', () => {
        const section = createSection(new SectionNotes({
            tonalSourceSet: TonalSourceSet.TINYNOTE,
            playedNotes: [
                played('G', 67, Note.STYLENUM_TINY),
                played('C', 72, Note.STYLENUM_TINY),
                played('G', 55, Note.STYLENUM_TINY),
                played('E', 64, Note.STYLENUM_TINY),
                played('F', 41, Note.STYLENUM_SINGLE)
            ]
        }));

        const result = getTonalForTable(songWith('lowest'), section, tableID);

        expect(result.chordDetectNotes).toEqual(['G3', 'E4', 'C5']);
        expect(result.chords).toContain('CM/G');
    });

    test('lowest with a placed noteRoot puts the root below the lowest played note', () => {
        const rootTable = 'BASS_1';
        const section = createSection(new SectionNotes({
            tonalSourceSet: TonalSourceSet.SINGLENOTE,
            playedNotes: [
                played('E', 52, Note.STYLENUM_SINGLE),
                played('G', 55, Note.STYLENUM_SINGLE),
                played('C', 60, Note.STYLENUM_SINGLE)
            ]
        }));
        section.sectionNotesByTable[rootTable] = new SectionNotes({ namedNotes: namedNotes(['C'], 'C') });

        const result = getTonalForTable(songWith('lowest'), section, tableID);

        expect(result.rootKey).toBe('C');
        expect(result.chordDetectNotes[0]).toBe('C3');
        expect(result.chords).toContain('CM');
        expect(result.tonalBassModeNote).toMatch(/noteRoot/);
    });

    test('lowest on NamedNote (no pitch) falls back to any, with a note', () => {
        const section = createSection(new SectionNotes({ namedNotes: namedNotes(['E', 'G', 'C']) }));

        const result = getTonalForTable(songWith('lowest'), section, tableID);

        expect(result.tonalBassModeRequested).toBe('lowest');
        expect(result.tonalBassMode).toBe('any');
        expect(result.tonalBassModeNote).toMatch(/MIDI/);
        expect(result.chords).toContain('CM');
        const described = describeTonalBass(result);
        expect(described.text).toBe('bass:lowest\u2192any');
        expect(described.isDefault).toBe(false);
    });

    test('lowest falls back to any when a played note has no usable midinum', () => {
        const section = createSection(new SectionNotes({
            tonalSourceSet: TonalSourceSet.SINGLENOTE,
            playedNotes: [
                played('C', 60, Note.STYLENUM_SINGLE),
                { ...played('E', 64, Note.STYLENUM_SINGLE), midinum: '' },
                played('G', 67, Note.STYLENUM_SINGLE)
            ]
        }));

        const result = getTonalForTable(songWith('lowest'), section, tableID);

        expect(result.tonalBassMode).toBe('any');
        expect(result.chords).toContain('CM');
    });

    test('any tries every note as the bass, root-position readings first', () => {
        const section = createSection(new SectionNotes({ namedNotes: namedNotes(['E', 'G', 'C']) }));

        const result = getTonalForTable(songWith('any'), section, tableID);

        expect(result.tonalBassMode).toBe('any');
        expect(result.chords).toContain('CM');
        expect(result.chords).toContain('CM/E');
        expect(result.chords).toContain('CM/G');
        const firstSlash = result.chords.findIndex((name) => name.includes('/'));
        expect(result.chords.slice(firstSlash).some((name) => !name.includes('/'))).toBe(false);
        expect(describeTonalBass(result).text).toBe('bass:any');
    });

    test('any with a placed noteRoot behaves as root', () => {
        const rootTable = 'BASS_1';
        const section = createSection(new SectionNotes({ namedNotes: namedNotes(['E', 'G', 'C']) }));
        section.sectionNotesByTable[rootTable] = new SectionNotes({ namedNotes: namedNotes(['E'], 'E') });

        const result = getTonalForTable(songWith('any'), section, tableID);

        expect(result.rootKey).toBe('E');
        expect(result.tonalBassMode).toBe('root');
        expect(result.tonalBassModeNote).toMatch(/noteRoot/);
    });

    test('modes keep the Key as tonic whatever the bass mode', () => {
        const section = createSection(new SectionNotes({ namedNotes: namedNotes(['C', 'D', 'E', 'F', 'G', 'A', 'B']) }));

        const rootScales = getTonalForTable(songWith('root'), section, tableID).scale;
        expect(rootScales.length).toBeGreaterThan(0);
        ['lowest', 'any'].forEach((mode) => {
            expect(getTonalForTable(songWith(mode), section, tableID).scale).toEqual(rootScales);
        });
    });
});

describe('tonalBassModeReason (why a table does not use the requested mode)', () => {
    test('Named: named-source; Single or Tiny with no played notes: no-played-notes; a note without midinum: missing-midi', () => {
        const named = createSection(new SectionNotes({ namedNotes: namedNotes(['E', 'G', 'C']) }));
        expect(getTonalForTable(songWith('lowest'), named, tableID).tonalBassModeReason).toBe('named-source');

        [TonalSourceSet.SINGLENOTE, TonalSourceSet.TINYNOTE].forEach((source) => {
            const empty = createSection(new SectionNotes({ tonalSourceSet: source }));
            const result = getTonalForTable(songWith('lowest'), empty, tableID);
            expect(result.tonalBassMode).toBe('any');
            expect(result.tonalBassModeReason).toBe('no-played-notes');
            expect(result.tonalBassModeNote).toMatch(/no played notes/);
        });

        const noMidi = createSection(new SectionNotes({
            tonalSourceSet: TonalSourceSet.SINGLENOTE,
            playedNotes: [played('C', 60, Note.STYLENUM_SINGLE), { ...played('E', 64, Note.STYLENUM_SINGLE), midinum: '' }]
        }));
        expect(getTonalForTable(songWith('lowest'), noMidi, tableID).tonalBassModeReason).toBe('missing-midi');
    });

    test('no reason when the table follows the request; noteRoot reasons are coded', () => {
        const tiny = createSection(new SectionNotes({
            tonalSourceSet: TonalSourceSet.TINYNOTE,
            playedNotes: [played('C', 48, Note.STYLENUM_TINY), played('E', 52, Note.STYLENUM_TINY), played('G', 55, Note.STYLENUM_TINY)]
        }));
        expect(getTonalForTable(songWith('lowest'), tiny, tableID).tonalBassModeReason).toBe('');
        expect(getTonalForTable(songWith('root'), tiny, tableID).tonalBassModeReason).toBe('');

        const rootTable = 'BASS_1';
        const forced = createSection(new SectionNotes({ namedNotes: namedNotes(['E', 'G', 'C']) }));
        forced.sectionNotesByTable[rootTable] = new SectionNotes({ namedNotes: namedNotes(['E'], 'E') });
        expect(getTonalForTable(songWith('any'), forced, tableID).tonalBassModeReason).toBe('noteRoot-forces');

        const below = createSection(new SectionNotes({
            tonalSourceSet: TonalSourceSet.SINGLENOTE,
            playedNotes: [played('E', 52, Note.STYLENUM_SINGLE), played('G', 55, Note.STYLENUM_SINGLE), played('C', 60, Note.STYLENUM_SINGLE)]
        }));
        below.sectionNotesByTable[rootTable] = new SectionNotes({ namedNotes: namedNotes(['C'], 'C') });
        expect(getTonalForTable(songWith('lowest'), below, tableID).tonalBassModeReason).toBe('noteRoot-below');
    });

    test('describeTonalBass carries the reason', () => {
        expect(describeTonalBass({ tonalBassModeReason: 'no-played-notes' }).reason).toBe('no-played-notes');
        expect(describeTonalBass({}).reason).toBe('');
    });
});

describe('describeTonalBass', () => {
    test('defaults to root and is the default; explains a fallback in the title', () => {
        expect(describeTonalBass({}).isDefault).toBe(true);
        expect(describeTonalBass({}).text).toBe('bass:root');

        const fallback = describeTonalBass({
            tonalBassModeRequested: 'lowest',
            tonalBassMode: 'any',
            tonalBassModeNote: 'no pitch',
            rootKey: 'C',
            rootKeySource: 'Key'
        });
        expect(fallback.title).toContain('Tonal bass note: lowest');
        expect(fallback.title).toContain('in effect: any');
        expect(fallback.title).toContain('no pitch');
        expect(fallback.title).toContain('modes use Key C');
    });
});

describe('Chart Options "Tonal.js: Suggestions" group', () => {
    function optionsHtmlFor(chartOptions) {
        const song = {
            chartOptions,
            getCurrentSection: () => new Section(),
            gSectionsCurrentIndex: 0,
            noteIDToNoteName: (noteID) => Constants.noteIDToNoteNameRaw(noteID)
        };
        return printChartOptions(song);
    }

    test('renders the heading and a bass select, root selected by default, after the Add transposed root box', () => {
        const html = optionsHtmlFor({});

        expect(html).toContain('Tonal.js: Suggestions');
        expect(html).toContain("class='songChartTonalBassModeSelect'");
        expect(html).toContain("data-chart-option='tonalBassMode'");
        expect(html).toMatch(/<option value='root'[^>]* selected>/);
        expect(html.indexOf("data-chart-option='addTransposedRootToChord'")).toBeLessThan(html.indexOf('Tonal.js: Suggestions'));
    });

    test('selects the Song value', () => {
        expect(optionsHtmlFor({ tonalBassMode: 'lowest' })).toMatch(/<option value='lowest'[^>]* selected>/);
        expect(optionsHtmlFor({ tonalBassMode: 'any' })).toMatch(/<option value='any'[^>]* selected>/);
    });
});

describe('Sprint 161 it9: command-menu values', () => {
    const songFor = (tonalBassMode, extra = {}) => ({
        chartOptions: { tonalBassMode, ...extra },
        myTunings: [{ baseID: 'P46_1' }, { baseID: 'P40_2' }],
        wirings: []
    });

    test('formatTonalBassMenuValue shows requested, or requested>effective (HTML-safe)', () => {
        expect(formatTonalBassMenuValue('lowest', 'lowest')).toBe('lowest');
        expect(formatTonalBassMenuValue('lowest')).toBe('lowest');
        expect(formatTonalBassMenuValue('lowest', 'any')).toBe('lowest&gt;any');
        expect(formatTonalBassMenuValue('any', 'root')).toBe('any&gt;root');
        expect(formatTonalBassMenuValue('bogus', undefined)).toBe('root');
    });

    test('getTonalBassMenuValue is the Song choice without a table, and the mode in effect with one', () => {
        const named = createSection(new SectionNotes({ namedNotes: namedNotes(['C', 'E', 'G']) }));
        const single = createSection(new SectionNotes({
            tonalSourceSet: TonalSourceSet.SINGLENOTE,
            playedNotes: [played('E', 52, Note.STYLENUM_SINGLE), played('G', 55, Note.STYLENUM_SINGLE)]
        }));
        const noNotes = createSection(new SectionNotes({ tonalSourceSet: TonalSourceSet.TINYNOTE }));

        expect(getTonalBassMenuValue(songFor('lowest'), null, '')).toBe('lowest');
        expect(getTonalBassMenuValue(songFor('lowest'), named, '')).toBe('lowest');
        expect(getTonalBassMenuValue(songFor('root'), named, tableID)).toBe('root');
        expect(getTonalBassMenuValue(songFor('any'), named, tableID)).toBe('any');
        expect(getTonalBassMenuValue(songFor('lowest'), named, tableID)).toBe('lowest&gt;any');
        expect(getTonalBassMenuValue(songFor('lowest'), single, tableID)).toBe('lowest');
        expect(getTonalBassMenuValue(songFor('lowest'), noNotes, tableID)).toBe('lowest&gt;any');
    });

    test('a placed noteRoot forces Any to Root', () => {
        const rooted = createSection(new SectionNotes({ namedNotes: namedNotes(['C', 'E', 'G'], 'C') }));
        expect(getTonalBassMenuValue(songFor('any'), rooted, tableID)).toBe('any&gt;root');
    });

    test('getFirstTonalTableID skips wired display tables and is empty with no Instrument', () => {
        expect(getFirstTonalTableID(songFor('root'))).toBe('tblP46_1');
        expect(getFirstTonalTableID({ ...songFor('root'), wirings: [{ tablename: 'tblP46_1' }] })).toBe('tblP40_2');
        expect(getFirstTonalTableID({ myTunings: [] })).toBe('');
        expect(getFirstTonalTableID(undefined)).toBe('');
    });

    test('getTonalToggleMenuValue is true only for an explicit true', () => {
        expect(getTonalToggleMenuValue(undefined, 'tonalHide_mb6')).toBe('false');
        expect(getTonalToggleMenuValue({ chartOptions: {} }, 'tonalHide_mb6')).toBe('false');
        expect(getTonalToggleMenuValue({ chartOptions: { tonalHide_mb6: true } }, 'tonalHide_mb6')).toBe('true');
        expect(getTonalToggleMenuValue({ chartOptions: { tonalHide_mb6: 'true' } }, 'tonalHide_mb6')).toBe('false');
    });
});

describe('Sprint 161 it10: midinumToScientificPitch (the note-clicked caption)', () => {
    test('spells a MIDI number the way Tonal.js does', () => {
        expect(midinumToScientificPitch(69)).toBe('A4');
        expect(midinumToScientificPitch('69')).toBe('A4');
        expect(midinumToScientificPitch(60)).toBe('C4');
        expect(midinumToScientificPitch(61)).toBe('Db4');
        expect(midinumToScientificPitch(21)).toBe('A0');
        expect(midinumToScientificPitch(0)).toBe('C-1');
        expect(midinumToScientificPitch(127)).toBe('G9');
    });

    test('gives an empty string for anything that is not 0..127', () => {
        [undefined, null, '', 'abc', -1, 128, 60.5, '6x'].forEach((bad) => expect(midinumToScientificPitch(bad)).toBe(''));
    });
});
