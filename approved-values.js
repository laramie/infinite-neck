let approvedValueProviders = {};

import * as Constants from './Constants.js';
import {
	renderSongInstrumentBadges,
	renderSongInstrumentTable
} from './InstrumentRoleBadges.js';

export const APPROVED_VALUES_HELP_BLOCK_START = '<!-- BEGIN GENERATED APPROVED VALUES -->';
export const APPROVED_VALUES_HELP_BLOCK_END = '<!-- END GENERATED APPROVED VALUES -->';
export const APPROVED_VALUE_SAMPLE_CAVEAT = 'Sample values are live snapshots from the current song and current section, so they change as you edit, navigate, or load another song.';

export function setApprovedValueProviders(nextProviders = {}) {
	approvedValueProviders = { ...approvedValueProviders, ...nextProviders };
}

function requireProvider(name) {
	const fn = approvedValueProviders[name];
	if (typeof fn !== 'function') {
		throw new Error('approved-values missing provider: ' + name);
	}
	return fn;
}

function getBPM(...args) { return requireProvider('getBPM')(...args); }
function getCurrentSection(...args) { return requireProvider('getCurrentSection')(...args); }
function getSectionsCurrentIndex(...args) { return requireProvider('getSectionsCurrentIndex')(...args); }
function getSong(...args) { return requireProvider('getSong')(...args); }
function getRootKey(...args) { return requireProvider('getRootKey')(...args); }
function getRootKeyLead(...args) { return requireProvider('getRootKeyLead')(...args); }
function getTransposeCaptionValue(...args) { return requireProvider('getTransposeCaptionValue')(...args); }
function getArpeggioCaptionValue(...args) { return requireProvider('getArpeggioCaptionValue')(...args); }
function getFillCaptionValue(...args) { return requireProvider('getFillCaptionValue')(...args); }
function getTonalCaptionValue(...args) { return requireProvider('getTonalCaptionValue')(...args); }
/** (noteNames[], section) => the function-symbols-over-note-names table, as ${transposedChordNotesFunctions} draws it. */
function formatNoteNamesFunctions(...args) { return requireProvider('formatNoteNamesFunctions')(...args); }
/** (kind 'chord'|'mode', section) => display text, escaped, possibly transposed per the Song's chart options. */
function getChartDisplayForSection(...args) { return requireProvider('getChartDisplayForSection')(...args); }

function escapeHtml(text) {
	return `${text}`
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');
}

/* Sprint 153: scoped expansion.
 * A `context` ({ section, sectionIndex, tableID, instrumentCaption }) makes an expansion describe one Instrument's
 * Section instead of the current Section.  Each entry declares a `scope`:
 *   'section' -- follows context.section (the Section that Instrument shows)
 *   'song'    -- the same for every Instrument
 *   'live'    -- (default) current Section / beat / plugin state; blank when a context is given,
 *                because it would be wrong next to an Instrument showing another Section.
 * With no context everything behaves exactly as before. */
export const APPROVED_VALUE_SCOPES = Object.freeze({ SECTION: 'section', SONG: 'song', LIVE: 'live' });

function sectionFor(context) {
	return context?.section || getCurrentSection();
}

function sectionIndexFor(context) {
	return (context && context.sectionIndex !== undefined && context.sectionIndex !== null)
		? context.sectionIndex
		: getSectionsCurrentIndex();
}

function keysFor(context) {
	if (context?.section) {
		return { key: context.section.getRootKey(), lead: context.section.getRootKeyLead() };
	}
	return { key: getRootKey(), lead: getRootKeyLead() };
}

/* Sprint 160: ${notesPlayed}, ${notesNamed}, ${notesRec}, ${notesRecByBeat} -- the named/played/rec columns of Chart > Notes
 * for the first visible Instrument of the Section, and the same four with an argument, ${notesPlayed(P46_1)}, for the
 * Instrument with that ID.  Notes are flats-form names, in Constants.NOTE_NAMES_ARRAY order, duplicates removed. */
const NO_INSTRUMENT_SAMPLE = 'no-instrument';

let lastLoggedWarning = '';

/** Optional `addToUserLog` provider.  Identical consecutive warnings are logged once (captions are re-expanded often). */
function warnUser(message) {
	if (message === lastLoggedWarning) {
		return;
	}
	lastLoggedWarning = message;
	if (typeof approvedValueProviders.addToUserLog === 'function') {
		approvedValueProviders.addToUserLog('ApprovedValues', message);
	}
}

function noteNameOf(note) {
	if (note?.noteName) {
		return note.noteName;
	}
	const midinum = parseInt(note?.midinum, 10);
	return Number.isNaN(midinum) ? '' : Constants.midinumToNoteName(midinum);
}

/* Spelling and order parameters (sprint 160 it4):  ${notesPlayed(P46_1, spell, pitch)}
 *   spelling: spell (the Section's sharps/flats), flats, sharps
 *   order:    none (persistence order), sort (note order), pitch (midinum low to high), played (the order played), dupes (played, not de-duped),
 *             pitchdupes (pitch order, not de-duped), strings (lowest string on the page first, each string's notes low to high, not de-duped)
 * Every order but dupes, pitchdupes and strings de-dupes, keeping the FIRST occurrence so the persistence order is not disturbed. */
const NOTES_SPELLINGS = Object.freeze(['spell', 'flats', 'sharps']);
const NOTES_ORDERS = Object.freeze(['none', 'sort', 'pitch', 'played', 'dupes', 'pitchdupes', 'strings']);
const NOTES_KEEP_DUPLICATES = Object.freeze(['dupes', 'pitchdupes', 'strings']);
const NOTES_DEFAULT_OPTIONS = Object.freeze({ spelling: 'flats', order: 'sort' });

function pitchClassOf(name) {
	const flatIndex = Constants.NOTE_NAMES_ARRAY.indexOf(name);
	return flatIndex >= 0 ? flatIndex : Constants.NOTE_NAMES_ARRAY_SHARPS.indexOf(name);
}

function spellNoteName(name, { spelling, section }) {
	const pitchClass = pitchClassOf(name);
	if (pitchClass < 0) {
		return name;
	}
	const sharps = spelling === 'sharps' || (spelling === 'spell' && !!section?.sharps);
	return (sharps ? Constants.NOTE_NAMES_ARRAY_SHARPS : Constants.NOTE_NAMES_ARRAY)[pitchClass];
}

/** { name, pitch, row }: the spelled name, the midinum (Infinity when the Note has none, so it sorts last by pitch) and the cellrow (-1 when none). */
function noteItem(note, options, name = noteNameOf(note)) {
	const midinum = parseInt(note?.midinum, 10);
	const row = parseInt(note?.row, 10);
	return { name: name ? spellNoteName(name, options) : '', pitch: Number.isNaN(midinum) ? Infinity : midinum, row: Number.isNaN(row) ? -1 : row };
}

function compareNumbers(left, right) {
	return left === right ? 0 : (left < right ? -1 : 1);
}

function arrangeNoteNames(items, order) {
	const list = items.filter((item) => item.name);
	if (order === 'sort') {
		const rank = (item) => { const pc = pitchClassOf(item.name); return pc < 0 ? Constants.NOTE_NAMES_ARRAY.length : pc; };
		list.sort((left, right) => rank(left) - rank(right));
	} else if (order === 'pitch' || order === 'pitchdupes') {
		list.sort((left, right) => compareNumbers(left.pitch, right.pitch));
	} else if (order === 'strings') {
		// A higher cellrow is lower on the page, so it is the first string; the string order wins over the pitch order.
		list.sort((left, right) => compareNumbers(right.row, left.row) || compareNumbers(left.pitch, right.pitch));
	}
	const seen = new Set();
	return list.map((item) => item.name).filter((name) => {
		if (NOTES_KEEP_DUPLICATES.includes(order)) {
			return true;
		}
		const isNew = !seen.has(name);
		seen.add(name);
		return isNew;
	});
}

/** [[beat, notes], ...] with the beats in numeric order and only those that have notes. */
function recordedBeats(sectionNotes) {
	return Object.entries(sectionNotes?.recordedNotes || {})
		.filter(([, notes]) => Array.isArray(notes) && notes.length > 0)
		.sort(([left], [right]) => (parseInt(left, 10) || 0) - (parseInt(right, 10) || 0));
}

const playedNoteNames = (sectionNotes, options) => arrangeNoteNames(
	(sectionNotes?.playedNotes || []).map((note) => noteItem(note, options)), options.order
);

// Pitch and string orders mean nothing for named notes (there is no midinum or row), so they are note order.
const namedNoteNames = (sectionNotes, options) => arrangeNoteNames(
	Object.entries(sectionNotes?.namedNotes || {})
		.filter(([, note]) => note && Object.keys(note).length > 0)
		.map(([noteName, note]) => noteItem(note, options, noteName || noteNameOf(note))),
	['pitch', 'pitchdupes', 'strings'].includes(options.order) ? 'sort' : options.order
);

const functionsTable = (noteNames, options) => noteNames.length > 0 ? formatNoteNamesFunctions(noteNames, options.section) : '';

const NOTES_FORMATTERS = {
	notesPlayed: (sectionNotes, options) => playedNoteNames(sectionNotes, options).join(','),
	notesNamed: (sectionNotes, options) => namedNoteNames(sectionNotes, options).join(','),
	notesRec: (sectionNotes, options) => arrangeNoteNames(
		recordedBeats(sectionNotes).flatMap(([, notes]) => notes.map((note) => noteItem(note, options))), options.order
	).join(','),
	notesRecByBeat: (sectionNotes, options) => recordedBeats(sectionNotes)
		.map(([beat, notes]) => [beat, arrangeNoteNames(notes.map((note) => noteItem(note, options)), options.order)])
		.filter(([, names]) => names.length > 0)
		.map(([beat, names]) => `<span class="noteRecBeatNumber">${escapeHtml(beat)}:</span>${names.join(',')}`)
		.join('; '),
	// Sprint 160 it8: the notesPlayed / notesNamed list as the function-symbols table of ${transposedChordNotesFunctions}.  There is no rec version.
	notesPlayedFunctions: (sectionNotes, options) => functionsTable(playedNoteNames(sectionNotes, options), options),
	notesNamedFunctions: (sectionNotes, options) => functionsTable(namedNoteNames(sectionNotes, options), options)
};

function firstVisibleSectionNotes(context) {
	const tableID = getSong().getVisibleTunings()[0];
	return tableID ? sectionFor(context).sectionNotesByTable?.[tableID] : undefined;
}

function instrumentSectionNotes(instrumentID, context) {
	const tableID = Constants.TABLE_ID_PREFIX + instrumentID;
	if (!instrumentID || !getSong().getAllModelTableIDs().includes(tableID)) {
		warnUser(`No Instrument with ID "${escapeHtml(instrumentID)}" for a notes variable.`);
		return undefined;
	}
	return sectionFor(context).sectionNotesByTable?.[tableID];
}

/** The text between the parentheses -> { instrumentID, spelling, order }, or { error }.
 *  Whitespace around each parameter is optional.  No parameters, one (the Instrument ID) or three are accepted. */
function parseNotesParameters(baseName, parameterText) {
	const text = parameterText.trim();
	const parameters = text === '' ? [] : text.split(',').map((one) => one.trim());
	const shown = escapeHtml(`${baseName}(${text})`);
	if (parameters.length === 0) {
		return { ...NOTES_DEFAULT_OPTIONS };
	}
	if (parameters.length !== 1 && parameters.length !== 3) {
		return { error: `${shown}: expected an Instrument ID, or an Instrument ID with a spelling (${NOTES_SPELLINGS.join(', ')}) and an order (${NOTES_ORDERS.join(', ')}); got ${parameters.length} parameters.` };
	}
	const [instrumentID, spelling = NOTES_DEFAULT_OPTIONS.spelling, order = NOTES_DEFAULT_OPTIONS.order] = parameters;
	if (!instrumentID) {
		return { error: `${shown}: the Instrument ID is empty.` };
	}
	const spellingName = spelling.toLowerCase();
	const orderName = order.toLowerCase();
	if (!NOTES_SPELLINGS.includes(spellingName)) {
		return { error: `${shown}: spelling "${escapeHtml(spelling)}" is not one of ${NOTES_SPELLINGS.join(', ')}.` };
	}
	if (!NOTES_ORDERS.includes(orderName)) {
		return { error: `${shown}: order "${escapeHtml(order)}" is not one of ${NOTES_ORDERS.join(', ')}.` };
	}
	return { instrumentID, spelling: spellingName, order: orderName };
}

/** parameterText undefined: the first visible Instrument.  Otherwise the text between the parentheses. */
function resolveNotes(baseName, context, parameterText) {
	const format = NOTES_FORMATTERS[baseName];
	const section = sectionFor(context);
	if (parameterText === undefined) {
		return format(firstVisibleSectionNotes(context), { ...NOTES_DEFAULT_OPTIONS, section });
	}
	const parsed = parseNotesParameters(baseName, parameterText);
	if (parsed.error) {
		warnUser(parsed.error);
		return '';
	}
	const sectionNotes = parsed.instrumentID === undefined
		? firstVisibleSectionNotes(context)
		: instrumentSectionNotes(parsed.instrumentID, context);
	return format(sectionNotes, { spelling: parsed.spelling, order: parsed.order, section });
}

function notesEntries() {
	const meanings = {
		notesPlayed: 'played',
		notesNamed: 'named',
		notesRec: 'rec',
		notesRecByBeat: 'rec (by beat)',
		notesPlayedFunctions: 'played, with Functions',
		notesNamedFunctions: 'named, with Functions'
	};
	return Object.keys(NOTES_FORMATTERS).flatMap((base) => [
		{
			name: base,
			description: `Chart>Notes>${meanings[base]} == ${base}(first-instrumentID,flats,sort)`,
			scope: APPROVED_VALUE_SCOPES.SECTION,
			resolve: (context) => resolveNotes(base, context),
			sampleFormat: 'html'
		},
		{
			name: `${base}(instrumentID)`,
			baseName: base,
			parameterized: true,
			description: ` same as ${base} for instrumentID, blank if not found`,
			scope: APPROVED_VALUE_SCOPES.SECTION,
			resolve: (context, parameterText) => resolveNotes(base, context, parameterText),
			sampleFormat: 'html'
		},
		{
			name: `${base}(instrumentID,spelling,order)`,
			baseName: base,
			parameterized: true,
			listingOnly: true,
			description: ` spelling:(${NOTES_SPELLINGS.join('|')}) order:(${NOTES_ORDERS.join('|')})`,
			scope: APPROVED_VALUE_SCOPES.SECTION,
			resolve: (context, parameterText) => resolveNotes(base, context, parameterText),
			sampleFormat: 'html'
		}
	]);
}

function opacityPercent(rawValue) {
	const opacity = parseFloat(rawValue);
	if (isNaN(opacity)) {
		return 'NaN';
	}
	return '' + (opacity * 100);
}

function formatSampleValue(value, grayValue, format = 'text') {
	if (value === '') {
		return '<em>(empty string)</em>';
	}
	if (value === undefined || value === null) {
		return '<em>n/a</em>';
	}
	if (format === 'html' && typeof value === 'string') {
		if (grayValue){
			return `<em>${value}</em>`;
		}
		return value;
	}
	if (typeof value === 'object') {
		return `<code>${escapeHtml(JSON.stringify(value))}</code>`;
	}
	return `<code>${escapeHtml(value)}</code>`;
}

function renderPatternHtml(name) {
	const escapedName = escapeHtml(name);
	return `<code>\${${escapedName}}</code>`;
}

function renderCopyPatternButtonHtml(name) {
	const escapedName = escapeHtml(name);
	const escapedPattern = escapeHtml('${' + name + '}');
	return `<button type='button' class='approvedValueCopyButton' data-action='copyApprovedPattern' data-action-args='["${escapedName}"]' aria-label='Copy ${escapedPattern}' title='Copy ${escapedPattern}' style='display: inline-flex; align-items: center; justify-content: center; padding: 0.1em; margin-left: 0.35em; background: transparent; border: 0; cursor: pointer;'><img src='img/clipboard-arrow.png' alt='' aria-hidden='true' style='width: 1.1em; height: 1.1em; display: block;'></button>`;
}

function renderPatternCellHtml(name) {
	return `<span style='display: inline-flex; align-items: center; white-space: nowrap;'>${renderPatternHtml(name)}${renderCopyPatternButtonHtml(name)}</span>`;
}

const approvedValueEntries = [
	{
		name: 'currentSectionNumber',
		description: 'Current section index, zero-based',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => sectionIndexFor(context)
	},
	{
		name: 'currentSectionIndex',
		description: 'Current section index, zero-based',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => sectionIndexFor(context)
	},
	{
		name: 'currentSectionCardinal',
		description: 'Current section number, one-based',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => sectionIndexFor(context) + 1
	},
	{
		name: 'sectionCount',
		description: 'Total number of sections',
		scope: APPROVED_VALUE_SCOPES.SONG,
		resolve: () => getSong().sections.length
	},
	{
		name: 'graveyardRecordCount',
		description: 'Record count in the graveyard',
		scope: APPROVED_VALUE_SCOPES.SONG,
		resolve: () => getSong().graveyard.getRecordCount()
	},
	{
		name: 'beats',
		description: 'Beat count in the current section',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => sectionFor(context).beats
	},
	{
		name: 'beatCount',
		description: 'Alias of beats',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => sectionFor(context).beats
	},
	{
		name: 'currentBeat',
		description: 'Current beat in the current section',
		resolve: () => getCurrentSection().currentBeat
	},
	{
		name: 'getBPM',
		description: 'Current BPM',
		scope: APPROVED_VALUE_SCOPES.SONG,
		resolve: () => getBPM()
	},
	{
		name: 'getNamedNoteOpacity',
		description: 'Named-note opacity as percent string',
		scope: APPROVED_VALUE_SCOPES.SONG,
		resolve: () => opacityPercent(getSong().namedNoteOpacity)
	},
	{
		name: 'getSingleNoteOpacity',
		description: 'Single-note opacity as percent string',
		scope: APPROVED_VALUE_SCOPES.SONG,
		resolve: () => opacityPercent(getSong().singleNoteOpacity)
	},
	{
		name: 'getTinyNoteOpacity',
		description: 'Tiny-note opacity as percent string',
		scope: APPROVED_VALUE_SCOPES.SONG,
		resolve: () => opacityPercent(getSong().tinyNoteOpacity)
	},
	{
		name: 'getSongName',
		description: 'Current song name',
		scope: APPROVED_VALUE_SCOPES.SONG,
		resolve: () => getSong().songName
	},
	{
		name: 'getSectionCaption',
		description: 'Current section caption',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => {
			if (context?.inCaption) {
				return '';
			}
			const caption = sectionFor(context).caption;
			if (!context) {
				return caption;
			}
			// Instrument widget: plain text, escaped, then expanded once in the same context so a caption
			// containing ${chartChordCaption} works.  The nested pass blanks getSectionCaption (no recursion).
			return expandApprovedTemplate(escapeHtml(caption == null ? '' : caption), {
				context: { ...context, inCaption: true }
			});
		}
	},
	{
		name: 'rootKey',
		description: 'Current section root key using section display naming',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => keysFor(context).key
	},
	{
		name: 'rootKeyLead',
		description: 'Current section lead key using section display naming',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => keysFor(context).lead
	},
	{
		name: 'rootKeys',
		description: 'Current section Key (+ Lead Key)',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => {
			const { key, lead } = keysFor(context);
			return (lead && lead !== key) ? `${key}&#x2836;${lead}` : key;
		},
		sampleFormat: 'html'
	},
	{
		name: 'chartChord',
		description: 'Chart chord, as written (not transposed)',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => escapeHtml(sectionFor(context).chartChord ?? '')
	},
	{
		name: 'chartMode',
		description: 'Chart mode, as written (not transposed)',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => escapeHtml(sectionFor(context).chartMode ?? '')
	},
	{
		name: 'chartChordCaption',
		description: 'Chart chord, transposed per Chart>Options (placeholder span)',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => context
			? getChartDisplayForSection('chord', sectionFor(context))
			: '<span class="lblSectionChartChord"></span>',
		sampleFormat: 'html'
	},
	{
		name: 'chartModeCaption',
		description: 'Chart mode, transposed per Chart>Options (placeholder span)',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => context
			? getChartDisplayForSection('mode', sectionFor(context))
			: '<span class="lblSectionMode"></span>',
		sampleFormat: 'html'
	},
	{
		name: 'instrumentCaption',
		description: 'Instrument widgets only: the caption of the Instrument (blank elsewhere)',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => escapeHtml(context?.instrumentCaption ?? '')
	},
	{
		name: 'transposeCurrentInterval',
		description: 'Current interval in the active TransposePlugin interval list',
		resolve: () => getTransposeCaptionValue('transposeCurrentInterval')
	},
	{
		name: 'transposeCurrentOffset',
		description: 'Current offset from the current sequence baseline',
		resolve: () => getTransposeCaptionValue('transposeCurrentOffset')
	},
	{
		name: 'transposeOriginalOffset',
		description: 'Current offset from the original baseline',
		resolve: () => getTransposeCaptionValue('transposeOriginalOffset')
	},
	{
		name: 'transposeOriginalRootKey',
		description: 'Root key minus original baseline offset from the current section root',
		resolve: () => getTransposeCaptionValue('transposeOriginalRootKey')
	},
	{
		name: 'transposeSequenceRootKey',
		description: 'Root key minus current sequence offset from the current section root',
		resolve: () => getTransposeCaptionValue('transposeSequenceRootKey')
	},
	{
		name: 'transposeFunctionSteps',
		description: 'function-symbol steps for the active transpose chain',
		resolve: () => getTransposeCaptionValue('transposeFunctionSteps'),
		sampleFormat: 'html'
	},
	{
		name: 'transposeDistanceSteps',
		description: 'numeric distances for the active transpose chain',
		resolve: () => getTransposeCaptionValue('transposeDistanceSteps'),
		sampleFormat: 'html'
	},
	{
		name: 'transposeFunctionDistanceSteps',
		description: 'Function+distance steps for the active transpose chain',
		resolve: () => getTransposeCaptionValue('transposeFunctionDistanceSteps'),
		sampleFormat: 'html'
	},
	{
		name: 'transposeIntervalsStatus',
		description: 'widget of active transpose chain',
		resolve: () => getTransposeCaptionValue('transposeIntervalsStatus'),
		sampleFormat: 'html'
	},
	{
		name: 'transposeProgressionFunctions',
		description: 'root keys with emphasized function steps',
		resolve: () => getTransposeCaptionValue('transposeProgressionFunctions'),
		sampleFormat: 'html'
	},
	{
		name: 'transposeProgressionDistances',
		description: 'root keys with emphasized numeric distances',
		resolve: () => getTransposeCaptionValue('transposeProgressionDistances'),
		sampleFormat: 'html'
	},
	{
		name: 'transposeProgressionFunctionDistances',
		description: 'root keys with emphasized Function+distance steps',
		resolve: () => getTransposeCaptionValue('transposeProgressionFunctionDistances'),
		sampleFormat: 'html'
	},
	{
		name: 'arpeggioPositionsStatus',
		description: 'widget of current-section Arpeggio positions',
		resolve: () => getArpeggioCaptionValue('arpeggioPositionsStatus'),
		sampleFormat: 'html'
	},
	{
		name: 'fillPositionsStatus',
		description: 'widget of current-section Fill positions',
		resolve: () => getFillCaptionValue('fillPositionsStatus'),
		sampleFormat: 'html'
	},
	{
		name: 'enharmonicTransposedModeNotes',
		description: 'tonal transposed mode notes',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => getTonalCaptionValue('enharmonicTransposedModeNotes', context?.section),
		sampleFormat: 'html'
	},
	{
		name: 'transposedModeNotesFunctions',
		description: 'tonal transposed mode notes with functions (not enharmonic)',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => getTonalCaptionValue('transposedModeNotesFunctions', context?.section),
		sampleFormat: 'html'
	},
	{
		name: 'enharmonicTransposedChordNotes',
		description: 'tonal enharmonic notes of the chart chord transposed to the current Key',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => getTonalCaptionValue('enharmonicTransposedChordNotes', context?.section),
		sampleFormat: 'html'
	},
	{
		name: 'transposedChordNotes',
		description: 'tonal notes of the chart chord transposed to the current Key',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => getTonalCaptionValue('transposedChordNotes', context?.section),
		sampleFormat: 'html'
	},
	{
		name: 'transposedChordNotesFunctions',
		description: 'transposed chord notes with Functions',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => getTonalCaptionValue('transposedChordNotesFunctions', context?.section),
		sampleFormat: 'html'
	},
	{
		name: 'transposedChordNotesLeadKeyFunctions',
		description: 'transposed chord notes with Functions relative to LeadKey ',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => getTonalCaptionValue('transposedChordNotesLeadKeyFunctions', context?.section),
		sampleFormat: 'html'
	},
	{
		name: 'enharmonicChartModeNotes',
		description: 'tonal chart mode notes',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => getTonalCaptionValue('enharmonicChartModeNotes', context?.section),
		sampleFormat: 'html'
	},
	{
		name: 'keySignatureCount',
		description: 'tonal transposed mode sharps-flats count',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => getTonalCaptionValue('keySignatureCount', context?.section),
		sampleFormat: 'html'
	},
	{
		name: 'keySignatureCountHand',
		description: 'tonal transposed mode sharps-flats count, with leading pointer hand',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => getTonalCaptionValue('keySignatureCountHand', context?.section),
		sampleFormat: 'html'
	},
	{
		name: 'keySignatureSimplified',
		description: 'tonal simplified key signature (major only)',
		scope: APPROVED_VALUE_SCOPES.SECTION,
		resolve: (context) => getTonalCaptionValue('keySignatureSimplified', context?.section),
		sampleFormat: 'html'
	},
	...notesEntries(),
	{
		name: 'songInstrumentBadges',
		description: 'whole-song instrument role badges',
		resolve: () => renderSongInstrumentBadges(getSong(), { allowUnknown: true }),
		sampleFormat: 'html'
	},
	{
		name: 'songInstrumentTable',
		description: 'whole-song instrument role badge table (for Info)',
		resolve: () => renderSongInstrumentTable(getSong(), { allowUnknown: true }),
		sampleFormat: 'html'
	}
];

const approvedValueEntryByName = new Map(approvedValueEntries.map(entry => [entry.name, entry]));
const parameterizedEntryByBaseName = new Map(approvedValueEntries
	.filter(entry => entry.parameterized && !entry.listingOnly)
	.map(entry => [entry.baseName, entry]));

/** `name(parameters)` -- the parameters may not contain parentheses. */
const PARAMETERIZED_CALL = /^([A-Za-z0-9:_-]+)\(([^()]*)\)$/;

export function listApprovedValues(options = {}) {
	const includeSamples = options.includeSamples === true;
	return approvedValueEntries.map(entry => {
		let sampleValue;
		let sampleError;
		let grayValue = false;
		if (includeSamples && entry.parameterized) {
			// No argument to try, and trying one must not log a warning.
			sampleValue = NO_INSTRUMENT_SAMPLE;
			grayValue = true;
		} else if (includeSamples) {
			try {
				sampleValue = entry.resolve();
			} catch (error) {
				sampleError = error;
			}
		}
		return {
			name: entry.name,
			description: entry.description,
			menuPattern: '${' + entry.name + '}',
			templatePattern: '${' + entry.name + '}',
			sampleFormat: entry.sampleFormat || 'text',
			scope: entry.scope || APPROVED_VALUE_SCOPES.LIVE,
			sampleValue,
			sampleError,
			grayValue
		};
	});
}

const SCOPE_TABLE_LABELS = {
	[APPROVED_VALUE_SCOPES.SECTION]: 'follows the Instrument\'s Section',
	[APPROVED_VALUE_SCOPES.SONG]: 'same for all Instruments',
	[APPROVED_VALUE_SCOPES.LIVE]: 'blank (current Section only)'
};

export function renderApprovedValuesReferenceHtml(options = {}) {
	const includeSamples = options.includeSamples === true;
	const title = options.title || 'Variables for Captions';
	const rows = listApprovedValues({ includeSamples });
	const sampleHeader = includeSamples ? '<th style="border: 1px solid black; padding: 0.4em; text-align: left;">Current sample</th>' : '';
	// The sample can be a long unbroken list; let it wrap so the table stays in the page width.
	const sampleCells = row => {
		if (!includeSamples) {
			return '';
		}
		if (row.sampleError) {
			return '<td style="border: 1px solid black; padding: 0.4em;"><em>n/a</em></td>';
		}
		return `<td style="border: 1px solid black; padding: 0.4em; overflow-wrap: anywhere;">${formatSampleValue(row.sampleValue, row.grayValue, row.sampleFormat)}</td>`;
	};
	const tableRows = rows.map(row => {
		return [
			'<tr>',
			//`<td style="border: 1px solid black; padding: 0.4em;"><code>${escapeHtml(row.name)}</code></td>`,
			`<td style="border: 1px solid black; padding: 0.4em; white-space: nowrap;">${renderPatternCellHtml(row.name)}</td>`,
			sampleCells(row),
			`<td style="border: 1px solid black; padding: 0.4em; overflow-wrap: anywhere;">${escapeHtml(row.description)}</td>`,
			`<td style="border: 1px solid black; padding: 0.4em;">${escapeHtml(SCOPE_TABLE_LABELS[row.scope] || '')}</td>`,
			'</tr>'
		].join('');
	}).join('\n');
	const sampleNote = includeSamples
		? `<p><i>${escapeHtml(APPROVED_VALUE_SAMPLE_CAVEAT)}</i></p>`
		: '<p><i>Run <code>/vdv</code> in the app to see live sample values for the current song and section.</i></p>';
	return [
		`<h4>${escapeHtml(title)}</h4>`,
		'<p>Use <code>${name}</code> patterns listed in command-menu captions and section-caption templates. Input defaults still use bare token names such as <code>getBPM</code>. Run <code>/vdv</code> to open this reference in Messages.</p>',
		sampleNote,
		'<table id="ApprovedValuesReferenceHtml" style="border-collapse: collapse; margin-left: 4em; width: calc(100% - 4em);">',
		'<thead><tr>'
		//+'<th style="border: 1px solid black; padding: 0.4em; text-align: left;">Name</th>'
		+'<th style="border: 1px solid black; padding: 0.4em; text-align: left;">Patterns</th>' + sampleHeader + '<th style="border: 1px solid black; padding: 0.4em; text-align: left;">Meaning</th><th style="border: 1px solid black; padding: 0.4em; text-align: left;">In Instrument widgets</th></tr></thead>',
		`<tbody>${tableRows}</tbody>`,
		'</table>'
	].join('\n');
}

/** options.context (optional): see the scoped-expansion note above the entries.  No context = today's behavior. */
export function resolveApprovedValue(what, options = {}) {
	const logUnknown = options.logUnknown === true;
	const context = options.context || null;
	let entry = approvedValueEntryByName.get(what);
	let argument;
	if (!entry) {
		const call = PARAMETERIZED_CALL.exec(what);
		entry = call ? parameterizedEntryByBaseName.get(call[1]) : undefined;
		argument = call ? call[2].trim() : undefined;
	}
	if (!entry) {
		if (logUnknown) {
			console.log('approved-values::resolveApprovedValue::unknown:' + what);
		}
		return undefined;
	}
	if (!context) {
		return entry.resolve(undefined, argument);
	}
	if ((entry.scope || APPROVED_VALUE_SCOPES.LIVE) === APPROVED_VALUE_SCOPES.LIVE) {
		return '';
	}
	return entry.resolve(context, argument);
}

export function expandApprovedTemplate(templateText, options = {}) {
	const preserveUnknown = options.preserveUnknown !== false;
	const context = options.context || null;
	const text = templateText == null ? '' : '' + templateText;
	return text.replace(/\$\{([^}]+)\}/g, (match, rawKey) => {
		const key = `${rawKey}`.trim();
		if (!/^[A-Za-z0-9:_-]+(\([A-Za-z0-9_.,\s-]*\))?$/.test(key)) {
			return preserveUnknown ? match : '';
		}
		const resolved = resolveApprovedValue(key, { logUnknown: false, context });
		if (resolved === undefined || resolved === null) {
			return preserveUnknown ? match : '';
		}
		return '' + resolved;
	});
}
