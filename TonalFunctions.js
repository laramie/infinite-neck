import * as Constants from './Constants.js';
import { Note } from './Note.js';

const { Chord } = globalThis.Tonal?.Chord
    ? globalThis.Tonal
    : await import('tonal');
const { Scale } = globalThis.Tonal?.Scale
    ? globalThis.Tonal
    : await import('tonal');
const { Key } = globalThis.Tonal?.Key
    ? globalThis.Tonal
    : await import('tonal');
const { Note: TonalNote } = globalThis.Tonal?.Note
    ? globalThis.Tonal
    : await import('tonal');
const { Midi } = globalThis.Tonal?.Midi
    ? globalThis.Tonal
    : await import('tonal');

export const TonalSourceSet = Object.freeze({
    NAMEDNOTE: 'NamedNote',
    SINGLENOTE: 'SingleNote',
    TINYNOTE: 'TinyNote'
});

const BASS = Constants.TONAL_BASS_MODE;

/** Sprint 161 it4: the Tonal detection settings in effect for a Song.  One place reads `Song.chartOptions`, so the five
 *  getTonalForTable call sites (pickers, Section Printer, headless dump) need no new argument.
 *  `overrides` (for tests, or a future per-table value) wins over the Song. */
export function getTonalDetectOptions(theSong, overrides = {}) {
    const requested = overrides?.tonalBassMode !== undefined ? overrides.tonalBassMode : theSong?.chartOptions?.tonalBassMode;
    const pick = (key) => (overrides?.[key] !== undefined ? overrides[key] : theSong?.chartOptions?.[key]) === true;
    return {
        tonalBassMode: Constants.normalizeTonalBassMode(requested),
        assumePerfectFifth: pick('tonalAssumePerfectFifth'),
        hide_mb6: pick('tonalHide_mb6')
    };
}

/** The options object Chord.detect understands.  `assumePerfectFifth` names C E B as Cmaj7 (not Cmaj7no5); `exclude` drops a chord type at the source. */
function toTonalDetectOptions(settings) {
    const tonalOptions = {};
    if (settings.assumePerfectFifth) {
        tonalOptions.assumePerfectFifth = true;
    }
    if (settings.hide_mb6) {
        tonalOptions.exclude = ['mb6'];
    }
    return tonalOptions;
}

/** True when the chord name's type is a `...no5` type (C7no5, Cmaj7no5, Cm7no5/E). */
function isNo5ChordName(chordName) {
    const chordType = Chord.tokenize(chordName)[1] || '';
    return chordType.endsWith('no5');
}

/** With assumePerfectFifth, Tonal still lists the real `7no5`/`9no5`/`13no5` types (C E Bb gives ['C7no5','C7']).  Drop the no5 names
 *  whenever a reading without one remains; never empty the list. */
export function filterNo5Suggestions(chords) {
    const kept = chords.filter((chordName) => !isNo5ChordName(chordName));
    return kept.length > 0 ? kept : chords;
}

export function getChord(chordNameString){
    return Chord.get(chordNameString);
}
export function getMode(modeNameString){
    return Scale.get(modeNameString);
}

/** Returns `noteName` if Tonal.js can parse it as a note (e.g. 'Eb', 'F#'), else ''.
 *  Boundary guard: display strings such as 'E<small>&#9837;</small>' or 'E\u266D' must never reach Chord.detect / Scale.detect,
 *  where Tonal silently ignores them and picks the wrong bass. */
function toTonalSafeNoteName(noteName){
    const name = `${noteName ?? ''}`.trim();
    return name && !TonalNote.get(name).empty ? name : '';
}

/** `theSong` is kept for the call-site signature; note names for Tonal come from raw IDs, never from the Song's display names. */
export function getTonalForTable(theSong, section, tablename, options = {}){
    let result = {};
    const applyWesternFilter = options.filterWesternScales !== false;
    let rootKey = toTonalSafeNoteName(Constants.noteIDToTonalName(section.rootID));
    result.rootKey = rootKey;
    result.rootKeySource = 'Key';
    let sectionNoteRootResult = section.getNoteRoot(tablename);//search order: tablename has a Note with `"colorClass": "noteRoot"`, then any other table in section (order: namedNotes, playedNotes, then recordedNotes), and pass back the "noteName" and the tablename, or null if nobody had it.
    if (sectionNoteRootResult){
        rootKey = toTonalSafeNoteName(sectionNoteRootResult.noteName);
        result.rootKey = rootKey;
        result.rootKeySource = 'noteRoot';
        result.noteRootTablename = sectionNoteRootResult.tablename; 
    }
    let tableSectionNotes = section.sectionNotesByTable?.[tablename] || null;
    let tonalSourceSet = getEffectiveTonalSourceSet(tableSectionNotes);
    
    // For TinyNote, use LeadKey as the tonal root if it differs from Key and no noteRoot is placed
    if (tonalSourceSet === TonalSourceSet.TINYNOTE && !sectionNoteRootResult) {
        const leadID = Number.parseInt(section.rootIDLead, 10);
        const leadKey = Number.isInteger(leadID) && leadID >= 0 ? toTonalSafeNoteName(Constants.noteIDToTonalName(leadID)) : '';  // rootIDLead -1 means "follow Key"
        if (leadKey && leadKey !== rootKey) {
            rootKey = leadKey;
            result.rootKey = rootKey;
            result.rootKeySource = 'LeadKey';
        }
    }
    
    let namedNotes = collectTonalSourceNoteNames(tableSectionNotes, tonalSourceSet).filter(toTonalSafeNoteName);
    let noteNamesForDetection = namedNotes.slice();
    if (result.rootKey && !noteNamesForDetection.includes(result.rootKey)) {
        noteNamesForDetection.unshift(result.rootKey);
    }
    // Modes always use the Key-injected pitch classes (a mode needs a tonic), whatever the bass mode.
    let normalizedNamedNotes = normalizeChord(noteNamesForDetection, rootKey);
    const detectSettings = getTonalDetectOptions(theSong, options);
    const requestedBassMode = detectSettings.tonalBassMode;
    const detectArgs = {
        requestedBassMode,
        tonalSourceSet,
        tableSectionNotes,
        rootKey,
        hasNoteRoot: !!sectionNoteRootResult,
        namedNotes,
        normalizedNamedNotes
    };
    let chordDetection = detectChordsForBassMode({ ...detectArgs, tonalOptions: toTonalDetectOptions(detectSettings) });
    const tonalFilters = [];
    if (detectSettings.assumePerfectFifth) {
        tonalFilters.push('assume perfect fifth');
    }
    if (detectSettings.hide_mb6) {
        tonalFilters.push('mb6 hidden');
        if (chordDetection.chords.length === 0) {
            // Never leave the User with nothing: if mb6 was the only reading, show it.
            chordDetection = detectChordsForBassMode({ ...detectArgs, tonalOptions: toTonalDetectOptions({ ...detectSettings, hide_mb6: false }) });
            tonalFilters[tonalFilters.length - 1] = 'mb6 shown (only reading)';
        }
    }
    let chords = detectSettings.assumePerfectFifth ? filterNo5Suggestions(chordDetection.chords) : chordDetection.chords;
    result.tonalFilters = tonalFilters;
    result.tonalAssumePerfectFifth = detectSettings.assumePerfectFifth;
    result.tonalHide_mb6 = detectSettings.hide_mb6;
    result.normalizedNamedNotes = normalizedNamedNotes;
    result.scale = [];
    if (Array.isArray(result.normalizedNamedNotes) && result.normalizedNamedNotes.length > 0) {
        let worldScales = Scale.detect(result.normalizedNamedNotes, { tonic: rootKey });
        result.scale = applyWesternFilter ? filterWesternScales(worldScales) : worldScales;
    }
    result.chords = chords;
    result.chord = tableSectionNotes ? tableSectionNotes.chord : "";
    result.mode = tableSectionNotes ? tableSectionNotes.mode : "";
    result.tonalSourceSet = tonalSourceSet;
    result.tonalBassMode = chordDetection.effectiveBassMode;
    result.tonalBassModeRequested = requestedBassMode;
    result.tonalBassModeNote = chordDetection.note;
    result.tonalBassModeReason = chordDetection.reason;
    result.chordDetectNotes = chordDetection.notes;
    return result;
}

/** What Chord.detect is given, and which reading of each bass mode applies.  Returns { chords, effectiveBassMode, note, reason, notes }:
 *  `notes` is exactly what was sent to Chord.detect (for ANY, the pitch classes it rotated), `note` explains a fallback or an override,
 *  `reason` is the same as a code for the GUI: 'named-source' | 'no-played-notes' | 'missing-midi' | 'noteRoot-forces' | 'noteRoot-below' | ''.
 *
 *  ROOT    today's behaviour: pitch classes, Key (or noteRoot / LeadKey) injected and rotated first.
 *  LOWEST  no injection: played notes as MIDI-pitched names (C3, E4 ...), lowest first.  Needs a MIDI number on every played
 *          note of the source set; NamedNote has none, so it falls back to ANY.  A placed noteRoot is given a pitch just below the
 *          lowest played note, so it is still the bass.
 *  ANY     no injection: each note is tried as the bass, results merged with root-position readings first.  A placed noteRoot
 *          still forces the bass (it behaves as ROOT). */
function detectChordsForBassMode({ requestedBassMode, tonalSourceSet, tableSectionNotes, rootKey, hasNoteRoot, namedNotes, normalizedNamedNotes, tonalOptions = {} }) {
    const asRoot = (note = '', reason = '') => ({
        chords: Chord.detect(normalizedNamedNotes, tonalOptions),
        effectiveBassMode: BASS.ROOT,
        note,
        reason,
        notes: normalizedNamedNotes
    });
    if (requestedBassMode === BASS.ROOT) {
        return asRoot();
    }

    let note = '';
    let reason = '';
    if (requestedBassMode === BASS.LOWEST) {
        const styleNum = styleNumForSourceSet(tonalSourceSet);
        const pitched = collectPlayedPitchesByStyle(tableSectionNotes, styleNum);
        if (pitched) {
            return detectLowest(pitched, rootKey, hasNoteRoot, tonalOptions);
        }
        if (tonalSourceSet === TonalSourceSet.NAMEDNOTE) {
            note = 'lowest needs MIDI pitch; named notes have none, so every note was tried as the bass';
            reason = 'named-source';
        } else if (countPlayedNotesByStyle(tableSectionNotes, styleNum) === 0) {
            note = 'there are no played notes of this source set, so every note was tried as the bass';
            reason = 'no-played-notes';
        } else {
            note = 'some played notes have no MIDI number, so every note was tried as the bass';
            reason = 'missing-midi';
        }
    }

    // BASS.ANY (requested, or the fallback from LOWEST)
    if (hasNoteRoot) {
        return asRoot('noteRoot forces the bass', 'noteRoot-forces');
    }
    const pitchClasses = normalizeChord(namedNotes, rootKey);
    return {
        chords: detectWithEveryBass(pitchClasses, tonalOptions),
        effectiveBassMode: BASS.ANY,
        note,
        reason,
        notes: pitchClasses
    };
}

function styleNumForSourceSet(tonalSourceSet) {
    if (tonalSourceSet === TonalSourceSet.SINGLENOTE) {
        return Note.STYLENUM_SINGLE;
    }
    if (tonalSourceSet === TonalSourceSet.TINYNOTE) {
        return Note.STYLENUM_TINY;
    }
    return null;
}

/** How many played notes of one style the table has (with a note name), whether or not they have MIDI numbers. */
function countPlayedNotesByStyle(sectionNotes, styleNum) {
    return (sectionNotes?.playedNotes || []).filter((noteObj) => noteObj && noteObj.styleNum === styleNum && noteObj.noteName).length;
}

/** The played notes of one style as MIDI numbers, or null when there are none or any lacks a usable number. */
function collectPlayedPitchesByStyle(sectionNotes, styleNum) {
    if (styleNum === null) {
        return null;
    }
    const midinums = [];
    for (const noteObj of (sectionNotes?.playedNotes || [])) {
        if (!noteObj || noteObj.styleNum !== styleNum || !noteObj.noteName) {
            continue;
        }
        const midinum = Number.parseInt(noteObj.midinum, 10);
        if (!Number.isInteger(midinum) || midinum < 0 || midinum > 127) {
            return null;
        }
        midinums.push(midinum);
    }
    return midinums.length > 0 ? midinums : null;
}

function detectLowest(midinums, rootKey, hasNoteRoot, tonalOptions = {}) {
    // One entry per pitch class, at its lowest pitch (duplicates of a class at other octaves do not change the chord).
    const lowestByClass = new Map();
    midinums.forEach((midinum) => {
        const pitchClass = midinum % 12;
        if (!lowestByClass.has(pitchClass) || midinum < lowestByClass.get(pitchClass)) {
            lowestByClass.set(pitchClass, midinum);
        }
    });
    let note = '';
    const rootChroma = hasNoteRoot && rootKey ? TonalNote.get(rootKey).chroma : null;
    if (Number.isInteger(rootChroma)) {
        const lowestMidinum = Math.min(...lowestByClass.values());
        const below = (((lowestMidinum - rootChroma) % 12) + 12) % 12;  // 0 means the lowest played note already is the root
        if (below > 0 && lowestMidinum - below >= 0) {
            lowestByClass.set(rootChroma, lowestMidinum - below);
            note = 'noteRoot was placed just below the lowest played pitch, so it is the bass';
        }
    }
    const names = [...lowestByClass.values()]
        .sort((left, right) => left - right)
        .map((midinum) => Midi.midiToNoteName(midinum));
    return {
        chords: Chord.detect(names, tonalOptions),
        effectiveBassMode: BASS.LOWEST,
        note,
        reason: note ? 'noteRoot-below' : '',
        notes: names
    };
}

/** Chord.detect once per candidate bass; root-position readings (no slash) first, then slash chords, no duplicates. */
function detectWithEveryBass(pitchClasses, tonalOptions = {}) {
    const merged = [];
    pitchClasses.forEach((_, index) => {
        const rotated = pitchClasses.slice(index).concat(pitchClasses.slice(0, index));
        merged.push(...Chord.detect(rotated, tonalOptions));
    });
    const unique = [...new Set(merged)];
    return unique.filter((name) => !name.includes('/')).concat(unique.filter((name) => name.includes('/')));
}

/** What to tell the User about the bass mode behind a getTonalForTable result (Tonal bass pop-up, button tooltip).
 *  `isDefault` is true when plain ROOT behaviour is in effect.  The extras feed the pop-up: `noteCount` / `notes` are what Chord.detect
 *  was given, `fallbackNote` explains an override, `filters` / the two booleans are the Song's suggestion filters in effect,
 *  `modesNote` says which Key the modes use. */
export function describeTonalBass(tonalResult = {}) {
    const requested = Constants.normalizeTonalBassMode(tonalResult.tonalBassModeRequested);
    const effective = Constants.normalizeTonalBassMode(tonalResult.tonalBassMode);
    const text = effective === requested ? `bass:${effective}` : `bass:${requested}\u2192${effective}`;
    const notes = Array.isArray(tonalResult.chordDetectNotes) ? tonalResult.chordDetectNotes.slice() : [];
    const filters = Array.isArray(tonalResult.tonalFilters) ? tonalResult.tonalFilters.slice() : [];
    const modesNote = tonalResult.rootKey ? `modes use ${tonalResult.rootKeySource || 'Key'} ${tonalResult.rootKey}` : '';
    const title = [
        `Tonal bass note: ${requested}`,
        effective === requested ? '' : `in effect: ${effective}`,
        tonalResult.tonalBassModeNote || '',
        filters.length ? `filters: ${filters.join(', ')}` : '',
        modesNote
    ].filter(Boolean).join('; ');
    return {
        text, title, effective, requested,
        isDefault: requested === BASS.ROOT && effective === BASS.ROOT,
        noteCount: notes.length,
        notes,
        fallbackNote: tonalResult.tonalBassModeNote || '',
        reason: tonalResult.tonalBassModeReason || '',
        filters,
        assumePerfectFifth: tonalResult.tonalAssumePerfectFifth === true,
        hide_mb6: tonalResult.tonalHide_mb6 === true,
        modesNote
    };
}

/** Sprint 161 it9: a bass mode for a command-menu caption.  `lowest` when the table follows the Song's choice, `lowest&gt;any` (HTML-safe,
 *  captions are HTML) when the table uses another mode. */
/** Sprint 161 it10: a MIDI number as scientific pitch notation, spelled as Tonal.js spells it (69 -> 'A4', 61 -> 'Db4'), the form
 *  `Lowest` sends to Chord.detect.  '' for anything that is not an integer 0..127. */
export function midinumToScientificPitch(midinum) {
    const text = `${midinum ?? ''}`.trim();
    if (!/^\d+$/.test(text)) {
        return '';
    }
    const value = Number.parseInt(text, 10);
    return value >= 0 && value <= 127 ? Midi.midiToNoteName(value) : '';
}

export function formatTonalBassMenuValue(requested, effective = requested) {
    const requestedMode = Constants.normalizeTonalBassMode(requested);
    const effectiveMode = Constants.normalizeTonalBassMode(effective);
    return requestedMode === effectiveMode ? requestedMode : `${requestedMode}&gt;${effectiveMode}`;
}

/** Sprint 161 it9: the table ID (`tbl...`) of the first Instrument that Tonal works on, or '' when the Song has none.
 *  Display-only wired tables are skipped, as the Tonal plugin does. */
export function getFirstTonalTableID(theSong) {
    const wiredTables = new Set((theSong?.wirings || []).map((wiring) => wiring?.tablename).filter(Boolean));
    const tuning = (theSong?.myTunings || []).find((candidate) => candidate && candidate.baseID
        && !wiredTables.has(`${Constants.TABLE_ID_PREFIX}${candidate.baseID}`));
    return tuning ? `${Constants.TABLE_ID_PREFIX}${tuning.baseID}` : '';
}

/** Sprint 161 it9: the bass mode for a menu caption.  With a Section and a table the value is the one in effect for that table
 *  (`lowest&gt;any`); without them it is the Song's choice. */
export function getTonalBassMenuValue(theSong, section, tablename) {
    const requested = getTonalDetectOptions(theSong).tonalBassMode;
    if (!section || !tablename) {
        return requested;
    }
    const tonalBass = describeTonalBass(getTonalForTable(theSong, section, tablename));
    return formatTonalBassMenuValue(tonalBass.requested, tonalBass.effective);
}

/** Sprint 161 it9: the Song's two Tonal checkboxes that the command menus toggle, with the words used in results. */
export const TONAL_TOGGLE_OPTIONS = Object.freeze({
    tonalAssumePerfectFifth: 'assume perfect 5th',
    tonalHide_mb6: 'hide mb6 chords'
});

/** Sprint 161 it9: `true` / `false` for one of the Song's Tonal checkboxes (`tonalAssumePerfectFifth`, `tonalHide_mb6`), for menu captions. */
export function getTonalToggleMenuValue(theSong, optionName) {
    return `${theSong?.chartOptions?.[optionName] === true}`;
}

export function getEffectiveTonalSourceSet(sectionNotes){
    const tonalSourceSet = sectionNotes?.tonalSourceSet || "";
    switch (tonalSourceSet) {
        case TonalSourceSet.SINGLENOTE:
        case TonalSourceSet.TINYNOTE:
        case TonalSourceSet.NAMEDNOTE:
            return tonalSourceSet;
        default:
            return TonalSourceSet.NAMEDNOTE;
    }
}

function collectTonalSourceNoteNames(sectionNotes, tonalSourceSet) {
    switch (tonalSourceSet) {
        case TonalSourceSet.SINGLENOTE:
            return collectPlayedNoteNamesByStyle(sectionNotes, Note.STYLENUM_SINGLE);
        case TonalSourceSet.TINYNOTE:
            return collectPlayedNoteNamesByStyle(sectionNotes, Note.STYLENUM_TINY);
        case TonalSourceSet.NAMEDNOTE:
        default:
            return collectNamedNoteNames(sectionNotes);
    }
}

function collectNamedNoteNames(sectionNotes) {
    let noteNames = [];
    Object.entries(sectionNotes?.namedNotes || {}).forEach(([noteName, noteObj]) => {
        if (noteObj && Object.keys(noteObj).length > 0) {
            noteNames.push(noteName);
        }
    });
    return noteNames;
}

function collectPlayedNoteNamesByStyle(sectionNotes, styleNum) {
    let noteNames = [];
    (sectionNotes?.playedNotes || []).forEach((noteObj) => {
        if (noteObj && noteObj.styleNum === styleNum && noteObj.noteName) {
            noteNames.push(noteObj.noteName);
        }
    });
    return noteNames;
}


function normalizeChord(arr, rootKey) {
  const unique = [...new Set(arr)];
  const sorted = unique.slice().sort(
    (a, b) => Constants.NOTE_NAMES_ARRAY.indexOf(a) - Constants.NOTE_NAMES_ARRAY.indexOf(b)
  );
  // Rotate so rootKey is first
  const idx = sorted.indexOf(rootKey);
  if (idx === -1) return sorted; // rootKey not found
  return sorted.slice(idx).concat(sorted.slice(0, idx));
}

//========== Scale.detect has a silly amount of scales from around the world.  Filter it for Western. ==========

// Define your allowed Western scale types
const westernScales = [
  "major", "minor", 
  "ionian", "dorian", "phrygian", "lydian", "mixolydian", "aeolian", "locrian",
  "major pentatonic", "minor pentatonic", "blues", "double harmonic minor", "major blues", "minor blues",
  "harmonic minor", "melodic minor", "double harmonic major",
  "diminished", "half-diminished", "dominant diminished",
  "whole tone", "altered", "ultralocrian", "super locrian","augmented",
  /* getting annoying:"chromatic",*/ "neapolitan major", "neapolitan minor", "balinese" 
];

/** 
 * @param detections is the result of Scale.detect()
 */
function filterWesternScales(detections) {
  return detections.filter(detection => {
    // Extract the scale type (everything after the tonic name)
    const type = detection.split(" ").slice(1).join(" ");
    return westernScales.includes(type);
  });
}

function todoBetterMidiDetectOfModes(){
    //There are a few strategies.  
    // Strategy I: 
        const scaleIntervals = Scale.get("diminished").intervals;

        // 4. Transpose those intervals from your root
        const diminishedNotes = scaleIntervals.map(interval => Distance.transpose(rootName, interval));

    //Strategy II
        //import { Midi, Scale } from "@tonaljs/tonal";

        // 1. Array of MIDI numbers (e.g., C, Eb, Gb, Bbb -> C diminished 7th)
        const midiNumbers = [60, 63, 66, 69];

        // 2. Convert MIDI numbers to note names
        const notes = midiNumbers.map(num => Midi.midiToNoteName(num)); 
        // Result: ['C4', 'D#4', 'F#4', 'A4']

        // 3. Detect the scale/mode
        const detectedModes = Scale.detect(notes);
        console.log(detectedModes); 
        // Outputs matched scales like: [ 'C diminished', 'C locrian 6', ... ]
}


//==============================================================

export function getKeySignatureInfo(tonicInput) {
  // 1. Clean and simplify the root input (e.g., "G#" becomes "Ab")
  const cleanTonic = TonalNote.simplify(tonicInput);
  
  // 2. Fetch the appropriate key object from @tonaljs/key
  const keyDetails = Key.majorKey(cleanTonic);
  const notes = keyDetails.scale;

  // 3. Count the individual single-accidental signs present in the scale
  let sharpCount = 0;
  let flatCount = 0;

  notes.forEach(note => {
    // Note.accidentals() extracts characters like '#', '##', 'b', or 'bb'
    const acc = TonalNote.accidentals(note); 
    if (acc === '#') sharpCount++;
    if (acc === 'b') flatCount++;
  });

  return {
    requestedKey: `${tonicInput} Major`,
    standardKey: `${cleanTonic} Major`,
    sharps: sharpCount,
    flats: flatCount,
    totalAccidentals: sharpCount > 0 ? sharpCount : flatCount
  };
}


