/** Sprint 161 it7: per-Song custom chord types for Tonal.js (e.g. `maj7sus2, M7sus2 = 1P 2M 5P 7M`).
 *
 *  `ChordType.add` is global and not idempotent, so this module is the ONLY place that calls it.  applyCustomChords() resets the
 *  Tonal chord dictionary to the baseline snapshot taken when this module loads, then adds the Song's chords.
 *
 *  A custom chord is { name, aliases, intervals }: `name` is the primary symbol Tonal prints (Cmaj7sus2), `aliases` are other
 *  spellings it parses, `intervals` are Tonal interval names from the root (1P 2M 5P 7M), so one entry covers all 12 roots. */

const tonalNamespace = globalThis.Tonal?.ChordType
    ? globalThis.Tonal
    : await import('tonal');
const { Chord, ChordType, Interval } = tonalNamespace;

const BASELINE_CHORD_TYPES = ChordType.all().map((chordType) => ({
    name: chordType.name,
    aliases: [...chordType.aliases],
    intervals: [...chordType.intervals]
}));

const SYMBOL_PATTERN = /^[^\s,=/<>&"'`]+$/;
const MIN_INTERVALS = 2;

/** 12-character pitch-class string ('101000010001' for 1P 2M 5P 7M), or '' when an interval is not a Tonal interval. */
function chromaOf(intervalNames) {
    const bits = new Array(12).fill('0');
    for (const intervalName of intervalNames) {
        const interval = Interval.get(intervalName);
        if (interval.empty) {
            return '';
        }
        bits[interval.chroma] = '1';
    }
    return bits.join('');
}

/** The grammar line for a chord: `maj7sus2, M7sus2 = 1P 2M 5P 7M`.  Empty aliases (Tonal's plain major has one) are dropped. */
function formatCustomChord(chord) {
    const symbols = [chord.name, ...(chord.aliases || [])].filter((symbol) => symbol !== '');
    return `${symbols.join(', ')} = ${chord.intervals.join(' ')}`;
}

export function formatCustomChordsText(chords = []) {
    return (Array.isArray(chords) ? chords : []).map(formatCustomChord).join('\n');
}

function makeRegistry() {
    const bySymbol = new Map();
    const byChroma = new Map();
    BASELINE_CHORD_TYPES.forEach((chordType) => {
        const symbols = chordType.aliases.filter((alias) => alias !== '');
        const entry = { name: symbols[0] ?? chordType.name, aliases: symbols.slice(1), intervals: chordType.intervals };
        symbols.forEach((symbol) => !bySymbol.has(symbol) && bySymbol.set(symbol, entry));
        const chroma = chromaOf(chordType.intervals);
        if (chroma && !byChroma.has(chroma)) {
            byChroma.set(chroma, entry);
        }
    });
    return { bySymbol, byChroma };
}

function symbolProblem(symbol) {
    if (!SYMBOL_PATTERN.test(symbol)) {
        return `"${symbol}" must not contain spaces, commas, =, /, <, >, & or quote marks.`;
    }
    const tokens = Chord.tokenize(`C${symbol}`);
    if (tokens[0] !== 'C' || tokens[1] !== symbol || tokens[2] !== '') {
        return `"${symbol}" cannot be used: Tonal.js reads "C${symbol}" as root "${tokens[0]}" and chord type "${tokens[1]}".`;
    }
    return '';
}

/** Checks one chord against the built-in chords and the custom chords already accepted into `registry`; registers it when it is fine.
 *  Returns '' or a message.  A collision message shows the existing chord in the same grammar the User types. */
function checkChord(chord, registry) {
    const symbols = [chord.name, ...chord.aliases];
    for (const symbol of symbols) {
        const problem = symbolProblem(symbol);
        if (problem) {
            return problem;
        }
    }
    if (new Set(symbols).size !== symbols.length) {
        return 'the same name is listed twice.';
    }
    if (chord.intervals.length < MIN_INTERVALS) {
        return `needs at least ${MIN_INTERVALS} intervals, starting with 1P.`;
    }
    const normalizedIntervals = [];
    for (const intervalName of chord.intervals) {
        const interval = Interval.get(intervalName);
        if (interval.empty) {
            return `"${intervalName}" is not a Tonal.js interval (examples: 1P 2M 3m 5P 7M; see Help).`;
        }
        normalizedIntervals.push(interval.name);
    }
    if (normalizedIntervals[0] !== '1P') {
        return 'the intervals must start with 1P, the root.';
    }
    const chroma = chromaOf(normalizedIntervals);
    if (new Set(normalizedIntervals.map((intervalName) => Interval.get(intervalName).chroma)).size !== normalizedIntervals.length) {
        return 'two of the intervals are the same pitch (for example 1P and 8P).';
    }
    for (const symbol of symbols) {
        const existing = registry.bySymbol.get(symbol);
        if (existing) {
            return `"${symbol}" is already a chord: ${formatCustomChord(existing)}`;
        }
    }
    const sameNotes = registry.byChroma.get(chroma);
    if (sameNotes) {
        return `these notes are already a chord: ${formatCustomChord(sameNotes)}`;
    }
    chord.intervals = normalizedIntervals;
    symbols.forEach((symbol) => registry.bySymbol.set(symbol, chord));
    registry.byChroma.set(chroma, chord);
    return '';
}

/** Structural clean-up used when a Song loads: keeps well-formed entries only.  Tonal validation happens in applyCustomChords(). */
export function normalizeCustomChords(rawChords) {
    if (!Array.isArray(rawChords)) {
        return [];
    }
    const asTrimmedStrings = (values) => (Array.isArray(values) ? values : []).map((value) => `${value ?? ''}`.trim()).filter(Boolean);
    return rawChords.flatMap((raw) => {
        const name = `${raw?.name ?? ''}`.trim();
        const intervals = asTrimmedStrings(raw?.intervals);
        if (!name || intervals.length === 0) {
            return [];
        }
        const aliases = [...new Set(asTrimmedStrings(raw.aliases))].filter((alias) => alias !== name);
        return [{ name, aliases, intervals }];
    });
}

/** Parses the Chart > Options textarea.  One chord per line: `name, alias, alias = interval interval ...`.  Blank lines are ignored.
 *  Returns { chords, errors: [{ line, message }] }; a line with a problem produces an error and no chord. */
export function parseCustomChordsText(text = '') {
    const registry = makeRegistry();
    const chords = [];
    const errors = [];
    `${text ?? ''}`.split(/\r?\n/).forEach((rawLine, lineIndex) => {
        const line = lineIndex + 1;
        if (rawLine.trim() === '') {
            return;
        }
        const fail = (message) => errors.push({ line, message });
        const parts = rawLine.split('=');
        if (parts.length !== 2) {
            fail('write each chord as: name, alias = intervals (for example: maj7sus2, M7sus2 = 1P 2M 5P 7M).');
            return;
        }
        const symbols = parts[0].split(',').map((symbol) => symbol.trim());
        if (symbols.some((symbol) => symbol === '')) {
            fail('a chord name is missing (names are separated by commas, before the =).');
            return;
        }
        const intervals = parts[1].split(/[\s,]+/).filter(Boolean);
        const chord = { name: symbols[0], aliases: symbols.slice(1), intervals };
        const message = checkChord(chord, registry);
        if (message) {
            fail(message);
            return;
        }
        chords.push(chord);
    });
    return { chords, errors };
}

/** One message per problem, each starting with its line number, for the red label under the textarea. */
export function formatCustomChordErrors(errors = []) {
    return errors.map((error) => `Line ${error.line}: ${error.message}`);
}

/** Resets Tonal's chord dictionary to the built-in chords plus `chords` (the Song's custom chords).  Call on every Song change.
 *  A chord that no longer validates (for example a hand-edited file) is skipped and reported, never thrown. */
export function applyCustomChords(chords = []) {
    const registry = makeRegistry();
    const applied = [];
    const skipped = [];
    normalizeCustomChords(chords).forEach((chord) => {
        const message = checkChord(chord, registry);
        if (message) {
            skipped.push({ chord, message });
        } else {
            applied.push(chord);
        }
    });
    ChordType.removeAll();
    BASELINE_CHORD_TYPES.forEach((chordType) => ChordType.add(chordType.intervals, chordType.aliases, chordType.name));
    applied.forEach((chord) => ChordType.add(chord.intervals, [chord.name, ...chord.aliases], chord.name));
    return { applied, skipped };
}
