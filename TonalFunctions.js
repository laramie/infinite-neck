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

export const TonalSourceSet = Object.freeze({
    NAMEDNOTE: 'NamedNote',
    SINGLENOTE: 'SingleNote',
    TINYNOTE: 'TinyNote'
});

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
    let sectionNoteRootResult = section.getNoteRoot(tablename);//search order: tablename has a Note with `"colorClass": "noteRoot"`, then any other table in section (order: namedNotes, playedNotes, then recordedNotes), and pass back the "noteName" and the tablename, or null if nobody had it.
    if (sectionNoteRootResult){
        rootKey = toTonalSafeNoteName(sectionNoteRootResult.noteName);
        result.rootKey = rootKey;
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
        }
    }
    
    let namedNotes = collectTonalSourceNoteNames(tableSectionNotes, tonalSourceSet).filter(toTonalSafeNoteName);
    let noteNamesForDetection = namedNotes.slice();
    if (result.rootKey && !noteNamesForDetection.includes(result.rootKey)) {
        noteNamesForDetection.unshift(result.rootKey);
    }
    let normalizedNamedNotes = normalizeChord(noteNamesForDetection, rootKey);
    let chords = Chord.detect(normalizedNamedNotes);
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
    return result;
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


