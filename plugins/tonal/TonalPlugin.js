import properties from './properties.json' with { type: 'json' };
import { MenuItemProxy } from '../MenuItemProxy.js';
import { PluginProperty, buildCaption, buildValueReference } from '../PluginProperty.js';
import { buildPluginEventsHelpFooter, buildPluginHelpHeader } from '../pluginHelp.js';
import * as Constants from '../../Constants.js';
import { getSong, getTransportController } from '../../infinite-neck.js';
import * as SongWidgets from '../../SongWidgets.js';
import {
  applyTonalSelection,
  buildOverflowResultSuffix,
  formatTonalSuggestionSummary,
  getTonalSuggestionState,
  resolveStoredTonalValue,
  TONAL_SUGGESTION_LIMIT,
  TonalAutoWrite
} from '../../tonalPicker-functions.js';
import { TonalSourceSet,
         TONAL_TOGGLE_OPTIONS,
         getChord,
         getMode,
         getKeySignatureInfo,
         getTonalBassMenuValue,
         getTonalToggleMenuValue
} from '../../TonalFunctions.js';

const { Note: TonalNote } = globalThis.Tonal?.Note
    ? globalThis.Tonal
    : await import('tonal');

import { linkToSectionChangedTonal, linkToSectionTableTonalSourceSet, linkToSongChartOption } from '../../infinite-neck.js';
import { modeNotesFromStoredMode, parseScaleBestEffort } from  '../chart/chart-tonal-resolver.js';
import { buildInstrumentPickOptions } from '../../pick-triggers.js';

const SOURCE_NOTE_TYPE_OPTIONS = Object.freeze([
  { trigger: 'n', label: 'named', value: TonalSourceSet.NAMEDNOTE },
  { trigger: 's', label: 'single', value: TonalSourceSet.SINGLENOTE },
  { trigger: 't', label: 'tiny', value: TonalSourceSet.TINYNOTE }
]);

function escapeHtml(text) {
  return `${text || ''}`
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function normalizeSuggestionIndex(rawIndex) {
  const parsed = Number.parseInt(rawIndex, 10);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
}

function formatImmediateAcceptCaption(label, suggestion = '', isSelected = false) {
  const safeSuggestion = suggestion || '<none>';
  const checkmark = isSelected ? `<span class='commandCheckmark'>&check;</span>` : '';
  return `${label} ${checkmark}<em>${escapeHtml(safeSuggestion)}</em>`;
}

function normalizeSourceNoteTypeValue(rawValue) {
  switch (`${rawValue || ''}`) {
    case TonalSourceSet.SINGLENOTE:
      return TonalSourceSet.SINGLENOTE;
    case TonalSourceSet.TINYNOTE:
      return TonalSourceSet.TINYNOTE;
    case TonalSourceSet.NAMEDNOTE:
    default:
      return TonalSourceSet.NAMEDNOTE;
  }
}

function sourceNoteTypeLabelFromValue(rawValue) {
  const normalized = normalizeSourceNoteTypeValue(rawValue);
  const match = SOURCE_NOTE_TYPE_OPTIONS.find((option) => option.value === normalized);
  return match ? match.label : 'named';
}

function sourceNoteTypeValueFromLabel(label) {
  const normalizedLabel = `${label || ''}`.toLowerCase();
  const match = SOURCE_NOTE_TYPE_OPTIONS.find((option) => option.label === normalizedLabel);
  return match ? match.value : TonalSourceSet.NAMEDNOTE;
}

export class TonalPlugin {
  constructor() {
    this.id = 'tonal';
    this.registeredName = 'tonal';
    this.menuTrigger = 'o';
    this.eventNames = [];
    this.properties = properties.map((spec) => new PluginProperty(spec));
    this.propertyMap = new Map(this.properties.map((property) => [property.name, property]));
  }

  setManager(manager) {
    this.manager = manager;
  }

  getId() {
    return this.id;
  }

  getRegisteredName() {
    return this.registeredName;
  }

  getMenuTrigger() {
    return this.menuTrigger;
  }

  getEventNames() {
    return [...this.eventNames];
  }

  getProperties() {
    return [...this.properties];
  }

  getProperty(name) {
    return this.propertyMap.get(name) || null;
  }

  resetToDefaults() {
    this.properties.forEach((property) => property.reset());
  }

  loadSongState(persistedProperties = {}, context = {}) {
    this.resetToDefaults();
    const song = context.song || getSong();
    this.refreshDynamicPropertyOptions(song);
    Object.entries(persistedProperties).forEach(([name, value]) => {
      const property = this.getProperty(name);
      if (!property || property.datatype === 'org.dynamide.Action') {
        return;
      }
      this.setPropertyValue(name, value, context);
    });
    this.refreshDynamicPropertyOptions(song);
  }

  exportSongState() {
    this.refreshDynamicPropertyOptions(this.manager?.song || getSong());
    const result = {};
    this.properties.forEach((property) => {
      if (property.datatype === 'org.dynamide.Action') {
        return;
      }
      result[property.name] = property.toPersistedValue();
    });
    return result;
  }

  setPropertyValue(name, rawValue, context = {}) {
    const property = this.getProperty(name);
    if (!property) {
      throw new Error(`TonalPlugin unknown property: ${name}`);
    }

    this.refreshDynamicPropertyOptions(context.song || getSong());
    return property.setValue(rawValue);
  }

  resolveValue(fieldName, context = {}) {
    const song = context.song || getSong();
    if (fieldName === 'targetTable') {
      this.refreshDynamicPropertyOptions(song);
      const value = this.getProperty('targetTable')?.getValue() || '';
      return value.startsWith(Constants.TABLE_ID_PREFIX) ? value.slice(Constants.TABLE_ID_PREFIX.length) : value;
    }
    if (fieldName === 'chordSummary') {
      return formatTonalSuggestionSummary('chord', this.getSuggestionState(song));
    }
    if (fieldName === 'modeSummary') {
      return formatTonalSuggestionSummary('mode', this.getSuggestionState(song));
    }
    if (fieldName === 'sourceNoteType') {
      return this.getCurrentSourceNoteTypeLabel(song);
    }
    if (fieldName === 'bassNote') {
      this.refreshDynamicPropertyOptions(song);
      return getTonalBassMenuValue(song, this.getCurrentSection(song), this.getSelectedTargetTableID());
    }
    if (fieldName === 'assumePerfectFifth') {
      return getTonalToggleMenuValue(song, 'tonalAssumePerfectFifth');
    }
    if (fieldName === 'hideMb6') {
      return getTonalToggleMenuValue(song, 'tonalHide_mb6');
    }
    return undefined;
  }

  getCurrentSourceNoteTypeValue(song = getSong()) {
    const state = this.getSuggestionState(song);
    return normalizeSourceNoteTypeValue(state.tonalSourceSet);
  }

  getCurrentSourceNoteTypeLabel(song = getSong()) {
    return sourceNoteTypeLabelFromValue(this.getCurrentSourceNoteTypeValue(song));
  }

  refreshDynamicPropertyOptions(song = getSong()) {
    const property = this.getProperty('targetTable');
    if (!property) {
      return;
    }
    property.options = this.buildTargetTableOptions(song);
    this.ensureTargetTableSelection(song);
  }

  ensureTargetTableSelection(song = getSong()) {
    const property = this.getProperty('targetTable');
    if (!property) {
      return;
    }
    const options = property.options || [];
    if (options.length === 0) {
      property.value = '';
      property.defaultValue = '';
      return;
    }
    const fallbackValue = `${options[0].value}`;
    const currentDefaultValue = `${property.getDefaultValue() || ''}`;
    if (!options.some((option) => `${option.value}` === currentDefaultValue)) {
      property.defaultValue = fallbackValue;
    }
    const currentValue = `${property.getValue() || ''}`;
    if (!options.some((option) => `${option.value}` === currentValue)) {
      property.value = property.getDefaultValue();
    }
  }

  buildTargetTableOptions(song = getSong()) {
    return buildInstrumentPickOptions(
      this.getEligibleTargetTunings(song),
      (tuning) => `${Constants.TABLE_ID_PREFIX}${tuning.baseID}`
    );
  }

  getEligibleTargetTunings(song = getSong()) {
    if (!song || !Array.isArray(song.myTunings)) {
      return [];
    }
    const wiredDisplayTables = new Set((song.wirings || []).map((wiring) => wiring?.tablename).filter(Boolean));
    return song.myTunings.filter((tuning) => tuning && tuning.baseID && !wiredDisplayTables.has(`${Constants.TABLE_ID_PREFIX}${tuning.baseID}`));
  }

  getSelectedTargetTableID() {
    return `${this.getProperty('targetTable')?.getValue() || ''}`;
  }

  getCurrentSection(song = getSong()) {
    return song && typeof song.getCurrentSection === 'function' ? song.getCurrentSection() : null;
  }

  getCurrentSectionIndex(song = getSong()) {
    if (song && typeof song.getSectionsCurrentIndex === 'function') {
      return song.getSectionsCurrentIndex();
    }
    const section = this.getCurrentSection(song);
    return song && Array.isArray(song.sections) ? Math.max(0, song.sections.indexOf(section)) : 0;
  }

  getAutoWriteValue() {
    const propertyValue = `${this.getProperty('autoWrite')?.getValue() || TonalAutoWrite.CHART_AND_TABLE}`;
    return propertyValue === TonalAutoWrite.TABLE ? TonalAutoWrite.TABLE : TonalAutoWrite.CHART_AND_TABLE;
  }

  getSuggestionState(song = getSong()) {
    this.refreshDynamicPropertyOptions(song);
    return getTonalSuggestionState(
      song,
      this.getCurrentSection(song),
      this.getSelectedTargetTableID(),
      {
        autoWrite: this.getAutoWriteValue(),
        limit: TONAL_SUGGESTION_LIMIT
      }
    );
  }

  getVisibleMenuChildren() {
    const song = this.manager?.song || getSong();
    this.refreshDynamicPropertyOptions(song);
    return [
      this.buildAcceptMenuNode(song),
      this.buildPrintExtraModesNode(),
      this.buildPrintChordNode(),
      this.buildPrintModeNode()
    ].filter(Boolean);
  }

  buildAcceptMenuNode(song = getSong()) {
    const state = this.getSuggestionState(song);
    return new MenuItemProxy(this, {
      name: 'accept',
      caption: buildCaption('accept', 'a'),
      trigger: 'a',
      children: [
        this.getProperty('targetTable').getMenuNodeSpec(this),
        this.getProperty('autoWrite').getMenuNodeSpec(this),
        this.buildSourceNoteTypeNode(),
        this.buildApplySourceNoteTypeToAllSectionsNode(),
        this.buildBassNoteNode(),
        this.buildTonalToggleNode('assumePerfectFifth', 'assume perfect 5th', '5', 'tonalAssumePerfectFifth'),
        this.buildTonalToggleNode('hideMb6', 'hide mb6 chords', '6', 'tonalHide_mb6'),
        this.buildActionNode('prevSection', ', previous section', ',', false),
        this.buildActionNode('nextSection', '. next section', '.', false),
        this.buildActionNode('acceptChordModeAndNext', 'Next :: accept Chord and Mode', 'N', false),
        this.buildSuggestionMenuNode('chord', 'chords', 'c', state),
        this.buildImmediateAcceptNode('chord', 'Chord', 'C', state),
        this.buildSuggestionMenuNode('mode', 'modes', 'm', state),
        this.buildImmediateAcceptNode('mode', 'Mode', 'M', state),
        this.buildActionNode('refresh', `refresh [section ${this.getCurrentSectionIndex(song) + 1}]`, 'r', false),
        this.getProperty('help').getMenuNodeSpec(this)
      ]
    });
  }

  buildSourceNoteTypeNode() {
    const token = `plugin:${this.id}:sourceNoteType`;
    const children = SOURCE_NOTE_TYPE_OPTIONS.map((option) => new MenuItemProxy(this, {
      name: `sourceNoteType:${option.label}`,
      caption: buildCaption(option.label, option.trigger),
      trigger: option.trigger,
      action: 'pluginAction:invoke',
      pluginId: this.id,
      actionName: `setSourceNoteType:${option.label}`,
      popOnBang: true
    }));

    return new MenuItemProxy(this, {
      name: 'sourceNoteType',
      caption: `${buildCaption('source note type', 's')} [${buildValueReference(token)}]`,
      trigger: 's',
      vars: [token],
      children
    });
  }

  buildApplySourceNoteTypeToAllSectionsNode() {
    return new MenuItemProxy(this, {
      name: 'applySourceNoteTypeToAllSections',
      caption: buildCaption('Apply source note type to All sections', 'A'),
      trigger: 'A',
      action: 'pluginAction:invoke',
      pluginId: this.id,
      actionName: 'applySourceNoteTypeToAllSections',
      popOnBang: false
    });
  }

  /** Sprint 161 it9: /fpoab.  The same Song-wide Tonal bass note as /ctb; the bracketed value is the one in effect for the target Instrument. */
  buildBassNoteNode() {
    const token = `plugin:${this.id}:bassNote`;
    const children = Constants.TONAL_BASS_MODE_CHOICES.map((choice) => new MenuItemProxy(this, {
      name: `bassNote:${choice.value}`,
      caption: buildCaption(choice.caption, choice.letter.toLowerCase()),
      trigger: choice.letter.toLowerCase(),
      action: 'pluginAction:invoke',
      pluginId: this.id,
      actionName: `setTonalBassMode:${choice.value}`,
      popOnBang: false
    }));

    return new MenuItemProxy(this, {
      name: 'bassNote',
      caption: `${buildCaption('bass note', 'b')} [${buildValueReference(token)}]`,
      trigger: 'b',
      vars: [token],
      children
    });
  }

  /** Sprint 161 it9: a Song-wide Tonal checkbox as a toggle line.  `a` (auto write) and `h` (help) are taken in this menu, so the triggers are `5` and `6`. */
  buildTonalToggleNode(name, label, trigger, optionName) {
    const token = `plugin:${this.id}:${name}`;
    return new MenuItemProxy(this, {
      name,
      caption: `${buildCaption(label, trigger)} [${buildValueReference(token)}]`,
      trigger,
      vars: [token],
      action: 'pluginAction:invoke',
      pluginId: this.id,
      actionName: `toggleTonalOption:${optionName}`,
      popOnBang: false
    });
  }

  buildPrintExtraModesNode() {
    return this.buildActionNode('printExtraModes', 'print extra modes', 'p', true);
  }

  buildPrintChordNode() {
    return this.buildActionNode('printChord', 'print chord', 'c', true);
  }

  buildPrintModeNode() {
    return this.buildActionNode('printMode', 'print mode', 'm', true);
  }

  buildActionNode(actionName, caption, trigger, popOnBang) {
    return new MenuItemProxy(this, {
      name: actionName,
      caption: buildCaption(caption, trigger),
      trigger,
      action: 'pluginAction:invoke',
      pluginId: this.id,
      actionName,
      popOnBang
    });
  }

  buildSuggestionMenuNode(kind, caption, trigger, state) {
    const token = `plugin:${this.id}:${kind === 'chord' ? 'chordSummary' : 'modeSummary'}`;
    const suggestions = kind === 'chord' ? state.chordSuggestions : state.modeSuggestions;
    const children = [
      this.buildIndexedAcceptNode(kind, 0, suggestions[0] || '<none>', 'a', true)
    ];

    suggestions.forEach((suggestion, index) => {
      children.push(this.buildIndexedAcceptNode(kind, index, suggestion, `${index + 1}`, true));
    });

    return new MenuItemProxy(this, {
      name: kind === 'chord' ? 'chords' : 'modes',
      caption: `${buildCaption(caption, trigger)} [${buildValueReference(token)}]`,
      trigger,
      vars: [token],
      children
    });
  }

  buildIndexedAcceptNode(kind, index, suggestion, trigger, includeOverflow) {
    const label = suggestion || '<none>';
    const actionName = `${kind === 'chord' ? 'acceptChordIndex' : 'acceptModeIndex'}:${index}:${includeOverflow ? 'overflow' : 'plain'}`;
    const caption = trigger === 'a' ? `accept 1: ${label}` : `${trigger}) ${label}`;
    return new MenuItemProxy(this, {
      name: `${kind}:${trigger}`,
      caption: buildCaption(caption, trigger),
      trigger,
      action: 'pluginAction:invoke',
      pluginId: this.id,
      actionName,
      popOnBang: true
    });
  }

  buildImmediateAcceptNode(kind, label, trigger, state) {
    const suggestion = kind === 'chord' ? state.chordSuggestions[0] : state.modeSuggestions[0];
    const suggestionValue = `${suggestion || ''}`;
    const isSelected = suggestionValue !== '' && resolveStoredTonalValue(kind, state) === suggestionValue;
    return new MenuItemProxy(this, {
      name: `acceptFirst${label}`,
      caption: buildCaption(formatImmediateAcceptCaption(label, suggestion, isSelected), trigger),
      trigger,
      action: 'pluginAction:invoke',
      pluginId: this.id,
      actionName: `acceptFirst${label}`,
      popOnBang: false
    });
  }

  invokeAction(actionName, context = {}) {
    const song = context.song || this.manager?.song || getSong();

    switch (actionName) {
      case 'prevSection':
        return this.navigateSection('prev', song);
      case 'nextSection':
        return this.navigateSection('next', song);
      case 'acceptChordModeAndNext':
        return this.acceptChordModeAndNext(song);
      case 'refresh':
        return { result: `refreshed section ${this.getCurrentSectionIndex(song) + 1}` };
      case 'applySourceNoteTypeToAllSections':
        return this.applySourceNoteTypeToAllSections(song);
      case 'printExtraModes':
        return this.printExtraModes(song);
      case 'printChord':
        return this.printChord(song);
      case 'printMode':
        return this.printMode(song);
      case 'help':
        return {
          result: 'Tonal help shown',
          message: this.buildHelpMessage(song),
          preserveMenuStack: true
        };
      case 'acceptFirstChord':
        return this.acceptSuggestion(song, 'chord', 0, false);
      case 'acceptFirstMode':
        return this.acceptSuggestion(song, 'mode', 0, false);
      default:
        if (actionName.startsWith('setSourceNoteType:')) {
          const [, sourceNoteTypeLabel] = actionName.split(':');
          return this.setSourceNoteTypeForCurrentSection(song, sourceNoteTypeLabel);
        }
        if (actionName.startsWith('setTonalBassMode:')) {
          const [, rawMode] = actionName.split(':');
          const bassMode = Constants.normalizeTonalBassMode(rawMode);
          linkToSongChartOption('tonalBassMode', bassMode);
          return { result: `tonal bass note: ${bassMode}` };
        }
        if (actionName.startsWith('toggleTonalOption:')) {
          const [, optionName] = actionName.split(':');
          if (!Object.hasOwn(TONAL_TOGGLE_OPTIONS, optionName)) {
            return { result: `Unknown tonal option: ${optionName}` };
          }
          const newValue = song?.chartOptions?.[optionName] !== true;
          linkToSongChartOption(optionName, newValue);
          return { result: `${TONAL_TOGGLE_OPTIONS[optionName]}: ${newValue}` };
        }
        if (actionName.startsWith('acceptChordIndex:')) {
          const [, rawIndex, overflowFlag] = actionName.split(':');
          return this.acceptSuggestion(song, 'chord', normalizeSuggestionIndex(rawIndex), overflowFlag === 'overflow');
        }
        if (actionName.startsWith('acceptModeIndex:')) {
          const [, rawIndex, overflowFlag] = actionName.split(':');
          return this.acceptSuggestion(song, 'mode', normalizeSuggestionIndex(rawIndex), overflowFlag === 'overflow');
        }
        return { result: `Unknown tonal action: ${actionName}` };
    }
  }

  setSourceNoteTypeForCurrentSection(song = getSong(), sourceNoteTypeLabel = 'named') {
    this.refreshDynamicPropertyOptions(song);
    const tableID = this.getSelectedTargetTableID();
    if (!tableID) {
      return { result: 'No target instrument selected' };
    }
    const sectionIndex = this.getCurrentSectionIndex(song);
    const sourceNoteTypeValue = sourceNoteTypeValueFromLabel(sourceNoteTypeLabel);
    linkToSectionTableTonalSourceSet(sectionIndex, tableID, sourceNoteTypeValue, false);
    linkToSectionChangedTonal();
    return { result: `source note type set to ${sourceNoteTypeLabelFromValue(sourceNoteTypeValue)}` };
  }

  applySourceNoteTypeToAllSections(song = getSong()) {
    this.refreshDynamicPropertyOptions(song);
    const tableID = this.getSelectedTargetTableID();
    if (!tableID) {
      return { result: 'No target instrument selected' };
    }
    const sourceNoteTypeValue = this.getCurrentSourceNoteTypeValue(song);
    (song?.sections || []).forEach((_, sectionIndex) => {
      linkToSectionTableTonalSourceSet(sectionIndex, tableID, sourceNoteTypeValue, false);
    });
    linkToSectionChangedTonal();
    return { result: `applied source note type ${sourceNoteTypeLabelFromValue(sourceNoteTypeValue)} to all sections` };
  }

  navigateSection(direction, song = getSong()) {
    const controller = typeof getTransportController === 'function' ? getTransportController() : null;
    const methodName = direction === 'prev' ? 'prevSection' : 'nextSection';
    if (controller && typeof controller[methodName] === 'function') {
      controller[methodName]();
      return { result: `section ${this.getCurrentSectionIndex(song) + 1}` };
    }

    if (song) {
      if (direction === 'prev' && typeof song.gotoPrevSectionStateOnly === 'function') {
        song.gotoPrevSectionStateOnly(false);
      }
      if (direction === 'next' && typeof song.gotoNextSectionStateOnly === 'function') {
        song.gotoNextSectionStateOnly(false);
      }
    }
    return { result: `section ${this.getCurrentSectionIndex(song) + 1}` };
  }

  acceptChordModeAndNext(song = getSong()) {
    // Match the /fpoa fast-path intent: do C, then M, then n.
    const chordResult = this.acceptSuggestion(song, 'chord', 0, false);
    const modeResult = this.acceptSuggestion(song, 'mode', 0, false);
    const navResult = this.navigateSection('next', song);

    return {
      result: `${chordResult.result}; ${modeResult.result}; ${navResult.result}`
    };
  }

  acceptSuggestion(song, kind, index, includeOverflow) {
    const state = this.getSuggestionState(song);
    const suggestions = kind === 'chord' ? state.chordSuggestions : state.modeSuggestions;
    const hiddenCount = kind === 'chord' ? state.hiddenChordCount : state.hiddenModeCount;
    const suggestion = suggestions[index] || '';
    if (!suggestion) {
      return { result: `No ${kind} suggestions` };
    }

    applyTonalSelection({
      song,
      sectionIndex: this.getCurrentSectionIndex(song),
      tableID: this.getSelectedTargetTableID(),
      kind,
      value: suggestion,
      autoWrite: this.getAutoWriteValue()
    });

    const baseResult = `accepted ${kind} ${index + 1}: ${suggestion}`;
    return {
      result: includeOverflow ? `${baseResult}${buildOverflowResultSuffix(kind, hiddenCount)}` : baseResult
    };
  }

  printExtraModes(song = getSong()) {
    const state = this.getSuggestionState(song);
    const sectionIndex = this.getCurrentSectionIndex(song);
    const extraModes = state.extraModeSuggestions || [];
    const header = `Tonal extra modes: section ${sectionIndex + 1}, table ${this.resolveValue('targetTable', { song }) || '<none>'}`;
    const body = extraModes.length > 0 ? extraModes.map((mode) => `- ${mode}`).join('\n') : '- none';
    return {
      result: `printed ${extraModes.length} modes`,
      message: `<pre>${escapeHtml(header)}\n${escapeHtml(body)}</pre>`,
      preserveMenuStack: true
    };
  }

  printChord(song = getSong()) {
    const sectionIndex = this.getCurrentSectionIndex(song);
    const section = this .getCurrentSection(song);
    const chord = getChord(section.chartChord); //from TonalFunctions
    const header = `Tonal chord: section ${sectionIndex + 1} chartChord: ${section.chartChord}`;
    const body = JSON.stringify(chord, null, 4);
    return {
      result: `printed chord ${section.chartChord}`,
      message: `<pre>${escapeHtml(header)}\n${escapeHtml(body)}</pre>`,
      preserveMenuStack: true
    };
  }

  printMode(song = getSong()) {
    const sectionIndex = this.getCurrentSectionIndex(song);
    const section = this .getCurrentSection(song);
    const mode = getMode(section.chartMode); //from TonalFunctions
    const header = `Tonal mode: section ${sectionIndex + 1} chartMode: ${section.chartMode}`;
    const body = JSON.stringify(mode, null, 4);
    let res = modeNotesFromStoredMode(section.chartMode, section.rootID, {transposeToRootID: true}); //from chart-tonal-resolver.js
    const footer = "transposed notes: "+[...res].join(', ');
    
    return {
      result: `printed mode ${section.chartMode}`,
      message: `<pre>${escapeHtml(header)}\n${escapeHtml(body)}\n${escapeHtml(footer)}</pre>`,
      preserveMenuStack: true
    };
  }

  getApprovedCaptionState(context = {}) {
    const song = context.song || this.manager?.song || getSong();
    const enabled = !!this.manager?.getPluginEntry?.(this.id)?.enabled;
    return {
      enabled
    };
  }

  /** Sprint 153: context.section (when given) is the Section to describe, e.g. the Section an Instrument widget shows;
   *  otherwise the Song's current Section, as before. */
  getApprovedCaptionValue(tokenName, context = {}) {
    const state = this.getApprovedCaptionState(context);
    const section = context.section || this.getCurrentSection(context.song || getSong());
    if (tokenName === 'enharmonicTransposedModeNotes') {
      return this.formatEnharmonicTransposedModeNotes(section);
    } else if (tokenName === 'transposedModeNotesFunctions') {
      return this.formatTransposedModeNotes(section);
    } else if (tokenName === 'enharmonicTransposedChordNotes') {
      return this.formatTransposedChordNotes(true, section);
    } else if (tokenName === 'transposedChordNotes') {
      return this.formatTransposedChordNotes(false, section);
    } else if (tokenName === 'transposedChordNotesFunctions') {
      return this.formatTransposedChordNotesFunctions(false, section);
    } else if (tokenName === 'transposedChordNotesLeadKeyFunctions') {
      return this.formatTransposedChordNotesFunctions(true, section);
    } else if (tokenName === 'keySignatureCount') {
      return this.buildKeySignatureCount(false, section);
    } else if (tokenName === 'keySignatureCountHand') {
      return this.buildKeySignatureCount(true, section);
    } else if (tokenName === 'keySignatureSimplified') {
      return this.buildKeySignatureSimplified(section);
    } else if (tokenName === 'enharmonicChartModeNotes') {
      const mode = getMode(section.chartMode); //from TonalFunctions
      const body = mode.notes.join(', ').replaceAll('b','<small>&flat;</small>');
      return body;
    }
    return '';
  }

  formatEnharmonicTransposedModeNotes(section = this.getCurrentSection(getSong())){
    const notes = this.buildTransposedModeNotes(section);
    const body = notes.join(', ').replaceAll('b','<small>&flat;</small>');
    return body;
  }
  formatTransposedModeNotes(section = this.getCurrentSection(getSong())){
    const notes = this.buildTransposedModeNotes(section).map(TonalNote.simplify);
    const body = SongWidgets.formatTransposedChordNotesFunctions(notes, false, section); 
    return body;
      
  }
  buildTransposedModeNotes(section = this.getCurrentSection(getSong())){
      const theMode = parseScaleBestEffort(section.chartMode);
      const type = theMode?.type || 'no-type';
      const transposedKey = Constants.getPreferredRootName(section.rootID);
      const mode = getMode(transposedKey+' '+type); //from TonalFunctions
      return mode.notes;

      //const body = mode.notes.join(', ').replaceAll('b','<small>&flat;</small>');

      //TODO: this works, so factor the above code into a build* function and add an expansion for the *Functions version below.
      //if (true)return SongWidgets.formatTransposedChordNotesFunctions(mode.notes, false); 
      
      //return body;
  }

  formatTransposedChordNotes(enharmonic=false, section = this.getCurrentSection(getSong())){
    return this.buildTransposedChordNotes(enharmonic, section).join(', ').replaceAll('b','<small>&flat;</small>');
  }
  formatTransposedChordNotesFunctions(relativeToLeadKey=false, section = this.getCurrentSection(getSong())){
    const noteArray = this.buildTransposedChordNotes(false, section);
    return SongWidgets.formatTransposedChordNotesFunctions(noteArray, relativeToLeadKey, section); 
  }

  buildTransposedChordNotes(enharmonic, section = this.getCurrentSection(getSong())){
      const chartChord = getChord(section.chartChord); //from TonalFunctions
      if (!chartChord || chartChord.empty) {
        return [];
      }
      const rootID = section.rootID;
      const transposedRoot = Constants.getPreferredRootName(rootID);
      const transposedChord = getChord(transposedRoot + (chartChord.aliases?.[0] ?? ''));
      if (!transposedChord || transposedChord.empty) {
        return [];
      }
      if (enharmonic){
        return transposedChord.notes; 
      } else {
        return transposedChord.notes.map(TonalNote.simplify); //Tonal.js::Note.simplify removes enharmonic spellings, turning Ebb into D.
      }
  }

  buildKeySignatureCount(wantHand, section = this.getCurrentSection(getSong())){
      const transposedKey = Constants.getPreferredRootName(section.rootID);
      const info = getKeySignatureInfo(transposedKey);
      let body = ' ';
      if (info.sharps > 0){
        body = (wantHand?'&#x261E; ':'')+info.sharps+" sharp"+(info.sharps>1?'s':'');
      } else if (info.flats > 0){
        body = (wantHand?'&#x261E; ':'')+info.flats+" flat"+(info.flats>1?'s':'');
      }
      return body;
  }

  buildKeySignatureSimplified(section = this.getCurrentSection(getSong())){
      const transposedKey = Constants.getPreferredRootName(section.rootID);
      const info = getKeySignatureInfo(transposedKey);
      return info.standardKey;
  }


  buildSummary(song = getSong()) {
    const state = this.getSuggestionState(song);
    const tableID = this.resolveValue('targetTable', { song }) || '<none>';
    return `section=${this.getCurrentSectionIndex(song) + 1} table=${tableID} autoWrite=${this.getAutoWriteValue()} tonalSourceSet=${state.tonalSourceSet || '<none>'} chords=${state.chordSuggestions.length} modes=${state.modeSuggestions.length}`;
  }

  buildHelpMessage(song = getSong()) {
    const state = this.getSuggestionState(song);
    const targetTable = this.resolveValue('targetTable', { song }) || '<none>';
    return `<pre>${buildPluginHelpHeader(this, 'Tonal plugin:', this.buildSummary(song))}

Fast section-by-section approval for Tonal suggestions.

- target table = ${targetTable}
- auto write = ${this.getAutoWriteValue()}
- tonalSourceSet = ${state.tonalSourceSet || '<none>'}
- chord summary = ${formatTonalSuggestionSummary('chord', state)}
- mode summary = ${formatTonalSuggestionSummary('mode', state)}
- /fpo opens the TonalPlugin root menu
- /fpoa keeps instrument, write policy, navigation, and accept actions on stable keys
- /fpoas selects tonal source note type [named|single|tiny] for the current section/table
- /fpoaA applies the current section source note type to all sections for that table
- /fpoab chooses the Song-wide Tonal bass note [root|lowest|any], same as /ctb; the bracket shows the mode in effect for the target instrument, e.g. [lowest>any]
- /fpoa5 toggles assume perfect 5th, /fpoa6 toggles hide mb6 chords (both Song-wide, same as /cta and /cth)
- C accepts the first chord suggestion and stays in /fpoa
- M accepts the first mode suggestion and stays in /fpoa
- N accepts first chord+mode then advances to next section
- c and m open limited 1..9 suggestion lists
- p at /fpo prints the full unfiltered mode list to Messages only
- chart+table writes both Section.chart* and table tonal values

${buildPluginEventsHelpFooter(this)}</pre>`;
  }
}

export default TonalPlugin;