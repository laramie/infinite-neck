import * as Constants from './Constants.js';
import { Wiring } from './Wiring.js';
import { Graveyard } from './graveyard.js';
import { Layout } from './layout.js';
import { normalizeUserSets } from './templates/function-symbols/functionSymbolSets.js';
import { normalizeUserTemplates, persistUserTemplates } from './templates/InstrumentChart/chart-widget-template-sets.js';
import { normalizeSongGates } from './templates/display-options/displayOptionsGates.js';
import { normalizeSongDisplayOptionsDefault } from './templates/display-options/displayOptionsMeta.js';
import { isSongTutorialPersistable } from './Tutorial.js';
import { isPrintTileID } from './printlayout.js';
import { normalizeCustomChords } from './CustomChords.js';

const DEFAULT_CHART_HEAD_NAMES = [
    Constants.SECTION_CHART_POSITION.HEAD,
    'BRIDGE',
    'CHORUS',
    'SOLO',
    'CODA'
];

const DEFAULT_PLUGIN_FIRING_ORDER = ['t', 'f', 'a', 'o', 'c', 'm'];

function sanitizeChartHeadName(value) {
    return String(value ?? '')
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/[^A-Za-z0-9_\- ]/g, '');
}

function normalizeChartHeadNames(rawHeadNames) {
    const values = Array.isArray(rawHeadNames) ? rawHeadNames : [];
    const seen = new Set();
    const cleaned = values
        .map((value) => sanitizeChartHeadName(value))
        .filter((value) => {
            if (!value || seen.has(value)) {
                return false;
            }
            seen.add(value);
            return true;
        });
    return cleaned.length > 0 ? cleaned : [...DEFAULT_CHART_HEAD_NAMES];
}

function normalizePluginFiringOrder(rawPluginFiringOrder) {
    const values = Array.isArray(rawPluginFiringOrder)
        ? rawPluginFiringOrder
        : `${rawPluginFiringOrder || ''}`.trim();

    const tokens = Array.isArray(values)
        ? values.map((value) => `${value || ''}`)
        : (values.includes(',') ? values.split(',') : values.split(''));

    const cleaned = [];
    tokens.forEach((value) => {
        const token = `${value || ''}`.trim().toLowerCase();
        if (!token || cleaned.includes(token)) {
            return;
        }
        cleaned.push(token);
    });

    return cleaned.length > 0 ? cleaned : [...DEFAULT_PLUGIN_FIRING_ORDER];
}

function toTableID(baseID) {
    return `${Constants.TABLE_ID_PREFIX}${baseID}`;
}

function normalizeLayoutEntry(entry) {
    if (!entry || typeof entry !== 'object') {
        return null;
    }
    const tableID = `${entry.tableID || entry.tablename || ''}`.trim();
    if (!tableID) {
        return null;
    }
    const normalized = {
        tableID,
        visible: entry.visible !== false
    };
    Object.keys(entry).forEach((key) => {
        if (key === 'tableID' || key === 'tablename' || key === 'visible') {
            return;
        }
        if (key === 'ToolDisplayOptions' && entry[key] && typeof entry[key] === 'object') {
            normalized[key] = entry[key];
            return;
        }
        if (key === 'anchorage' && entry[key] && typeof entry[key] === 'object') {
            normalized[key] = entry[key];
            return;
        }
        if (entry[key] === true) {
            normalized[key] = true;
        }
    });
    return normalized;
}

function normalizeNoteTablesLayout({ noteTablesLayout, myTunings }) {
    const seen = new Set();
    const layout = [];

    if (Array.isArray(noteTablesLayout)) {
        noteTablesLayout.forEach((entry) => {
            const normalized = normalizeLayoutEntry(entry);
            if (!normalized || seen.has(normalized.tableID)) {
                return;
            }
            seen.add(normalized.tableID);
            layout.push(normalized);
        });
    }

    // Ensure all song tunings are represented in the current layout model.
    if (Array.isArray(myTunings)) {
        myTunings.forEach((tuning) => {
            if (!tuning || !tuning.baseID) {
                return;
            }
            const tableID = toTableID(tuning.baseID);
            if (seen.has(tableID)) {
                return;
            }
            seen.add(tableID);
            layout.push({ tableID, visible: true });
        });
    }

    return layout;
}

function normalizeMyTunings(rawMyTunings) {
    const myTunings = Array.isArray(rawMyTunings) ? rawMyTunings : [];
    return myTunings.map((tuning) => {
        if (!tuning || typeof tuning !== 'object' || Array.isArray(tuning)) {
            return tuning;
        }
        const normalized = { ...tuning };
        delete normalized.visible;
        return normalized;
    });
}

function normalizeSongMacros(rawMacros) {
    if (!rawMacros || typeof rawMacros !== 'object' || Array.isArray(rawMacros)) {
        return {};
    }
    const macros = {};
    Object.entries(rawMacros).forEach(([id, macro]) => {
        const macroId = `${id || ''}`.trim();
        if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(macroId)) {
            return;
        }
        const lines = Array.isArray(macro?.lines)
            ? macro.lines.map((line) => `${line == null ? '' : line}`)
            : [];
        macros[macroId] = {
            ...(macro && typeof macro === 'object' && !Array.isArray(macro) ? macro : {}),
            lines
        };
    });
    return macros;
}

function normalizeSongInfo(rawInfo) {
    if (typeof rawInfo === 'string') {
        return rawInfo;
    }
    if (Array.isArray(rawInfo)) {
        return rawInfo.map((line) => `${line ?? ''}`).join('\n');
    }
    if (rawInfo && typeof rawInfo === 'object' && Array.isArray(rawInfo.lines)) {
        return rawInfo.lines.map((line) => `${line ?? ''}`).join('\n');
    }
    if (rawInfo == null) {
        return '';
    }
    return `${rawInfo}`;
}

function persistSongInfo(rawInfo) {
    const infoText = normalizeSongInfo(rawInfo);
    return {
        lines: infoText.length > 0 ? infoText.split('\n') : []
    };
}

// Song Widgets (sprint 147 Iteration 4): raw HTML + ${expansions} held in memory as one string,
// persisted as { lines: [...] } like Song.info, but omitted from the file entirely when empty.
function persistSongWidgets(rawWidgets) {
    const widgetsText = normalizeSongInfo(rawWidgets);
    if (widgetsText.length === 0) {
        return undefined;
    }
    return { lines: widgetsText.split('\n') };
}

function normalizeSongTutorial(rawTutorial) {
    if (!rawTutorial || typeof rawTutorial !== 'object' || Array.isArray(rawTutorial)) {
        return { level: 'none' };
    }
    const level = `${rawTutorial.level || ''}`.trim().toLowerCase();
    const normalized = {
        level: ['none', 'strict', 'wizard'].includes(level) ? level : 'none'
    };
    if (typeof rawTutorial.caption === 'string') {
        normalized.caption = rawTutorial.caption;
    }
    if (typeof rawTutorial.storageKey === 'string') {
        normalized.storageKey = rawTutorial.storageKey;
    }
    if (typeof rawTutorial.useCaptionForSectionCaption === 'boolean') {
        normalized.useCaptionForSectionCaption = rawTutorial.useCaptionForSectionCaption;
    }
    return normalized;
}

// MIDI device config (sprint 143, midi-note-in): persisted per-Song so that
// whichever physical device/mode/colorMap/orientation the User set up follows
// the Song file. See _doco/design/sprints/143-midi-note-in/143-design-3.md.
const MIDI_DEVICE_MODES = ['Programmer', 'Note'];
const MIDI_DEVICE_COLOR_MAPS = ['LaunchpadCycleOfColors', 'LaunchpadColors'];
const MIDI_DEVICE_ORIENTATIONS = ['normal', 'inverted'];
// Iteration 4 (143-it4-design.md): Latch (default) ignores button-up entirely;
// Momentary also toggles the note off on button-up, following the CURRENT
// triggerMode at release time (not whatever was in effect when pressed) --
// see MidiTabBuilder.handleIncomingMidiMessage()'s comment for why that's
// the correct behavior for both Latch->Momentary and Momentary->Latch
// transitions while a button is held.
const MIDI_DEVICE_TRIGGER_MODES = ['Latch', 'Momentary'];

function normalizeMidiDevice(rawMidiDevice) {
    const raw = rawMidiDevice && typeof rawMidiDevice === 'object' && !Array.isArray(rawMidiDevice) ? rawMidiDevice : {};
    const channel = Number.isInteger(raw.channel) && raw.channel >= 0 && raw.channel <= 15 ? raw.channel : 0;
    // Downstream forwarding (Iteration 4) targets a SEPARATE physical device
    // (e.g. a VoiceLive 3 on its own Class-Compliant-USB MIDI port) from the
    // Launchpad itself, so it gets its own name/channel, independent of the
    // Launchpad's `channel` above. Defaults to MIDI channel 1 (0-based 0) --
    // Iteration 5 Round 4 close-out: channel 2 (0-based 1, the previous
    // default per 143-it4-design.md's "VoiceLive 3 MIDI 2") was found to be
    // unreliable over the Class-Compliant USB cable in practice; channel 1 is
    // the confirmed-working default.
    const forwardChannel = Number.isInteger(raw.forwardChannel) && raw.forwardChannel >= 0 && raw.forwardChannel <= 15
        ? raw.forwardChannel
        : 0;
    return {
        name: `${raw.name || ''}`,
        mode: MIDI_DEVICE_MODES.includes(raw.mode) ? raw.mode : 'Programmer',
        colorMap: MIDI_DEVICE_COLOR_MAPS.includes(raw.colorMap) ? raw.colorMap : 'LaunchpadCycleOfColors',
        orientation: MIDI_DEVICE_ORIENTATIONS.includes(raw.orientation) ? raw.orientation : 'normal',
        triggerMode: MIDI_DEVICE_TRIGGER_MODES.includes(raw.triggerMode) ? raw.triggerMode : 'Latch',
        tableID: `${raw.tableID || ''}`,
        channel,
        enabled: raw.enabled === true,
        // Whether MIDI was turned on (Connect MIDI checkbox on the MIDI tab) when the Song was saved. Absent/false
        // means a quiescent MIDI tab: no browser MIDI permission request, no port traffic, on open.
        connected: raw.connected === true,
        forwardName: `${raw.forwardName || ''}`,
        forwardChannel
    };
}

const songDefaults = {
    activeStylesheets: "Default",
    captionsRowShowing: false,
    defaultBPM: "80",
    info: "",
    songWidgets: "",
    namedNoteOpacity: "1.00",
    openInfo: "none",
    presentationMode: false,
    allowThemeAutomation: false,
    pluginFiringOrder: [...DEFAULT_PLUGIN_FIRING_ORDER],
    chartOptions: {
        chords: true,
        modes: true,
        detailLine: true,
        showCaptions: true,
        globalCaption: '',
        showNextLine: false,
        stripTonalRoots: false,
        addTransposedRootToChord: false,
        tonalBassMode: Constants.TONAL_BASS_MODE.ROOT,
        tonalAssumePerfectFifth: false,
        tonalHide_mb6: false,
        chartDeltaForMaj7: false,
        HEADNames: [...DEFAULT_CHART_HEAD_NAMES],
        barClass: Constants.SONG_CHART_BAR_CLASS.BOX,
        chartSpacing: 'relaxed',
        chordFontsize: '100%',
        lineCaptionFontsize: '100%',
        barCaptionFontsize: '100%',
        boxCaptionFontsize: '100%'
    },
    rootID: "3",
    sharps: false,
    singleNoteOpacity: "1.00",
    tinyNoteOpacity: "1.00",
    songfileVersion: "V2",
    songName: "RoundMidnight",
    theme: "Snow",

    //run-time fields:
    isHeadless: false,
    gSectionsCurrentIndex: 0,
    gFirstBeatSeen: false,
    gSongModelListener: null,
    captionsRowShowing: false,

    //shared collections:
    noteNamesFuncArr: [...Constants.noteNamesFuncArrDEFAULT],
    fretLengths: Constants.calcFretLengths()    
};

// Sprint 154: Song array -> the property that holds the table id of each entry.
const PRINT_TILE_ARRAY_KEYS = { myTunings: 'baseID', wirings: 'tablename', noteTablesLayout: 'tableID' };

export class SongPersistence {
    //TODO: add arg gSongPreferences so that colorDicts, and others can be set from preferences/template song.
    //SEE: chat conversation about what is safe/unsafe to access here: 
    //        _chat_conversations/infinite-neck/gSongPreferences-chat.md
    constructor(obj = {}, Section_Class) {
        //do these first for non-null defaults, though they may get overwritten by obj.
        this.randomSectionHistory = [];
        this.myTunings = [];
        this.noteTablesLayout = [];
        this.colorDicts = {};
        this.plugins = {};
        this.macros = {};

        Object.assign(this, songDefaults, obj);
        const incomingChartOptions = obj.chartOptions && typeof obj.chartOptions === 'object' ? obj.chartOptions : {};
        this.chartOptions = {
            ...songDefaults.chartOptions,
            ...incomingChartOptions
        };
        this.chartOptions.HEADNames = normalizeChartHeadNames(this.chartOptions.HEADNames);
        this.chartOptions.tonalBassMode = Constants.normalizeTonalBassMode(this.chartOptions.tonalBassMode);
        ['tonalAssumePerfectFifth', 'tonalHide_mb6', 'chartDeltaForMaj7'].forEach((key) => {
            this.chartOptions[key] = this.chartOptions[key] === true;
        });
        this.chartOptions.globalCaption = typeof this.chartOptions.globalCaption === 'string' ? this.chartOptions.globalCaption : '';
        // Sprint 161 it7: the Song's own Tonal.js chord types; installed into Tonal by Globals.setSong().
        this.customChords = normalizeCustomChords(obj.customChords);
        this.pluginFiringOrder = normalizePluginFiringOrder(this.pluginFiringOrder);
        this.myTunings = normalizeMyTunings(this.myTunings);
        this.info = normalizeSongInfo(this.info);
        this.songWidgets = normalizeSongInfo(this.songWidgets);
        this.tutorial = normalizeSongTutorial(this.tutorial);
        this.midiDevice = normalizeMidiDevice(this.midiDevice);
        // Sprint 148 it3: User Function Symbols sets (registry = built-ins + these).  Per-Song, not a shared default.
        this.functionSymbolSets = normalizeUserSets(obj.functionSymbolSets);
        // Sprint 154 it5: the User's Instrument chart widget templates, { top: [], left: [] } (system ones live in source).
        this.chartWidgetTemplates = normalizeUserTemplates(obj.chartWidgetTemplates);
        // Sprint 148 it4: Song-level (column) gates for the DisplayOptions matrix; omitted when empty.
        const displayOptionGates = normalizeSongGates(obj.displayOptionGates);
        if (displayOptionGates) {
            this.displayOptionGates = displayOptionGates;
        } else {
            delete this.displayOptionGates;
        }
        // Sprint 148 it6: Song-DEFAULTS (the tier between the Sections and DISPLAY_OPTIONS_DEFAULTS); omitted when empty.
        const displayOptionsDefault = normalizeSongDisplayOptionsDefault(obj.displayOptionsDefault);
        if (displayOptionsDefault) {
            this.displayOptionsDefault = displayOptionsDefault;
        } else {
            delete this.displayOptionsDefault;
        }

        this.sections = (obj.sections||[]).map(s => new Section_Class(s));
        this.wirings =  (obj.wirings||[]).map(w => new Wiring(w));
        this.noteTablesLayout = normalizeNoteTablesLayout({
            noteTablesLayout: obj.noteTablesLayout,
            myTunings: this.myTunings
        });
        this.plugins = obj.plugins && typeof obj.plugins === 'object' ? { ...obj.plugins } : {};
        this.macros = normalizeSongMacros(obj.macros);
        this.graveyard = new Graveyard(obj.graveyard);
        this.graveyard.setSong(this);
        this.layout = new Layout(obj.layout); //If the file (obj) had a layout, let Layout constructor do Object.assign.
    }

    getLayout(){
        return this.layout;
    }

    static filterPersistentColorDicts(colorDicts){
        if (!colorDicts || typeof colorDicts !== 'object'){
            return colorDicts;
        }
        const filtered = {};
        Object.entries(colorDicts).forEach(([key, scheme]) => {
            if (!scheme || typeof scheme !== 'object'){
                return;
            }
            if (scheme.readOnly || scheme.computed){
                return;
            }
            filtered[key] = scheme;
        });
        return filtered;
    }

    static persistentSongFileReplacer(key, value){
        if (key === 'colorDicts'){
            return SongPersistence.filterPersistentColorDicts(value);
        }
        if (key === 'info') {
            return persistSongInfo(value);
        }
        if (key === 'songWidgets') {
            return persistSongWidgets(value);
        }
        if (key === 'tutorial') {
            //`this` is the object holding the key: the Song (has sections) or a Section (whose tutorial is {caption, prompt}, with no level).
            const isSongTutorial = Array.isArray(this?.sections) || (value && typeof value === 'object' && 'level' in value);
            if (isSongTutorial) {
                //Sprint 152 it5: level 'none' alone is dropped, but a caption or "use caption for tutorial" the author set is kept.
                return isSongTutorialPersistable(value) ? normalizeSongTutorial(value) : undefined;
            }
        }
        if ((key === 'functionSymbolSets' || key === 'customChords') && Array.isArray(value) && value.length === 0) {
            return undefined;
        }
        if (key === 'chartWidgetTemplates') {
            return persistUserTemplates(value);   // only non-empty placements; nothing at all when there are none
        }
        // Sprint 154: the print Layout's transient tiles (ids like tblP46_1__pt3) are never saved.
        if (Array.isArray(value) && PRINT_TILE_ARRAY_KEYS[key]) {
            const idKey = PRINT_TILE_ARRAY_KEYS[key];
            return value.some((entry) => isPrintTileID(entry?.[idKey]))
                ? value.filter((entry) => !isPrintTileID(entry?.[idKey]))
                : value;
        }
        if (key === 'sectionNotesByTable' && value && typeof value === 'object' && Object.keys(value).some(isPrintTileID)) {
            return Object.fromEntries(Object.entries(value).filter(([tableID]) => !isPrintTileID(tableID)));
        }
        if (   key === 'userColors' 
            || key === 'fretLengths' 
            || key === 'noteNamesFuncArr'
            || key === 'noteNamesFuncArrDEFAULT'
            || key === 'gSectionsCurrentIndex'
            || key === 'gFirstBeatSeen'
            || key === 'gSongModelListener'
            || key === 'randomSectionHistory'
            || key === 'isHeadless'
            || key === 'runtime'
            || key === 'recording'
            || key === 'tunings'
            || key === 'userInstrumentTuning'
            ) 
        {
            return undefined;
        }
        return value;
    }

}
