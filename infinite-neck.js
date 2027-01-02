/*  Copyright (c) 2023, 2024 Laramie Crocker http://LaramieCrocker.com  */


import * as Constants from './Constants.js';
import * as Globals from './globals.js';
import EventBus from './event-bus.js';
import {
	expandApprovedTemplate,
	setApprovedValueProviders
} from './approved-values.js';
import { parseAppActionFragment } from './app-action-fragment.js';
import {
	applyColorLook,
	applyStylesheetsTo_gUserColorDict,
	buildColorDicts,
	buildUserColors,
	resetStylesheetEditor,
	setColorFunctionsProviders
} from './colorFunctions.js';
import { assembleColorDicts, repointReferences, sanitizeColorDicts } from './templates/palette/stylesheetPlan.js';
import { OPTIONAL_SHEETS } from './templates/palette/optionalSheets.js';
import {
	addCmdResults,
	hideCmdLine,
	toggleCmdLine,
	txtCmdLine_beforeinput,
	txtCmdLine_keydown,
	txtCmdLine_keypress,
	updateCmdLineView
} from './command-line.js';
import {
	setDisplayOptionsProviders,
	displayOptionsTable
} from './display-options.js';
import {
	draggable
} from './drag.js';
import {
	disposeAllDockables,
	dockAllDockables,
	makeDivDockable,
	isDivFloating,
	setDockCaptureHook,
	setDragEndCaptureHook,
	setZIndexCaptureHook,
	setHandleOrientationCaptureHook
} from './dockable.js';
import { 
	gPresentation, 
	PalettePresentation 
} from './presentation.js';
import {
	getFontSize,
	getUIFontSize,
	hideGraveyard,
	getNoteFontSize,
	runActionByName,
	
	setUIFontSize,
	setNoteFontSize,
	setKeyHandlerProviders,
	document_keydown,
	document_keypress,
	document_keyup
} from './key-handlers.js';
import { createChartInputController } from './ChartInput.js';
import { parseCustomChordsText, formatCustomChordErrors, formatCustomChordsText, applyCustomChords } from './CustomChords.js';
import { closeTonalBassPopup, installTonalBassWidget } from './tonalBassWidget.js';
import { midinumToScientificPitch } from './TonalFunctions.js';
import {
	beatsLooping,
	restartLoopSections,
	sectionsLooping
} from './looper.js';
import './menu.js';
import {
	buildCellsFromSelector,
	cellBuilder,
	clearAll,
	clearHighlights,
	colorNote,
	computeCellSizing,
	fillChord,
	highlightOneNote,
	replay,
	setNotetableProviders,
	showHighlightsForBeat,
	fullRepaint,
	applyPianoSkeuomorphicTableCssVars
} from './NoteTableController.js';
import { isPianoSkeuomorphicEnabled } from './templates/piano/piano-skeuomorphic.builder.js';
import * as NoteTableRenderCache from './NoteTableRenderCache.js';
import {
	Note
} from './Note.js'; 
import {
	Song
} from './Song.js';
import {
	clearRecordedNotes,
	setSectionRecorderProviders
} from './section-recorder.js';
import './svgLines.js';
import {
	getDefaultTheme,
	getThemes,
	installUserTheme,
	controlsToTheme,
	setOneCssVar,
	applyThemeToTableElement
} from './themeFunctions.js';
import * as SectionPrinter from './section-printer.js';
import * as TableBuilder from './TableBuilder.js';
import * as TuningsLibrary from './TuningsLibrary.js';
import {
	gUserColorDict,
	gUserColorDictRolesDefault,
	gUserColorDictFingeringsDefault,
	gUserColorDictHighlightsDefault,
	gDefault_CycleOfColors,
	gAllClear,
	gUserColorDictOEM
} from './userColors.js';
import {
	scrollToTop,
	toInt
} from './utils.js';
import {
	canonicalizeChordForStorage,
	canonicalizeModeForStorage
} from './plugins/chart/chart-tonal-resolver.js';
import { installFillPageSelects } from './fillPageSelectBuilder.js';
import { formatTransposedChordNotesFunctions } from './SongWidgets.js';

import { installLoopTimingModeControls } from './looper-timing-select-handler.js';
import * as SongLibrary from './SongLibrary.js';
import { downloadLibraryWorkbook, getWorkbookSongState, initializeWorkbook, mountLibraryWorkbook, updateWorkbookSongState } from './WorkbookUI.js';
import { WORKBOOK_FILE_TYPE } from './Workbook.js';
import { escapeHtml, renderSongInstrumentBadges } from './InstrumentRoleBadges.js';

import * as WiringBuilder from './templates/WiringBuilder.js';
import { ThemesBuilder }  from './templates/themes.builder.js';
import { PaletteBuilder } from './templates/palette/palette.builder.js';
import { InfoBuilder } from './templates/info/info.builder.js';
import { MobileKeyboardBuilder } from './templates/mobile-keyboard/mobile-keyboard.builder.js';
import { MidiTabBuilder } from './templates/midi/midi.builder.js';
import { MacroBuilder } from './templates/macros/macros.builder.js';
import { SongWidgetsBuilder } from './templates/songwidgets/songwidgets.builder.js';
import { FunctionSymbolsBuilder } from './templates/function-symbols/function-symbols.builder.js';
import { DisplayOptionsMatrixBuilder } from './templates/display-options/display-options.builder.js';
import { DISPLAY_OPTIONS_DEFAULTS, isDisplayOptionKey, hideKeyForNoteType, normalizeSongDisplayOptionsDefault } from './templates/display-options/displayOptionsMeta.js';
import { parseGateDirection } from './templates/display-options/displayOptionsGates.js';
import { pickOpenTimeSizes } from './templates/display-options/displayOptionsOpenSizes.js';
import {
	planSaveDiff, planSaveAll, planClear, planClearCell, planGate, applyPlan, keysInSyncWithModel,
	planCurrentToSongDefaults, planClearSongDefaults,
	undoLastDisplayOptionsOp, canUndoDisplayOptionsOp
} from './templates/display-options/displayOptionsPlan.js';
import { resolveSet as resolveFunctionSymbolSet, BUILTIN_SETS as FUNCTION_SYMBOL_BUILTIN_SETS } from './templates/function-symbols/functionSymbolSets.js';
import { getSanitizedInfo, getSanitizedPlainText, getSanitizedSongWidgets } from './html-sanitizer.js';
import { SectionDrawerBuilder } from './templates/section-drawer.builder.js';
import { TransportBuilder } from './templates/transport.builder.js';
import { SectionStatusBuilder } from './templates/SectionStatus/section-status.builder.js';
import { InstrumentChartBuilder } from './templates/InstrumentChart/instrument-chart.builder.js';
import { PrintLayoutController } from './templates/printlayout/printlayout.controller.js';
import { PrintLayoutBuilder } from './templates/printlayout/printlayout.builder.js';
import { TutorialPromptBuilder, buildTutorialPromptModel, renderPracticeList } from './templates/tutorial/tutorial.builder.js';
import {
	applyCaptionToSectionTutorial,
	applyPromptToSectionTutorial,
	canEditTutorialCaption,
	canEditTutorialPrompt,
	captionTextToCaption,
	filterIncludedLoopSectionIndex,
	getLoopCaptionModel,
	isLoopSubsetInEffect,
	isTutorialSong,
	normalizeTutorialMode,
	normalizeTutorialProgress,
	promptTextToPrompt,
	readTutorialProgressFromStorage,
	TUTORIAL_MODES,
	toggleAllIncludeInLooping,
	toggleBookmarkSection,
	toggleDoneSection,
	toggleIncludeInLooping,
	writeTutorialProgressToStorage
} from './Tutorial.js';
import { setLoopSectionFilter } from './SongNavigationHooks.js';

import './plugins/registerPlugins.js';
import pluginManager from './plugins/pluginRuntime.js';
import { TransportController } from './transport-controller.js';
import { runMacroLine, runSongMacroById } from './MacroEngine.js';
import { Messages } from './Messages.js';
import { UserLog } from './UserLog.js';

// If running in a browser, call appInit() on DOM ready.  Browser loads DOM, then since index.html pulls in this module, this module is run after DOM loaded.  
// This top-level code runs first, which calls appInit().
if (typeof window !== 'undefined' && typeof $ !== 'undefined') {
	$(function() {
		if (typeof appInit === 'function') appInit();
	});
}

	
	const DEFAULT_BEATS_PER = 4;
	const DEFAULT_BPM = 80;
	const NOTE_TABLE_RENDER_CACHE_ENABLED = true;
	const NOTE_TABLE_RENDER_CACHE_TIMING_ENABLED = true;


	// Section Index (high-level)
	// 1) Core providers and accessors
	// 2) Section/song state helpers
	// 3) File open/save and persistence
	// 4) UI event binding and control wiring
	// 5) App init and EventBus integration

	//==================== 1) Core providers and accessors ====================
	
	var gAppInit_running = false; //set in appInit() and cleared when done and Promises from loadTemplate() have returned..
	export function appInit_running(){
		return gAppInit_running;
	}

	let gUrlMacroRunAttempted = false;
	let gFullscreenLeadSheetLineVisible = false;
	let gFullscreenChartVisible = false;
	let gCurrentSongLibraryHref = '';
	let gPendingSongLibraryHref = '';
	let gCurrentWorkbookPath = '';   //Sprint 157: the Workbook path the current Song was opened from or saved to, else ''
	let gCurrentWorkbookMount = '';  //Sprint 158: which mounted Workbook that path is in ("workbook" is the built-in one), else ''
	let gPendingWorkbookPath = '';
	let gPendingWorkbookMount = '';
	let chartInputController = null;
	export function getSong(){
		return Globals.getSong();
	}

	function getChartInputController() {
		if (!chartInputController) {
			chartInputController = createChartInputController({
				getSong,
				getSectionsCurrentIndex,
				linkToSectionChartChord,
				linkToSectionChartMode,
				createNewSectionAfterCurrent: createChartInputSectionAfterCurrent,
				firstSection: () => getTransportController().goFirstSection(),
				prevSection: () => getTransportController().prevSection(),
				nextSection: () => getTransportController().nextSection(),
				lastSection: () => getTransportController().lastSection()
			});
		}
		return chartInputController;
	}

	const transportController = new TransportController();
	export function getTransportController() {
		return transportController;
	}

	function refreshFileMenuSongInstrumentBadges() {
		const target = $('#fileMenuSongInstrumentBadges');
		if (target.length === 0 || !getSong() || typeof target.html !== 'function') {
			return;
		}
		target.html(renderSongInstrumentBadges(getSong(), { allowUnknown: true }));
	}

	export function copyApprovedPattern(name) {
		if (!name) {
			return;
		}
		const text = String(name).startsWith('${') ? String(name) : '${' + String(name) + '}';
		void navigator.clipboard.writeText(text);
	}

	export function copySongLink(songName) {
		const songPath = `${songName || ''}`.trim();
		if (!songPath || typeof window === 'undefined') {
			return;
		}
		const url = new URL(window.location.href);
		url.search = '';
		url.hash = '';
		url.searchParams.set('song', songPath);
		void navigator.clipboard.writeText(url.toString().replaceAll('%2F','/')); //safe to have song= have '/' and not '%2F' for slashes.
	}

	let WIRING_OPEN = false;
	export function restoreWiringOpenState(){
		setWiringOpenState(WIRING_OPEN);
	}
	export function setWiringOpenState(open) {
		WIRING_OPEN = !!open;
		if (WIRING_OPEN) {
			$(".divWiring").show();
			$(".showWiringButton").addClass("ShowWiringButtonOpen");
		} else {
			$(".divWiring").hide();
			$(".showWiringButton").removeClass("ShowWiringButtonOpen");
		}
	}
	export function toggleWiringOpenState() {
		setWiringOpenState(!WIRING_OPEN);
	}

	function installModuleProviders(){
		InstrumentChartBuilder.setProviders({
			getSection: (sectionIndex) => getSong().sections[sectionIndex],
			getUserTemplates: () => getSong()?.chartWidgetTemplates
		});
		PrintLayoutController.setProviders({
			getSong,
			reinstallTables: () => {
				EventBus.trigger('ReinstallAllTuningsTables');
				if (!isPrintLayoutActive()) {
					// leaving print: the rebuilt tables need their Wiring widgets again (print tiles have none)
					EventBus.trigger('UpdateAllWiringSelects');
				}
			},
			getThemeId: () => $('#selThemes').val(),
			setThemeId: (themeId) => { $('#selThemes').val(themeId).trigger('change'); },
			isFullscreen: isFullscreenActive,
			leaveFullscreen: () => leaveFullscreen(),
			dockAll: () => dockAllDockables(),
			gotoSection: (sectionIndex) => getSong().gotoSection(sectionIndex),
			printPage: () => window.print()
		});
		setDisplayOptionsProviders({
			getSong,
			controlsToDisplayOptions
		});
		setApprovedValueProviders({
			getBPM,
			getCurrentSection,
			getSectionsCurrentIndex,
			getSong,
			getRootKey: () => getCurrentSection().getRootKey(),
			getRootKeyLead: () => getCurrentSection().getRootKeyLead(),
			addToUserLog: (subSystem, message) => UserLog.addToUserLog(subSystem, message),
			formatNoteNamesFunctions: (noteNames, section) => formatTransposedChordNotesFunctions(noteNames, false, section),
			getChartDisplayForSection: (kind, section) => SectionPrinter.getChartDisplayValue(
				kind === 'chord' ? section.chartChord : section.chartMode,
				kind,
				getSong().chartOptions || {},
				{ section, escapeHtml: true }
			),
			getTransposeCaptionValue: (tokenName) => {
				const plugin = pluginManager.getPluginById('transpose');
				if (!plugin || typeof plugin.getApprovedCaptionValue !== 'function') {
					return '';
				}
				return plugin.getApprovedCaptionValue(tokenName, {
					song: getSong(),
					section: getCurrentSection()
				});
			},
			getArpeggioCaptionValue: (tokenName) => {
				const plugin = pluginManager.getPluginById('arpeggio');
				if (!plugin || typeof plugin.getApprovedCaptionValue !== 'function') {
					return '';
				}
				return plugin.getApprovedCaptionValue(tokenName, {
					song: getSong(),
					section: getCurrentSection()
				});
			},
			getFillCaptionValue: (tokenName) => {
				const plugin = pluginManager.getPluginById('fill');
				if (!plugin || typeof plugin.getApprovedCaptionValue !== 'function') {
					return '';
				}
				return plugin.getApprovedCaptionValue(tokenName, {
					song: getSong(),
					section: getCurrentSection()
				});
			},
			getTonalCaptionValue: (tokenName, section) => {
				const plugin = pluginManager.getPluginById('tonal');
				if (!plugin || typeof plugin.getApprovedCaptionValue !== 'function') {
					return '';
				}
				// Sprint 153: an Instrument widget passes the Section that Instrument shows; otherwise the current Section.
				return plugin.getApprovedCaptionValue(tokenName, {
					song: getSong(),
					section: section || getCurrentSection()
				});
			}
		});
		setNotetableProviders({
			getBeatNumber,
			getCurrentSection,
			getSong,
			hideNoteClickedCaption,
			resetNoteNames,
			setNoteClickedCaption,
			showBeats,
			turnOffHiding
		});
		setSectionRecorderProviders({
			getCurrentSection,
			clearHighlights
		});
		setKeyHandlerProviders({
			addBeat,
			cycleThruKeys,
			cycleThruLeadKeys,
			cycleThruNutWidths: (...args) => cycleThruNutWidths(...args),
			downloadBackupThenClearGraveyard,
			downloadBackupThenClearGraveyardByType,
			downloadPlayedNotes,
			enterFullscreen,
			fixDockableHandlesIfFullscreen,
			getBPM,
			getCurrentSection,
			getDisplayOptionsClearState,
			getDisplayOptionsSaveState,
			getPersistentSongFile,
			getSectionsCurrentIndex,
			getSong,
			getTransportController,
			hideAllMenuDivs,
			hideFullscreenLeadSheetLine,
			hideFullscreenChart,
			hideFullscreenAllCharts,
			handleBtnSaveDiff,
			handleBtnSaveAll,
			handleBtnDeleteDisplayOptions,
			clearDisplayOptionsCell,
			setDisplayOptionsGate,
			undoDisplayOptionsOp,
			showDisplayOptionsMatrix,
			isDisplayOptionsShowMessages,
			toggleDisplayOptionsShowMessages,
			highlightOneNote,
			leaveFullscreen,
			linkToSongChartOption,
			printSections,
			printSectionsInput,
			printSectionsNotes,
			printSectionsOptions,
			printSectionsChart,
			printSectionsLine,
			sectionChanged,
			setPresentationMode,
			setTutorialMode,
			setNamedNoteOpacity,
			setSingleNoteOpacity,
			setTinyNoteOpacity,
			showAllNoteNames,
			toggleShowAllNoteNames,
			showInfoDialog,
			showMacroDialog,
			showOneMenu,
			getMyTunings: TuningsLibrary.getMyTunings,
			showTuning: TuningsLibrary.showTuning,
			hideTuning: TuningsLibrary.hideTuning,
			toggleFullscreen,
			toggleRecording,
			transpose,
			transposeSong,
			transposeSongKeys,
			updateFontLabel,
			updateSectionsStatus,
			refreshTutorialPrompt,
			toggleQuickMenu,
			hideQuickMenu,
			showQuickMenu
		});
		setColorFunctionsProviders({
			getSong,
			getCurrentSection,
			doingAutomaticColor: (...args) => doingAutomaticColor(...args),
			doingAutomaticColorHighlight: (...args) => doingAutomaticColorHighlight(...args),
			fullRepaint,
			displayOptionsChanged: refreshDisplayOptionsSaveActionRequired
		});
		transportController.setProviders({
			getBPM,
			getCurrentSection,
			getSectionsCurrentIndex,
			getSong,
			replayCurrentSectionView,
			setBPM,
			syncSectionUi
		});
	}

	installModuleProviders();

	let version =  {"gitTag": "NOT INITIALIZED"}
	function fetchVersionInBrowser() {
		// Fetch version.json once at module load and store in module-level const
		version = { gitTag: 'LOADING', error: null };
		fetch('version.json')
			.then(response => {
				if (!response.ok) throw new Error('Failed to load version.json');
				return response.json();
			})
			.then(json => {
				version = json;
			})
			.catch(err => {
				version = { gitTag: 'ERROR', error: err.message };
				console.error('Error loading version.json:', err);
			});
	}

	export function getVersionString() {
	  return 	(version.gitTag || 'UNKNOWN');
	}
	export function getVersionObject(){
		return (version || {"error": "version didn't load"});
	}

	export function getCurrentSection(){
	    return getSong().getCurrentSection();
	}

	export function getSectionsCurrentIndex(){
	    return getSong().getSectionsCurrentIndex();
	}

	export function getSections(){
	    return getSong().getSections();
	}

	export function setPresentationMode(shouldAutomate){
		if (!getSong()){
			return;
		}
		getSong().presentationMode = !!shouldAutomate;
		$("#cbPresentationMode").prop("checked", !!getSong().presentationMode).trigger('change');
	}

	export function setTutorialMode(mode){
		if (!getSong()){
			return TUTORIAL_MODES.NONE;
		}
		const normalizedMode = normalizeTutorialMode(mode);
		const existingTutorial = getSong().tutorial && typeof getSong().tutorial === 'object' ? getSong().tutorial : {};
		getSong().tutorial = {
			...existingTutorial,
			level: normalizedMode
		};
		sectionChanged();
		resetTutorialChrome();
		if (normalizedMode === TUTORIAL_MODES.STRICT){
			// Record the hidden state in the Layout, so that ESC (leaveFullscreen -> Layout.doToggles) does not show these again.
			// #topControlsCaptions holds the Song title, the Section caption and the Widget Row.  Switching away from strict leaves
			// the flags alone (SHIFT+A and /vs... bring them back).
			const layout = getSong().getLayout();
			layout.toggleCaptionRow(false);
			layout.toggleInstrumentCaptions(false);
		}
		if (sectionsLooping()){
			applyLoopSectionsUi(true); //the caption depends on the mode
		}
		return normalizedMode;
	}

	export function resetTutorialChrome(){
		//reset it either direction.
		if (isStrictTutorial()){
			$('#divTopCaptions').hide();
			$(".dockable-handle").hide();
			$('#topControlsCaptions').hide();
			$('.captionRow').hide();
			$('#transport').hide();
			setWiringOpenState(false); 
			PalettePresentation.lockKeep();
			$("td.note").css({"cursor": "no-drop"});
			$(".leftRailSectionStatusHost").hide();
			$(".fretTableLeftCaption").hide();
		} else {
			$('#divTopCaptions').show();
			$(".dockable-handle").show();
			$('#topControlsCaptions').show();
			//leave off for now.  You can always turn them on with SHIFT+A
			//    $('.captionRow').show();
			$('#transport').show();
			PalettePresentation.unlockKeep();
			$("td.note").css({"cursor": "pointer"});
		}
	}

	const tutorialRuntimeState = {
		song: null,
		progress: null,
		includeInLoopingSectionIndexes: null,
		lessonSectionListOpen: false,
		hamburgerControlsOpen: true,
		promptEditSection: null,  //Sprint 152 it3: the Section object whose prompt is being edited in the wizard-mode textarea, or null
		captionEditSection: null,  //Sprint 152 it4: the Section object whose tutorial caption is being edited, or null
		bpmEditing: false  //Sprint 152 it5: strict mode, the BPM button is showing its text box and check button
	};

	function getTutorialStorageEntry(song = getSong()){
		return {
			...song,
			href: gCurrentSongLibraryHref || $("#txtFilename").val() || song?.songName || '',
			SectionCount: Array.isArray(song?.sections) ? song.sections.length : 0
		};
	}

	function getTutorialFallbackStorageEntry(song = getSong()){
		const fallbackHref = $("#txtFilename").val() || song?.songName || '';
		if (!fallbackHref || !gCurrentSongLibraryHref || fallbackHref === gCurrentSongLibraryHref){
			return null;
		}
		return {
			...song,
			href: fallbackHref,
			SectionCount: Array.isArray(song?.sections) ? song.sections.length : 0
		};
	}

	function hasTutorialProgress(progress = {}){
		return Array.isArray(progress.doneSectionIndexes) && progress.doneSectionIndexes.length > 0
			|| progress.bookmarkSectionIndex !== null;
	}

	function resetTutorialRuntimeForSongIfNeeded(song = getSong()){
		if (tutorialRuntimeState.song === song){
			return;
		}
		tutorialRuntimeState.song = song;
		tutorialRuntimeState.progress = null;
		//Sprint 157 it2: a Workbook Song remembers its Include in Looping in the Workbook (not in the Song); every other Song starts with all Sections.
		tutorialRuntimeState.includeInLoopingSectionIndexes = gCurrentWorkbookPath
			? (getWorkbookSongState(gCurrentWorkbookMount, gCurrentWorkbookPath)?.includeInLooping ?? null)
			: null;
		tutorialRuntimeState.lessonSectionListOpen = false;
		tutorialRuntimeState.hamburgerControlsOpen = true;
		tutorialRuntimeState.promptEditSection = null; //a different Song: the old editor (if any) is simply discarded
		tutorialRuntimeState.captionEditSection = null;
		tutorialRuntimeState.bpmEditing = false;
		resetTutorialChrome();
	}

	function getTutorialProgress(){
		const song = getSong();
		resetTutorialRuntimeForSongIfNeeded(song);
		if (!tutorialRuntimeState.progress){
			if (gCurrentWorkbookPath){
				//Sprint 157 it2: a Workbook Song reads Bookmark and Done from the Workbook only (never from Browser Storage).
				const sectionCount = Array.isArray(song?.sections) ? song.sections.length : 0;
				tutorialRuntimeState.progress = normalizeTutorialProgress(getWorkbookSongState(gCurrentWorkbookMount, gCurrentWorkbookPath)?.progress ?? {}, sectionCount);
				return tutorialRuntimeState.progress;
			}
			const storageEntry = getTutorialStorageEntry(song);
			let progress = readTutorialProgressFromStorage(storageEntry);
			if (!hasTutorialProgress(progress)){
				const fallbackStorageEntry = getTutorialFallbackStorageEntry(song);
				if (fallbackStorageEntry){
					const fallbackProgress = readTutorialProgressFromStorage(fallbackStorageEntry);
					if (hasTutorialProgress(fallbackProgress)){
						progress = writeTutorialProgressToStorage(storageEntry, fallbackProgress);
					}
				}
			}
			tutorialRuntimeState.progress = progress;
		}
		return tutorialRuntimeState.progress;
	}

	function saveTutorialProgress(progress){
		if (gCurrentWorkbookPath){
			const sectionCount = Array.isArray(getSong()?.sections) ? getSong().sections.length : 0;
			tutorialRuntimeState.progress = normalizeTutorialProgress(progress, sectionCount);
			void updateWorkbookSongState(gCurrentWorkbookMount, gCurrentWorkbookPath, { progress: tutorialRuntimeState.progress });
			return tutorialRuntimeState.progress;
		}
		tutorialRuntimeState.progress = writeTutorialProgressToStorage(getTutorialStorageEntry(), progress);
		return tutorialRuntimeState.progress;
	}

	/** Sprint 157 it2: Include in Looping is remembered only for a Workbook Song, and in the Workbook. */
	function saveIncludeInLoopingToWorkbook(){
		if (gCurrentWorkbookPath){
			void updateWorkbookSongState(gCurrentWorkbookMount, gCurrentWorkbookPath, { includeInLooping: tutorialRuntimeState.includeInLoopingSectionIndexes });
		}
	}

	/** What Save to Workbook stores with the Song: the Bookmark / Done in effect now (from the Workbook if the Song is already
	 *  a Workbook Song, else from Browser Storage, which is the last time it is consulted) and the current Include in Looping. */
	function getSongProgressState(){
		const song = getSong();
		resetTutorialRuntimeForSongIfNeeded(song);
		const include = tutorialRuntimeState.includeInLoopingSectionIndexes;
		return {
			progress: getTutorialProgress(),
			includeInLooping: Array.isArray(include) ? [...include] : null
		};
	}

	/** Sprint 152 it3 (wizard mode): accepts the open prompt editor, if any, by sanitizing the textarea and writing it to
	 *  `section.tutorial.prompt` of the Section that was being edited (which is not necessarily the current Section any more:
	 *  looping may have moved on).  Returns true when a prompt edit was written.
	 *  The edit state is cleared before anything else, so the blur that removing the textarea can fire is ignored. */
	function commitTutorialPromptEdit(){
		const section = tutorialRuntimeState.promptEditSection;
		const editor = document.getElementById('tutorialPromptEditor');
		if (!section || !editor){
			return false;
		}
		tutorialRuntimeState.promptEditSection = null;
		const prompt = promptTextToPrompt(editor.value, getSanitizedInfo);
		const tutorial = applyPromptToSectionTutorial(section.tutorial, prompt);
		if (tutorial){
			section.tutorial = tutorial;
		} else {
			delete section.tutorial;
		}
		return true;
	}

	/** The Edit Prompt button (wizard mode). */
	export function tutorialEditPrompt(){
		const song = getSong();
		if (!song || !canEditTutorialPrompt(song)){
			return;
		}
		resetTutorialRuntimeForSongIfNeeded(song);
		tutorialRuntimeState.promptEditSection = getCurrentSection();
		renderTutorialPrompt();
		$('#tutorialPromptEditor').trigger('focus');
	}

	/** Sprint 152 it4: like commitTutorialPromptEdit, for the tutorial caption (`section.tutorial.caption`, plain text). */
	function commitTutorialCaptionEdit(){
		const section = tutorialRuntimeState.captionEditSection;
		const editor = document.getElementById('tutorialCaptionEditor');
		if (!section || !editor){
			return false;
		}
		tutorialRuntimeState.captionEditSection = null;
		const caption = captionTextToCaption(editor.value, getSanitizedPlainText);
		const tutorial = applyCaptionToSectionTutorial(section.tutorial, caption);
		if (tutorial){
			section.tutorial = tutorial;
		} else {
			delete section.tutorial;
		}
		return true;
	}

	/** Sprint 152 it4: the Edit Caption button (wizard mode, and not when "use caption for tutorial" is on). */
	export function tutorialEditCaption(){
		const song = getSong();
		if (!song || !canEditTutorialCaption(song)){
			return;
		}
		resetTutorialRuntimeForSongIfNeeded(song);
		tutorialRuntimeState.captionEditSection = getCurrentSection();
		renderTutorialPrompt();
		$('#tutorialCaptionEditor').trigger('focus');
	}

	export function tutorialCaptionEditorBlurred(){
		if (commitTutorialCaptionEdit()){
			renderTutorialPrompt();
		}
	}

	/** Sprint 152 it5 (strict mode): accepts the open BPM text box, if any.  The edit state is cleared first, so the focusout
	 *  that removing the box can fire is ignored.  The value goes through the same TransportController.setBPM as the File menu
	 *  page's #txtBPM (sets Song.defaultBPM, updates every `.bpm`, restarts a running loop); a non-positive or non-numeric
	 *  entry is ignored there.  Returns true when an edit was open. */
	function commitTutorialBpmEdit(){
		const input = document.getElementById('txtTutorialBPM');
		if (!tutorialRuntimeState.bpmEditing || !input){
			return false;
		}
		tutorialRuntimeState.bpmEditing = false;
		getTransportController().setBPM($(input).val());
		return true;
	}

	/** The BPM button: replaced by a text box (focused) and a check button. */
	export function tutorialEditBpm(){
		const song = getSong();
		if (!song || normalizeTutorialMode(song.tutorial?.level) !== TUTORIAL_MODES.STRICT){
			return;
		}
		resetTutorialRuntimeForSongIfNeeded(song);
		tutorialRuntimeState.bpmEditing = true;
		renderTutorialPrompt();
		$('#txtTutorialBPM').trigger('focus').trigger('select');
	}

	/** The check button, or focusout of the text box (a click elsewhere, ENTER, Esc): accept the value and show the button again. */
	export function tutorialCommitBpm(){
		if (commitTutorialBpmEdit()){
			renderTutorialPrompt();
		}
	}

	/** focusout of the prompt textarea: accept the edit, then render the prompt (and the warning goes away with the textarea). */
	export function tutorialPromptEditorBlurred(){
		if (commitTutorialPromptEdit()){
			renderTutorialPrompt();
		}
	}

	/** Sprint 152 it5 r2: re-renders the Prompt Area now (what a navigation button does), for edits made elsewhere:
	 *  /vpu, #txtCaption, /sc.  Does nothing before the Song exists or while headless. */
	export function refreshTutorialPrompt(){
		const song = getSong();
		if (!song || song.isHeadless){
			return;
		}
		renderTutorialPrompt();
	}

	function renderTutorialPrompt(){
		const song = getSong();
		resetTutorialRuntimeForSongIfNeeded(song);
		// Any re-render (a Section change from looping, a list click, a mode change) accepts an open prompt edit first,
		// because the render is about to replace the textarea.
		commitTutorialPromptEdit();
		commitTutorialCaptionEdit();
		commitTutorialBpmEdit();
		const options = {
			song,
			currentSectionIndex: getSectionsCurrentIndex(),
			progress: getTutorialProgress(),
			includeInLoopingSectionIndexes: tutorialRuntimeState.includeInLoopingSectionIndexes,
			lessonSectionListOpen: tutorialRuntimeState.lessonSectionListOpen,
			hamburgerControlsOpen: tutorialRuntimeState.hamburgerControlsOpen,
			sectionsLoopActive: sectionsLooping(),
			beatsLoopActive: beatsLooping(),
			promptEditing: !!tutorialRuntimeState.promptEditSection,
			captionEditing: !!tutorialRuntimeState.captionEditSection,
			bpmEditing: tutorialRuntimeState.bpmEditing
		};
		const html = TutorialPromptBuilder.renderToDest(options);
		if (tutorialRuntimeState.promptEditSection && !document.getElementById('tutorialPromptEditor')){
			tutorialRuntimeState.promptEditSection = null; //the editor could not be shown (mode changed, no Prompt Area yet): do not leave a stale edit pending
		}
		if (tutorialRuntimeState.captionEditSection && !document.getElementById('tutorialCaptionEditor')){
			tutorialRuntimeState.captionEditSection = null;
		}
		if (tutorialRuntimeState.bpmEditing && !document.getElementById('txtTutorialBPM')){
			tutorialRuntimeState.bpmEditing = false;
		}
		renderPracticeListHost(options);
		return html;
	}

	/** Sprint 152: wizard mode's Section list.  Filled only in wizard mode, so strict and none leave #divPracticeList empty (and hidden).
	 *  Always a full re-render, never patched in place, so that focus does not stay in a checkbox and swallow the keyboard shortcuts. */
	function renderPracticeListHost(options){
		const song = options.song;
		if (!song || song.isHeadless){
			return;
		}
		const isWizard = normalizeTutorialMode(song.tutorial?.level) === TUTORIAL_MODES.WIZARD;
		$('#divPracticeList').html(isWizard ? renderPracticeList(buildTutorialPromptModel(options)) : '');
		song.getLayout().applyPracticeListVisibility();
		updateLoopSubsetIndicator();
	}

	/** Sprint 152: body.loopSubset makes every Looper Light dashed (section-status.css) while a subset of Sections is
	 *  in effect for Section looping.  Beat looping ignores IncludeInLooping, so it is solid then. */
	function updateLoopSubsetIndicator(){
		const song = getSong();
		if (!song || song.isHeadless){
			return;
		}
		const sectionCount = Array.isArray(song.sections) ? song.sections.length : 0;
		const subset = isTutorialSong(song)
			&& isLoopSubsetInEffect(tutorialRuntimeState.includeInLoopingSectionIndexes, sectionCount);
		$('body').toggleClass('loopSubset', subset && !beatsLooping());
	}

	function refreshTutorialLoopCaption(){
		updateLoopSubsetIndicator();
		if (!sectionsLooping()){
			return;
		}
		applyLoopSectionsUi(true);
	}

	export function tutorialToggleHamburgerControls(){
		resetTutorialRuntimeForSongIfNeeded(getSong());
		tutorialRuntimeState.hamburgerControlsOpen = !tutorialRuntimeState.hamburgerControlsOpen;
		renderTutorialPrompt();
	}

	export function tutorialToggleSectionList(){
		resetTutorialRuntimeForSongIfNeeded(getSong());
		tutorialRuntimeState.lessonSectionListOpen = !tutorialRuntimeState.lessonSectionListOpen;
		renderTutorialPrompt();
	}

	export function tutorialGotoSection(sectionIndex){
		linkToSection(sectionIndex);
	}

	export function tutorialToggleDone(sectionIndex){
		const sectionCount = getSong()?.getSections?.().length || 0;
		saveTutorialProgress(toggleDoneSection(getTutorialProgress(), sectionIndex, sectionCount));
		renderTutorialPrompt();
	}

	export function tutorialToggleBookmark(sectionIndex){
		const sectionCount = getSong()?.getSections?.().length || 0;
		saveTutorialProgress(toggleBookmarkSection(getTutorialProgress(), sectionIndex, sectionCount));
		renderTutorialPrompt();
	}

	export function tutorialToggleIncludeInLooping(sectionIndex){
		const sectionCount = getSong()?.getSections?.().length || 0;
		tutorialRuntimeState.includeInLoopingSectionIndexes = toggleIncludeInLooping(tutorialRuntimeState.includeInLoopingSectionIndexes, sectionIndex, sectionCount);
		saveIncludeInLoopingToWorkbook();
		renderTutorialPrompt();
		refreshTutorialLoopCaption();
	}

	export function tutorialToggleAllIncludeInLooping(){
		const sectionCount = getSong()?.getSections?.().length || 0;
		tutorialRuntimeState.includeInLoopingSectionIndexes = toggleAllIncludeInLooping(tutorialRuntimeState.includeInLoopingSectionIndexes, sectionCount);
		saveIncludeInLoopingToWorkbook();
		renderTutorialPrompt();
		refreshTutorialLoopCaption();
	}
	export function tutorialNextSection(){
		runActionByName('nextSection');
	}
	export function tutorialPrevSection(){
		runActionByName('prevSection');
	}
	export function tutorialFirstSection(){
		runActionByName('firstSection');
	}
	export function tutorialLastSection(){
		runActionByName('lastSection');
	}
	export function tutorialLoopBeats(){
		runActionByName('toggleLoopBeats');
	}
	export function tutorialLoopSections(){
		runActionByName('toggleLoopSections');
	}
	//==================== 2) Section/song state helpers ======================

	export function checkRB(id){
		$(id).prop("checked", true);
	}
	
	export function buildDropDownSectionOrderOptions(){
		var len = getSong().getSections().length;
		var curr = getSong().getSectionsCurrentIndex();
		var result = "<option value='BEGIN'>BEGIN</option>";
		for (var i=0; i<len; i++){
			var iStr = ""+(i+1);
			if (i==curr){
				result += "<option value='"+i+"' selected>"+iStr+"</option>";
			} else {
				result += "<option value='"+i+"'>"+iStr+"</option>";
			}
		}
		result += "<option value='END'>END</option>";
		return result;
	}

	export function showHideDisplayOptionsPresent(){
		var options = getCurrentSection().displayOptions;
		$('#btnDeleteDisplayOptions_View').prop("disabled", !options);
		SectionDrawerBuilder.setDisplayOptionsPresent(!!options);
	}

	let displayOptionsDirtyBaseline = null;

	function cloneDisplayOptions(options){
		if (!options || typeof options !== 'object') {
			return {};
		}
		return JSON.parse(JSON.stringify(options));
	}

	/** Sprint 148 it4: puts the Song-level defaults (DISPLAY_OPTIONS_DEFAULTS) into the controls.
	 *  There is no session-level DisplayOptions: on startup and on every Song open the controls start from here,
	 *  then sectionChanged() applies whatever the Song's Sections store. */
	export function applyDisplayOptionDefaults(){
		displayOptionsToControls(cloneDisplayOptions(DISPLAY_OPTIONS_DEFAULTS), true);
	}

	/** Sprint 148 it6 round 4: the size controls (cell width, cell height, Note font size) at Song open, once.
	 *  Song-DEFAULTS NoteDisplaySizes (even with Presentation Mode off), then Browser Scaling Prefs over it, as one blob.
	 *  Nothing from either source: LIVE stands.  Silent (no `change` events): the repaint that follows in
	 *  updateAfterOpenSong() draws the result.  The Presentation Mode cascade runs later, in sectionChanged(), and wins.
	 *  Navigation and Apply never call this, so a User's own resizing survives looping. */
	function applyOpenTimeSizes(){
		let prefs = null;
		try {
			prefs = JSON.parse(localStorage.getItem(SCALING_PREFS) || 'null');
		} catch (e){
			prefs = null;  //a corrupt stored value is the same as none
		}
		const optionValues = (selector) => $(`${selector} option`).map((i, el) => el.value).get();
		const pick = pickOpenTimeSizes({
			songDefaultSizes: normalizeSongDisplayOptionsDefault(getSong().displayOptionsDefault)?.NoteDisplaySizes ?? null,
			prefs,
			widthOptions: optionValues('#dropDownCellWidth'),
			heightOptions: optionValues('#dropDownCellHeight')
		});
		if (!pick){
			return;
		}
		if (pick.uiFontSize !== undefined){ setUIFontSize(pick.uiFontSize); }
		if (pick.noteFontSize !== undefined){ setNoteFontSize(pick.noteFontSize); }
		if (pick.width !== undefined){ $("#dropDownCellWidth").val(pick.width); }
		if (pick.height !== undefined){ $("#dropDownCellHeight").val(pick.height); }
		pick.skipped.forEach((message) => UserLog.addToUserLog('DisplayOptions', escapeHtml(message)));
	}

	/** Sprint 148 it8: Song-DEFAULTS are startup values.  At Song open every Song-DEFAULTS key goes into the controls, once
	 *  (silent); sectionChanged() right after lays the Section cells over them.  Afterwards navigation and Apply from Model
	 *  push a Song-DEFAULTS key only if the Song automates it, so a User's LIVE edits survive looping.
	 *  With Presentation Mode on, NoteDisplaySizes is part of this push and so beats the Browser Scaling Prefs that
	 *  applyOpenTimeSizes() just applied; with it off the resolver drops it (adapter gate), and the Prefs/open-time step stands. */
	function applySongDefaultsAtOpen(){
		const { values } = getSong().resolveDisplayOptionsAt(currentSectionIndex(), { purpose: 'open' });
		if (Object.keys(values).length > 0){
			displayOptionsToControls(values, true);
		}
	}

	let displayOptionsSaveActionRequired = false;

	function setDisplayOptionsSaveActionRequired(isRequired){
		displayOptionsSaveActionRequired = !!isRequired;
		$('#btnSaveDiff_View, #btnSaveDiff_Matrix, #btnSaveDiff_Section').toggleClass('riskyButtonActionRequired', displayOptionsSaveActionRequired);
	}

	/** Sprint 148 it7: the Section drawer is built lazily, so it asks for the current magenta state when it is first built. */
	export function isDisplayOptionsSaveActionRequired(){
		return displayOptionsSaveActionRequired;
	}

	export function updateDisplayOptionsReadonlyValues(options = null){
		const values = options || controlsToDisplayOptions();
		$('#viewDisplayOptionAutoColorHighlightValue').text(String(!!values.autoColorHighlight));
		$('#viewDisplayOptionAutoColorValue').text(String(!!values.autoColor));
		$('#viewDisplayOptionCurrentColorDictValue').text(values.currentColorDict || '');
		
		let displayOptionsTheme = values.sectionTheme||'';
		let storedDisplayOptions = getSong().getCurrentSection().displayOptions;
		let storedTheme = (storedDisplayOptions?.sectionTheme)||'';
		let showTheme;
		if (storedTheme === displayOptionsTheme){
			showTheme = `${storedTheme}`;
		} else {
			showTheme = `${storedTheme} <s>${displayOptionsTheme}</s>`;
		}
		$('#viewDisplayOptionCurrentSectionTheme').html(showTheme || '');
	}

	function captureDisplayOptionsDirtyBaseline(){
		displayOptionsDirtyBaseline = cloneDisplayOptions(controlsToDisplayOptions());
		updateDisplayOptionsReadonlyValues(displayOptionsDirtyBaseline);
		setDisplayOptionsSaveActionRequired(false);
		// Sprint 148 it5: the Matrix's LIVE row follows the controls (this runs on every Section sync and after Apply).
		EventBus.trigger('DisplayOptions:liveChanged', { dirty: false });
	}

	function areDisplayOptionsEqual(left, right){
		return JSON.stringify(left || {}) === JSON.stringify(right || {});
	}

	/** After the model changed (or SaveDiff found nothing to write): a control that now equals what the Section stores or
	 *  inherits is no longer an unsaved edit, so its keys leave the dirty comparison.  Keys still differing stay dirty. */
	function reconcileDisplayOptionsDirtyBaseline(){
		if (!displayOptionsDirtyBaseline) {
			return;
		}
		const live = controlsToDisplayOptions();
		for (const key of keysInSyncWithModel(getSong(), currentSectionIndex(), live, displayOptionsDirtyBaseline)) {
			displayOptionsDirtyBaseline[key] = JSON.parse(JSON.stringify(live[key]));
		}
	}

	function refreshDisplayOptionsSaveActionRequired(){
		if (!displayOptionsDirtyBaseline) {
			captureDisplayOptionsDirtyBaseline();
			return;
		}
		const currentOptions = controlsToDisplayOptions();
		updateDisplayOptionsReadonlyValues(currentOptions);
		const dirty = !areDisplayOptionsEqual(currentOptions, displayOptionsDirtyBaseline);
		setDisplayOptionsSaveActionRequired(dirty);
		EventBus.trigger('DisplayOptions:liveChanged', { dirty });
	}

	/** Sprint 148 it5: what the interactive Matrix needs to read at render and click time (it keeps no state of its own). */
	export function getDisplayOptionsMatrixContext(){
		const song = getSong();
		const live = controlsToDisplayOptions();
		return {
			song,
			currentIndex: currentSectionIndex(),
			live,
			syncLive: displayOptionsDirtyBaseline,
			dirty: !!displayOptionsDirtyBaseline && !areDisplayOptionsEqual(live, displayOptionsDirtyBaseline),
			canUndo: canUndoDisplayOptionsOp(song),
			// Sprint 148 it6: enable/disable the two Song-DEFAULTS buttons
			hasSongDefaults: !!normalizeSongDisplayOptionsDefault(song.displayOptionsDefault),
			currentStoresCells: !!normalizeSongDisplayOptionsDefault(getCurrentSection()?.displayOptions)
		};
	}

	export function getDisplayOptionsSaveState(){
		if (!getSong() || !getCurrentSection()) {
			return 'none';
		}
		if (displayOptionsDirtyBaseline && !areDisplayOptionsEqual(controlsToDisplayOptions(), displayOptionsDirtyBaseline)) {
			return 'unsaved';
		}
		return getCurrentSection().displayOptions ? 'saved' : 'none';
	}

	export function getDisplayOptionsClearState(){
		if (!getSong() || !getCurrentSection()) {
			return 'none';
		}
		return getCurrentSection().displayOptions ? 'present' : 'none';
	}

	function syncSectionUi(){
		// Sprint 148 it4: the 'apply' resolve -- sparse; absent keys leave their controls alone (so a user's
		// toggle of AutoColor etc. survives Section boundaries the Song does not automate).
		const applied = getSong().getStoredDisplayOptionsInEffect(getCurrentSection());
		if (applied){
			// skipRepaint: sectionChanged() calls clearAndReplaySection() right after syncSectionUi(),
			// which already does clearAll()+resetNoteNames()+showBeats(). Without this flag,
			// displayOptionsToControls() would trigger a second full fullRepaint() (clearAll+resetNoteNames+
			// showBeats+forced reflow) on every Section transition, doubling buildCells()/replay() cost.
			displayOptionsToControls(applied, true);
		}
		showHideDisplayOptionsPresent();
		SectionDrawerBuilder.sectionChanged();
		renderTutorialPrompt();
		captureDisplayOptionsDirtyBaseline();
		refreshAllTableThemeDisplays();
	}

	export function sectionChanged(){
		syncSectionUi();
		clearAndReplaySection();
		// Refresh plugin menus so that Tonal datalables/suggestions are current when user navigates to /fpoa, etc.
		pluginManager.refreshPluginsMenuNode();
		if (NOTE_TABLE_RENDER_CACHE_ENABLED) {
			EventBus.trigger('NoteTableCache:prewarmNextSection', {
				currentSectionIndex: getSectionsCurrentIndex(),
				reason: 'sectionChanged'
			});
		}
		if (isStrictTutorial()){
			turnOnKeep();
			$("td.note").css({"cursor": "no-drop"});
		}
	}

	export function refreshSectionCaption(){
		const section = getSong().isHeadless ? null : getSong().getCurrentSection();
		if (!section){
			return;
		}
		$(".lblSectionCaption").html(expandApprovedTemplate(section.caption));
	}

	// Sprint 160 it6: the Song Widgets row is filled BEFORE the .lblSectionChartChord/.lblSectionMode updates so that
	// those placeholder spans inside the Song Widgets are filled too.  Hidden entirely when empty.
	export function refreshSongWidgets(){
		if (getSong().isHeadless){
			return;
		}
		const songWidgetsTemplate = getSanitizedSongWidgets(getSong().songWidgets || '');
		$("#lblSongWidgets").html(songWidgetsTemplate.trim().length > 0 ? expandApprovedTemplate(songWidgetsTemplate) : '');
		getSong().getLayout().applySongWidgetsVisibility(); //also honors /vsws and /vhws
	}

	export function refreshSectionChordMode(){
		if (getSong().isHeadless){
			return;
		}
		const chartOptions = getSong().chartOptions || {};
		const currentSection = getSong().getCurrentSection();
		const displayChartChord = SectionPrinter.getChartDisplayValue(currentSection.chartChord, 'chord', chartOptions, { section: currentSection });
		const displayChartMode = SectionPrinter.getChartDisplayValue(currentSection.chartMode, 'mode', chartOptions, { section: currentSection });
	    $(".lblSectionChartChord").html(displayChartChord);
	    $(".lblSectionMode").html(displayChartMode);
	}

	/** The Section Caption and Song Widgets expand approved values such as ${notesPlayed}; call this when notes change. */
	export function refreshSectionTexts(){
		refreshSectionCaption();
		refreshSongWidgets();
		refreshSectionChordMode();
	}

	export function updateSectionsStatus(){
		if (getSong().isHeadless){
            return;
        }
		refreshSectionCaption();
		refreshSongWidgets();
		var pluginWidgets = expandApprovedTemplate("${fillPositionsStatus} &nbsp;&nbsp;&nbsp; ${arpeggioPositionsStatus} &nbsp;&nbsp;&nbsp; ${transposeIntervalsStatus} ${transposeProgressionFunctionDistances}");
	    $(".lblLeadSheetWidgets").html(pluginWidgets);

		const currentSection = getSong().getCurrentSection();
		refreshSectionChordMode();
		// Sprint 153: Instrument chart widgets show each Instrument's own Section; re-expand after a chart edit or Section change.
		InstrumentChartBuilder.refreshAll();

		var currentFilename = getSong().songName;
		if (currentFilename === undefined || currentFilename === null || currentFilename === '') {
			currentFilename = $("#txtFilename").val();
		}
	    $(".lblSongName").html(currentFilename);

		var rootIndex = toInt(getSong().getCurrentSection().rootID, 0);
	    var rootIndexLead = toInt(getSong().getCurrentSection().rootIDLead, 0);
		var keyname = getSong().noteIDToNoteName(rootIndex);
		var keynameLead = getSong().noteIDToNoteName(rootIndexLead);

		
		//This is in Instrument Caption row:
		var spans = $(".spanLeadDifferentFromRoot");
	    
		//These are in Transport:
	    $("#lblBeats").html(getSong().getBeats());
		$("#lblBeat").html(String(getSong().getBeat()));
		if (currentSection.sharps){
			$('#btnFlats').removeClass("currentSectionAccidentals");
			$('#btnSharps').addClass("currentSectionAccidentals");
		} else {
			$('#btnSharps').removeClass("currentSectionAccidentals");
			$('#btnFlats').addClass("currentSectionAccidentals");
		}
		
		var txt = ""+(getSong().getSectionsCurrentIndex()+1)+"/"+ getSong().sections.length;
	    $("#lblSectionsStatus").html(txt);
	    $("#lblSectionsStatusChartInput").html(txt);
		
		// .lblRootID and .lblRootIDLead have controls in 
		//     Fill, Transport, and Song Caption:
	    $(".lblRootID").html(keyname);
		let leadKeyValue = "";
		if (getSong().getCurrentSection().rootIDLead != "-1"){
	        spans.html(keynameLead);
	        spans.show();
	        $(".lblRootIDLead").html(keynameLead).addClass("lblRootIDLead_active");
			leadKeyValue = keynameLead;
	    } else {
          spans.hide();
          $(".lblRootIDLead").html("&nbsp;").removeClass("lblRootIDLead_active");
	    }

		const showBeatCounter = $("#cbShowLooperLightBeats").prop("checked");
		const sectionNumber = getSong().getSectionsCurrentIndex() + 1;
		const currentBeat = getSong().getBeat();
		const isLoopActive = sectionsLooping() || beatsLooping();

		emitSectionStatusBeatUpdate();

		EventBus.trigger('Widget:SectionStatus:statusChanged', {
			ownerID: 'leadsheet',
			placementID: 'leadSheet',
			rootKey: keyname,
			rootKeyLead: leadKeyValue,
		});

		showHideDisplayOptionsPresent();  //also calls SectionDrawerBuilder API.
		updatePrintSections();
	}

	function emitSectionStatusBeatUpdate(){
		if (getSong().isHeadless){
			return;
		}
		const song = getSong();
		const showBeatCounter = $("#cbShowLooperLightBeats").prop("checked");
		const isLoopActive = sectionsLooping() || beatsLooping();

		const visibleTables = (typeof song.getVisibleTunings === 'function')
			? song.getVisibleTunings()
			: [];

		visibleTables.forEach((tableID) => {
			const wiring = Array.isArray(song.wirings)
				? song.wirings.find((w) => w && w.tablename === tableID)
				: null;
			const relativeSpec = `${wiring?.relativeSection || ''}`.trim();
			if (relativeSpec) {
				const relativeSection = song.getRelativeSectionWithWrap(relativeSpec);
				const relativeSectionIndex = song.getSections().indexOf(relativeSection);
				EventBus.trigger('Widget:SectionStatus:statusChanged', {
					ownerID: tableID,
					sectionNumber: (relativeSectionIndex >= 0) ? relativeSectionIndex + 1 : '',
					beatNumber: relativeSection?.currentBeat ?? '',
					showBeatCounter,
					isLoopActive
				});
				return;
			}

			EventBus.trigger('Widget:SectionStatus:statusChanged', {
				ownerID: tableID,
				sectionNumber: song.getSectionsCurrentIndex() + 1,
				beatNumber: song.getBeat(),
				showBeatCounter,
				isLoopActive
			});
		});

		EventBus.trigger('Widget:SectionStatus:statusChanged', {
			ownerID: 'leadsheet',
			placementID: 'leadSheet',
			sectionNumber: song.getSectionsCurrentIndex() + 1,
			beatNumber: song.getBeat(),
			showBeatCounter,
			isLoopActive
		});
	}

	export function clearAndReplaySection(){
		getSong().gotoFirstBeat();
		replayCurrentSectionView();
	}

	export function replayCurrentSectionView(){
		clearAll();
		resetNoteNames(); //calls replay()
		updateSectionsStatus();
		showBeats();
		//prevSection calls this: updateSectionsStatus();
	}

	export function showBeats(){
		var beat = getSong().getBeat();
		$("#lblBeat").html(""+beat);
		emitSectionStatusBeatUpdate();
		showHighlightsForBeat(beat);
	}

	export function getMillisForCurrentSection(){
	    var beats = DEFAULT_BEATS_PER;
	    var sBeats = getCurrentSection().beats;
	    if (sBeats){
	        beats = parseInt(sBeats);
	    }

	    var bpm = getBPM();
	    var millisNextTimeout = (beats/bpm)*60*1000;
	    return millisNextTimeout;
	}

	export function showBPM(){
		$(".bpm").html(getSong().defaultBPM+"<small>bpm</small>");
	}

	/** Updates the #realtimeTickStart span (divQuick, index.html) with the given text, called once
	 *  per looper beat tick (see looper.js's logRealtimeTick()) so the wall-clock time of each tick
	 *  is visible on-screen, independent of/comparable against the LooperLight's paint flash --
	 *  used to diagnose perceived delays at section-boundary ticks. */
	export function updateRealtimeTickStart(text){
		$("#realtimeTickStart").html(text);
	}

	export function setBPM(newValue){
		$("#txtBPM").val(newValue);
		getSong().defaultBPM = ""+newValue;
		showBPM();
	}

	export function getBPM(){
	    var sBpm = $("#txtBPM").val();
	    var bpm = parseInt(sBpm);
	    if (Number.isNaN(bpm) || bpm == 0){
	        bpm = DEFAULT_BPM;
	    }
	    getSong().defaultBPM = ""+bpm;
	    return bpm;
	}

	export function getMillisForBeatClock(){
	    var bpm = getBPM();
	    var fBpm =  (1/bpm)*60*1000;
	    return fBpm;
	}

	function updateAllWiringSelects() {
		WiringBuilder.updateAllWiringSelects();
	}

	export function resetSharpsControls() {
	    //turn all to sharps
	    $(".ddnAb").html("G<small>&#9839;&nbsp;</small>");
	    $(".ddnBb").html("A<small>&#9839;&nbsp;</small>");
	    $(".ddnDb").html("C<small>&#9839;&nbsp;</small>");
	    $(".ddnEb").html("D<small>&#9839;&nbsp;</small>");
	    $(".ddnGb").html("F<small>&#9839;&nbsp;</small>");
	}

	export function resetFlatsControls() {
	    //turn all to flats
	    $(".ddnAb").html("A<small>&#9837;</small>");
	    $(".ddnBb").html("B<small>&#9837;</small>");
	    $(".ddnDb").html("D<small>&#9837;</small>");
	    $(".ddnEb").html("E<small>&#9837;</small>");
	    $(".ddnGb").html("G<small>&#9837;</small>");
	}

	export function resetSharps(options) {
		buildCells(true, options);
		resetSharpsControls();
	}

	export function resetFlats(options) {
		buildCells(false, options);
		resetFlatsControls();
	}

	/*******  Call Graph *******************
	 
	 NoteTableController.fullRepaint
		resetNoteNames

	 infinite-neck.setSectionKeysFlats
	 	resetNoteNames
	 
	 clearAndReplaySection
		resetNoteNames //also called by every GUI control...
			options {rootID, rootIDLead, cellIsFunction
			resetSharps(options)
				buildCells
					visibleTableIds.forEach(tableID => {
						NoteTableController.buildCellsForTable(sharps, options, `#${tableID}`)
				resetSharpsControls
			resetFlats(options)
				buildCells
					visibleTableIds.forEach(tableID => {
						NoteTableController.buildCellsForTable(sharps, options, `#${tableID}`)
				resetFlatsControls
			replay()	
	**************************************/

	export function resetNoteNames() {
	    let options = {};
	    let rootID = getCurrentSection().rootID;
		let rootIDLead = getCurrentSection().rootIDLead;
	    if (rootID!=null && ((""+rootID).length>0)) {
	        options.rootID = rootID;
			options.rootIDLead = rootIDLead;
	    } else {
			alert('rootID not in current section');
			debugger
	        var optVal = $('#dropDownRoot').val();
			rootIDLead = $("#dropDownRootLead").val();
	        options.rootID = parseInt(optVal);
			options.rootIDLead = toInt(rootIDLead, -2);
	        getCurrentSection().rootID = options.rootID;
	        getCurrentSection().rootIDLead = options.rootIDLead;
	    }
	    options.showCellNotes = $("#cbShowCellNotes").prop("checked");
	    options.showSubscriptFunctions = $("#cbShowSubscriptFunctions").prop("checked");
	    options.cellIsFunction = ($('input[name="rbnFunctionNotename"]:checked').val() == "showFunction");
	    options.showMidiNum = $("#cbMidiNum").prop("checked");
		options.useCenterForRightFunction = $("#cbCenterForRightFunction").prop("checked");
		options.NoteDisplaySizes = {"width":$("#dropDownCellWidth").val(),"height":$("#dropDownCellHeight").val()};
		options.naturalFretWidths = $("#cbNaturalFretWidths").prop("checked");
		options.naturalFontScaling = toInt($('#selNaturalFontScaling').val(), 60);
		options.pianoHeightScaleFactor = toInt($('#selPianoHeightScaleFactor').val(), 3);
		options.pianoWidthScaleFactor = toInt($('#selPianoWidthScaleFactor').val(), 3);
		options.pianoWhiteToBlackWidthRatio = $('#selPianoWhiteToBlackWidthRatio').val() || '2.3';
		options.pianoFingeringHPosition = $('#selPianoFingeringHPosition').val() || '50%';

	    if (getCurrentSection().sharps) {
	        resetSharps(options);
	        resetSharpsControls();
	    } else {
	        resetFlats(options);
	        resetFlatsControls();
	    }
		if ($("#rbNotename").prop("checked")) {
			$('#btnNoteV').addClass("BtnPunchedIn").removeClass("BtnPunchedOut");
			$('#btnFuncV').addClass("BtnPunchedOut").removeClass("BtnPunchedIn");
		} else if ($("#rbFunction").prop("checked")) {
			$('#btnFuncV').addClass("BtnPunchedIn").removeClass("BtnPunchedOut");
			$('#btnNoteV').addClass("BtnPunchedOut").removeClass("BtnPunchedIn");
		}
		replay();
	}

	export function buildCells(sharps, options) {
		markNoteTableTiming('buildCells:start');
		let visibleTableIds = updateVisibleTablesInMemoryModel();
		const song = getSong();
		visibleTableIds.forEach(tableID => {
		    // Skip tables wired with a relativeSection: replay()'s RELATIVE branch
		    // (NoteTableController.replayTable) unconditionally rebuilds this same table
		    // right after buildCells() returns (resetNoteNames() -> replay()), using the
		    // correct relative-section options. Building it here first, with the current
		    // Section's options, is a wasted rebuild that gets immediately clobbered.
		    // Confirmed via trace analysis: 903-timing-confirmed-2.md.
		    const wiring = Array.isArray(song?.wirings)
		        ? song.wirings.find((w) => w && w.tablename === tableID)
		        : null;
		    if (wiring && `${wiring.relativeSection || ''}`.trim()) {
		        return;
		    }
		    buildCellsForTable(sharps, options, tableID, 'buildCells');
		});
		markNoteTableTiming('buildCells:end');
		measureNoteTableTiming('NoteTableTiming:buildCells', 'buildCells:start', 'buildCells:end');
	}
	export function buildCellsForTable(sharps, options, tableID="", callSite=''){
		let tableID_prefix = "";
		if (tableID){
			tableID_prefix = '#'+tableID + ' ';
		}
		options = checkOptionsForToolTables(tableID, options);
		// BUGFIX: this function's own `sharps` parameter (the actual current value) was never
		// copied onto `options`, so NoteTableRenderCache.buildRenderKey()/createEntry() (which both
		// read options.sharps, not this parameter) always saw it as falsy/unset regardless of the
		// real Section.sharps setting. That made every sharps<->flats toggle produce the SAME
		// render-cache key as before, so wasLastPainted() below short-circuited the whole rebuild
		// (and even a genuine cache miss would have built+cached flats-spelled content forever).
		// Setting it here, on the actual object used for the rest of this call, fixes both.
		options.sharps = !!sharps;

		const timingStart = getNoteTableTimingNow();
		const noteNamesFuncArr = Array.isArray(options.noteNamesFuncArr)
			? options.noteNamesFuncArr
			: getSong()?.noteNamesFuncArr;
		const tuning = tableID ? TuningsLibrary.findTuningForName(tableID) : null;
		const renderCacheKey = (NOTE_TABLE_RENDER_CACHE_ENABLED && tableID)
			? NoteTableRenderCache.buildRenderKey({ tableID, options, tuning, noteNamesFuncArr })
			: '';

		// Step A (903-implementation-plan-ph3-1.md): buildRenderKey() already covers every
		// input that affects this table's rendered content/size, so if the key we're about
		// to build with is identical to the key last actually painted into this table's DOM,
		// the entire per-cell rebuild below is guaranteed to be a no-op. Skip it outright.
		if (renderCacheKey && NoteTableRenderCache.wasLastPainted(tableID, renderCacheKey)) {
			dumpNoteTableTiming('buildCellsForTable', {
				tableID: tableID || '(all tables)',
				callSite: callSite || '(unspecified)',
				durationMs: getNoteTableTimingNow() - timingStart,
				cacheState: 'skipped-unchanged',
				renderCacheKeyHash: shortHashForLog(renderCacheKey),
				hitCount: 0,
				cacheSize: NoteTableRenderCache.size(),
				selectorCount: 0,
				sharps: !!sharps,
				rootID: options.rootID,
				rootIDLead: options.rootIDLead
			});
			return;
		}

		const renderCacheEntry = renderCacheKey ? NoteTableRenderCache.get(renderCacheKey) : null;
		let selectorCount = 0;

		// Populate the cache from this live build too, not just the async next-section
		// prewarm. Previously only runNoteTablePrewarmTasks() ever called .set(), so any
		// key reached via a path that never triggers that prewarm (e.g. transpose()/
		// cycleThruKeys(), which bypass sectionChanged() entirely) was a guaranteed
		// permanent cache miss no matter how many times the user returned to that key.
		// See 903-implementation-notes-ph4-3.md / 903-timing-revisited-plan-1.md item 3.
		let liveBuiltEntry = renderCacheEntry;
		if (!liveBuiltEntry && renderCacheKey && tuning) {
			liveBuiltEntry = NoteTableRenderCache.createEntry({
				key: renderCacheKey,
				tableID,
				sectionIndex: getSectionsCurrentIndex(),
				options,
				tuning,
				buildCellHtml: ({ noteLetter, sharpflat, noteNum, midinum, options }) => {
					return cellBuilder(noteLetter, sharpflat, noteNum, options, midinum);
				},
				buildSizing: ({ cellcol, isNut, options, tuning }) => computeCellSizing(cellcol, isNut, options, tuning)
			});
			if (liveBuiltEntry) {
				NoteTableRenderCache.set(renderCacheKey, liveBuiltEntry);
			}
		}

		// Step B (903-implementation-plan-ph3-1.md): piano-skeuomorphic CSS custom properties
		// are table-scoped, not cell-scoped, so compute/write them once per table per rebuild
		// here, instead of once per matched <td> inside buildCellsFromSelector().
		if (tableID && tuning && isPianoSkeuomorphicEnabled(tuning)) {
			applyPianoSkeuomorphicTableCssVars(tableID, options);
		}

		// Step C (903-implementation-plan-ph3-1.md): fetch the table's note cells with a single
		// DOM query, then filter that already-matched set per note-class in memory below,
		// instead of re-querying the live DOM once per note-class spec (12 queries/table).
		const allNoteCells = tableID ? $(`${tableID_prefix}td.note`) : null;

		NoteTableRenderCache.getNoteClassSpecs(sharps).forEach((spec) => {
			selectorCount++;
			buildCellsFromSelector(
				allNoteCells ? allNoteCells.filter('.' + spec.noteClass) : tableID_prefix+`td.${spec.noteClass}`,
				spec.noteLetter,
				spec.sharpflat,
				spec.noteNum,
				options,
				liveBuiltEntry,
				spec.noteClass
			);
		});

		if (renderCacheKey) {
			NoteTableRenderCache.recordPainted(tableID, renderCacheKey);
		}

		dumpNoteTableTiming('buildCellsForTable', {
			tableID: tableID || '(all tables)',
			callSite: callSite || '(unspecified)',
			durationMs: getNoteTableTimingNow() - timingStart,
			cacheState: NOTE_TABLE_RENDER_CACHE_ENABLED
				? (renderCacheEntry ? 'hit' : 'miss')
				: 'disabled',
			renderCacheKeyHash: renderCacheKey ? shortHashForLog(renderCacheKey) : '',
			hitCount: renderCacheEntry ? (renderCacheEntry.hitCount || 0) : 0,
			cacheSize: NoteTableRenderCache.size(),
			selectorCount,
			sharps: !!sharps,
			rootID: options.rootID,
			rootIDLead: options.rootIDLead
		});
	}

	function checkOptionsForToolTables(tableID, options){
		let noteTablesLayout = getSong().getNoteTablesLayout();
		let entry = noteTablesLayout.find((one) => one.tableID === tableID);
		if (entry.ToolDisplayOptions){
			return { ...structuredClone(options), ...entry.ToolDisplayOptions };
		}
		return options;
	}

	let noteTablePrewarmGeneration = 0;

	function getNoteTableTimingNow(){
		const perf = globalThis?.performance || globalThis?.window?.performance;
		if (perf && typeof perf.now === 'function') {
			return perf.now();
		}
		return Date.now();
	}

	// Cheap non-cryptographic hash so long JSON-stable render-cache keys stay readable
	// in console dumps while still letting two log lines be compared for equality.
	// See 903-timing-revisited-plan-1.md section 1.
	function shortHashForLog(value){
		const str = `${value || ''}`;
		let hash = 0;
		for (let i = 0; i < str.length; i += 1) {
			hash = ((hash << 5) - hash) + str.charCodeAt(i);
			hash |= 0;
		}
		return hash.toString(36);
	}

	// performance.mark()/measure() pairs used to bracket higher-level Section-transition
	// callers (buildCells(), replay()) in DevTools' Timings track, so duplicate rebuilds
	// on one Section transition are visible as separate named entries. Gated by the same
	// timing flag as dumpNoteTableTiming(). See 903-timing-revisited-plan-1.md section 4.
	export function markNoteTableTiming(name){
		if (!NOTE_TABLE_RENDER_CACHE_TIMING_ENABLED) {
			return;
		}
		const perf = globalThis?.performance || globalThis?.window?.performance;
		if (perf && typeof perf.mark === 'function') {
			try {
				perf.mark(name);
			} catch (error) {
				// Ignore environments where marks are unsupported/restricted.
			}
		}
	}

	export function measureNoteTableTiming(name, startMark, endMark){
		if (!NOTE_TABLE_RENDER_CACHE_TIMING_ENABLED) {
			return;
		}
		const perf = globalThis?.performance || globalThis?.window?.performance;
		if (perf && typeof perf.measure === 'function') {
			try {
				perf.measure(name, startMark, endMark);
			} catch (error) {
				// Ignore missing/mismatched marks (e.g. cleared performance buffer).
			}
		}
	}

	function dumpNoteTableTiming(label, data = {}){
		if (!NOTE_TABLE_RENDER_CACHE_TIMING_ENABLED) {
			return;
		}
		const payload = {
			...data,
			durationMs: Math.round((Number(data.durationMs) || 0) * 100) / 100
		};
		console.info(`[NoteTableTiming] ${label}`, payload);
	}

	function scheduleNoteTableCacheWork(work){
		const requestIdle = globalThis?.requestIdleCallback || globalThis?.window?.requestIdleCallback;
		if (typeof requestIdle === 'function') {
			return requestIdle(work, { timeout: 500 });
		}
		return setTimeout(() => work({ didTimeout: true, timeRemaining: () => 0 }), 0);
	}

	function parseNoteNamesFuncArrForOptions(options = {}){
		if (options.functionSymbols) {
			// Same fallback as FunctionSymbolsBuilder.applyFunctionSymbols(): an unknown id shows the default set.
			const set = resolveFunctionSymbolSet(options.functionSymbols, getSong()?.functionSymbolSets)
				|| FUNCTION_SYMBOL_BUILTIN_SETS[0];
			return [...set.symbols];
		}
		return Array.isArray(getSong()?.noteNamesFuncArr)
			? [...getSong().noteNamesFuncArr]
			: [];
	}

	function buildRenderOptionsForSection(section){
		// Sprint 148 it4: the 'render' resolve = the sparse cascade completed from the live controls (a fresh object).
		const displayOptions = getSong().getDisplayOptionsInEffect(section, controlsToDisplayOptions());
		const options = {
			...displayOptions,
			rootID: section?.rootID ?? 0,
			rootIDLead: section?.rootIDLead ?? -1,
			sharps: !!section?.sharps
		};
		options.noteNamesFuncArr = parseNoteNamesFuncArrForOptions(options);
		return options;
	}

	function getPrewarmSectionForTable(song, tableID, baseSectionIndex){
		const wiring = Array.isArray(song?.wirings)
			? song.wirings.find((entry) => entry?.tablename === tableID)
			: null;
		const relativeSection = `${wiring?.relativeSection || ''}`.trim();
		if (!relativeSection) {
			return song.getSections()[baseSectionIndex];
		}

		const previousIndex = song.gSectionsCurrentIndex;
		try {
			song.gSectionsCurrentIndex = baseSectionIndex;
			return song.getRelativeSectionWithWrap(relativeSection);
		} finally {
			song.gSectionsCurrentIndex = previousIndex;
		}
	}

	function buildPrewarmTaskForTable(tableID, sectionIndex){
		const song = getSong();
		const section = getPrewarmSectionForTable(song, tableID, sectionIndex);
		const tuning = TuningsLibrary.findTuningForName(tableID);
		if (!section || !tuning) {
			return null;
		}

		const options = buildRenderOptionsForSection(section);
		const key = NoteTableRenderCache.buildRenderKey({
			tableID,
			options,
			tuning,
			noteNamesFuncArr: options.noteNamesFuncArr
		});

		if (NoteTableRenderCache.has(key)) {
			return null;
		}

		return {
			key,
			options,
			sectionIndex,
			tableID,
			tuning
		};
	}

	function runNoteTablePrewarmTasks(tasks, generation, reason = ''){
		const timingStart = getNoteTableTimingNow();
		if (!Array.isArray(tasks) || tasks.length === 0) {
			dumpNoteTableTiming('prewarmSection', {
				cacheState: NOTE_TABLE_RENDER_CACHE_ENABLED ? 'no-work' : 'disabled',
				durationMs: getNoteTableTimingNow() - timingStart,
				reason,
				taskCount: 0,
				...NoteTableRenderCache.stats()
			});
			EventBus.trigger('NoteTableCache:ready', { count: 0, reason });
			return;
		}

		let completed = 0;
		const taskCount = tasks.length;
		function runNext(){
			if (generation !== noteTablePrewarmGeneration) {
				return;
			}
			const task = tasks.shift();
			if (!task) {
				dumpNoteTableTiming('prewarmSection', {
					cacheState: 'stored',
					completed,
					durationMs: getNoteTableTimingNow() - timingStart,
					reason,
					taskCount,
					...NoteTableRenderCache.stats()
				});
				EventBus.trigger('NoteTableCache:ready', { count: completed, reason });
				return;
			}

			const entry = NoteTableRenderCache.createEntry({
				key: task.key,
				tableID: task.tableID,
				sectionIndex: task.sectionIndex,
				options: task.options,
				tuning: task.tuning,
				buildCellHtml: ({ noteLetter, sharpflat, noteNum, midinum, options }) => {
					return cellBuilder(noteLetter, sharpflat, noteNum, options, midinum);
				},
				buildSizing: ({ cellcol, isNut, options, tuning }) => computeCellSizing(cellcol, isNut, options, tuning)
			});
			NoteTableRenderCache.set(task.key, entry);
			completed++;
			scheduleNoteTableCacheWork(runNext);
		}

		scheduleNoteTableCacheWork(runNext);
	}

	function prewarmNoteTablesForSection(sectionIndex, data = {}){
		if (!NOTE_TABLE_RENDER_CACHE_ENABLED) {
			dumpNoteTableTiming('prewarmSection', {
				cacheState: 'disabled',
				durationMs: 0,
				reason: data.reason || 'prewarmSection',
				sectionIndex
			});
			return;
		}
		const song = getSong();
		const sections = song?.getSections?.() || [];
		if (!song || song.isHeadless || sectionIndex < 0 || sectionIndex >= sections.length) {
			return;
		}

		// Bump the generation synchronously so any previously-scheduled (but not yet run) prewarm
		// work for an older section immediately becomes stale and self-aborts below, the same
		// generation guard runNoteTablePrewarmTasks()'s runNext() already relies on. Everything
		// else is deferred via scheduleNoteTableCacheWork() (903-implementation-notes-ph5-3.md):
		// building the task list below (buildRenderOptionsForSection() per visible table --
		// cloneDisplayOptions/JSON.parse/stableStringify, not free) previously ran synchronously
		// inside sectionChanged() -> tickBeat() -> the looper's own setTimeout handler, directly
		// contributing to the "'setTimeout' handler took Nms" Violations measured right at Section
		// boundaries. Deferring this whole body lets that handler return immediately after the
		// already-required buildCellsForTable() rebuild instead of also paying prewarm-setup cost.
		const generation = ++noteTablePrewarmGeneration;
		const reason = data.reason || 'prewarmSection';

		scheduleNoteTableCacheWork(() => {
			if (generation !== noteTablePrewarmGeneration) {
				return;
			}
			// Marks the boundary of one Section transition's prewarm cycle with a cache-health
			// snapshot taken before this cycle's own sets/evictions, so console dumps can be
			// grouped per transition instead of eyeballed by repetition. See 903-timing-revisited-plan-1.md section 1.
			dumpNoteTableTiming('sectionBoundary', {
				sectionIndex,
				reason,
				...NoteTableRenderCache.stats()
			});

			// Sized to comfortably hold a full chromatic-key cycle (12 keys) per visible table,
			// plus headroom for sharps/flats key-spelling variants of the same root. A smaller
			// budget (previously *3) causes real cache misses (full ~45-90ms rebuilds) when
			// cycling through more than a handful of previously-seen keys, since the shared pool
			// evicts entries long before the user returns to them. See 903-implementation-notes-ph4-2.md.
			NoteTableRenderCache.setMaxEntries(Math.max(1, song.getVisibleTunings().length * 12));
			const tasks = song.getVisibleTunings()
				.map((tableID) => buildPrewarmTaskForTable(tableID, sectionIndex))
				.filter(Boolean);
			runNoteTablePrewarmTasks(tasks, generation, reason);
		});
	}

	function prewarmNextSectionNoteTables(data = {}){
		if (!NOTE_TABLE_RENDER_CACHE_ENABLED) {
			return;
		}
		const song = getSong();
		const nextSectionIndex = NoteTableRenderCache.getNextSectionIndexForPrewarm(song);
		if (nextSectionIndex < 0) {
			return;
		}
		prewarmNoteTablesForSection(nextSectionIndex, {
			...data,
			reason: data.reason || 'prewarmNextSection'
		});
	}

	function invalidateNoteTableRenderCache(){
		noteTablePrewarmGeneration++;
		NoteTableRenderCache.clear();
		NoteTableRenderCache.clearPaintedTracking();
	}

	// List of menu divs, accessed through .entries(), and associated button names,
	//  accessed through selectors stored in values with menu as key: AllMenuDivs[strMenuDiv]
	const AllMenuDivs = {
		"#palette": "#btnPalette",
		"#info": "#btnInfo",
		"#macros": undefined,
		"#divFileControls": "#btnFileControls",
		"#divViewControls": "#btnViewControls",
		"#divThemeControls": "#btnThemeControls",
		"#divFillNotes": "#btnFillNotes",
		"#divTunings": "#btnTunings",
		"#divDesktop": "#btnDesktop",
		"#divChart": "#btnChart",
		"#spanSectionDrawer": "#btnEditSection"
	}

	export function hideAllMenuDivs(openingSong=false){
		for (const key of Object.keys(AllMenuDivs)){
			if (key === "#spanSectionDrawer"){
				TransportBuilder.hideSectionDrawer();
			} else if (key === "#info") {
				if (!openingSong){
					InfoBuilder.hide();
				}
			} else if (key === "#macros") {
				if(!openingSong){
					MacroBuilder.persistMacro();
					MacroBuilder.hide();
				}
			} else {
				dockDivInPage(stripDivHash(key));
				$(key).hide();
			}
		}
		$('.MainMenuTabBtn').removeClass("BtnPunchedIn").addClass("BtnPunchedOut");
		//$("#topControlsCaptions").show();
	}

	function isStrictTutorial(){
		return getSong()?.tutorial?.level === TUTORIAL_MODES.STRICT;
	}

	function isFullscreenActive(){
		return !$('.container').is(':visible');
	}

	/** Sprint 154: the Print Layout (templates/printlayout) is on. */
	function isPrintLayoutActive(){
		return PrintLayoutController.isActive();
	}

	/** The Chart / LeadSheetLine hosts (outside .container) are used in fullscreen, in a strict tutorial, and in print. */
	function isChartHostAllowed(){
		return isFullscreenActive() || isStrictTutorial() || isPrintLayoutActive();
	}

	function updateFullscreenLeadSheetLineHost(){
		const jHost = $("#divFullscreenLeadSheetLineHost");
		if (jHost.length === 0) {
			return;
		}
		if (gFullscreenLeadSheetLineVisible && isChartHostAllowed() && getSong()) {
			jHost
				.html(SectionPrinter.printLeadSheetLine(getSong(), getSections(), { rootId: 'sectionPrinterChartLineFullscreen' }))
				.show();
			return;
		}
		jHost.hide().empty();
	}

	function updateFullscreenChartHost(){
		const jHost = $("#divFullscreenChartHost");
		if (jHost.length === 0) {
			return;
		}
		if (gFullscreenChartVisible && isChartHostAllowed() && getSong()) {
			jHost
				.html(SectionPrinter.printChart(getSong(), getSections()))
				.show();
			return;
		}
		jHost.hide().empty();
	}

	function setFullscreenLeadSheetLineVisible(isVisible) {
		gFullscreenLeadSheetLineVisible = !!isVisible;
		if (gFullscreenLeadSheetLineVisible && gFullscreenChartVisible){
			hideFullscreenChart();
		}
		updateFullscreenLeadSheetLineHost();
	}

	function setFullscreenChartVisible(isVisible) {
		gFullscreenChartVisible = !!isVisible;
		if (gFullscreenLeadSheetLineVisible && gFullscreenChartVisible){
			hideFullscreenLeadSheetLine();
		}
		updateFullscreenChartHost();
	}

	export function hideFullscreenLeadSheetLine(){
		if (!isChartHostAllowed()) {
			const wasChartVisible = $("#divChart").is(":visible");
			if (wasChartVisible) {
				hideAllMenuDivs();
			}
			return wasChartVisible ? "Chart hidden" : "Chart not shown";
		}
		const wasVisible = gFullscreenLeadSheetLineVisible;
		setFullscreenLeadSheetLineVisible(false);
		return wasVisible ? "LeadSheetLine hidden" : "LeadSheetLine not shown";
	}
	
	export function hideFullscreenChart(){
		if (!isChartHostAllowed()) {
			const wasChartVisible = $("#divChart").is(":visible");
			if (wasChartVisible) {
				hideAllMenuDivs();
			}
			return wasChartVisible ? "Chart hidden" : "Chart not shown";
		}
		const wasVisible = gFullscreenChartVisible;
		setFullscreenChartVisible(false);
		return wasVisible ? "Chart hidden" : "Chart not shown";
	}

	export function hideFullscreenAllCharts(){
		if (!isChartHostAllowed()) {
			const wasChartVisible = $("#divChart").is(":visible");
			if (wasChartVisible) {
				hideAllMenuDivs();
			}
			return wasChartVisible ? "Chart hidden" : "Chart not shown";
		}
		const wasVisible = gFullscreenChartVisible || gFullscreenLeadSheetLineVisible;
		setFullscreenChartVisible(false);
		setFullscreenLeadSheetLineVisible(false);
		return wasVisible ? "Fullscreen/Tutorial Charts hidden" : "Chart not shown";
	}


	export function isFloaty(){
		return $("#cbFloatyControls").prop("checked");  
	}
	export function isMenuShowing(strMenuDiv){
		var jStrMenuDiv = $(strMenuDiv);
		return jStrMenuDiv.is(":visible");
	}
	export function getVisibleMenu(){
		var anchor = "";
		 for (const [key, value] of Object.entries(AllMenuDivs)){
			 var jStrMenuDiv = $(key);
			 if (jStrMenuDiv.is(":visible")){
			 	anchor = key;
				break;
 			 }
 		 }
		 return anchor;
	}

	function stripDivHash(strMenuDiv){
		let divNoHash = strMenuDiv;
		if (strMenuDiv.startsWith('#')){
			divNoHash = strMenuDiv.slice(1);
		}
		return divNoHash;
	}

	function showOneMenuDiv(strMenuDiv, jMenuDiv) {
		jMenuDiv.show();
		if (isFloaty()){
			makeDivDockable(stripDivHash(strMenuDiv),900);
		}
		if (strMenuDiv === '#divViewControls'){
			DisplayOptionsMatrixBuilder.refreshIfStale();  //the Matrix idles while hidden.
		}
	}

	export function showOneMenu(strMenuDiv, forceOpen = false) {
		var wasFull = leaveFullscreen();
		var jMenuDiv = $(strMenuDiv);
		if (wasFull) {
			hideAllMenuDivs();
			showOneMenuDiv(strMenuDiv, jMenuDiv);
		} else if (forceOpen) {
			hideAllMenuDivs();
			showOneMenuDiv(strMenuDiv, jMenuDiv);
			$(AllMenuDivs[strMenuDiv]).addClass("BtnPunchedIn").removeClass("BtnPunchedOut");
		} else {
			if (jMenuDiv.is(":visible")) {
				hideAllMenuDivs();
			} else {
				hideAllMenuDivs();
				showOneMenuDiv(strMenuDiv, jMenuDiv);
				$(AllMenuDivs[strMenuDiv]).addClass("BtnPunchedIn").removeClass("BtnPunchedOut");
			}
		}
		//$("#topControlsCaptions").hide();
		scrollToTop();
	}

	export function showInfoDialog(forceMode = null, forceOpen = false) {
		if (!forceOpen && InfoBuilder.isVisible()) {
			hideAllMenuDivs();
			return;
		}
		if (forceMode === null){
			forceMode = isFloaty() ? 'float' : 'parked';
		}
		InfoBuilder.show(forceMode);
	}

	export function showMacroDialog(macroId = '') {
		MacroBuilder.show(macroId);
	}

	//Also, see ACTION_LINK_CONTAINERS which has allowed link containers like ['#divInfoRendered', '#divTutorialPrompt', '#lblSongWidgets', '.lblSectionCaption'];
	function handleInfoActionFragment(href = '') {
		const parsed = parseAppActionFragment(href);
		if (parsed.errors.length > 0) {
			UserLog.addToUserLog('InfoLink', parsed.errors.map((error) => escapeHtml(error)).join('<br>'));
		}
		parsed.items.forEach((item) => {
			if (item.action === 'raise') {
				pluginManager.raisePluginSnapshotsFromHash(`#raise=${item.value}`);
				return;
			}
			if (item.action === 'macro') {
				runSongMacroById(item.macroId);
			}
		});
		return parsed;
	}

	export function getHelpTopic(){
		const tabAnchors = [
			'#divChartSummaryTab',
			'#divChartInputTab',
			'#divChartNotesTab',
			'#divChartDetailsTab',
			'#divChartOptionsTab',
			'#divChartTab',
			'#divChartLineTab',
			'#divSongTuningControls',
			'#divAllTuningsTab'
		];
		for (const selector of tabAnchors) {
			const jTab = $(selector);
			if (jTab.length > 0 && jTab.is(':visible')) {
				return 'help.html' + selector;
			}
		}
		 var anchor = getVisibleMenu();
		 return  'help.html'+anchor;
	}

	export function createChartInputSectionAfterCurrent({ rootID = 3, rootIDLead = -1 } = {}) {
		const section = getSong().constructSection();
		section.rootID = rootID;
		section.rootIDLead = Number.parseInt(rootIDLead, 10) >= 0 ? Number.parseInt(rootIDLead, 10) : '-1';
		section.sharps = Constants.noteIdPrefersSharps(rootID);
		getSong().addSectionAfterCurrent(section);
		sectionChanged();
		return section;
	}

	export function turnOnKeep(){
		PalettePresentation.enterKeepMode({
			forcedKeep: true
		});
		$("td.note").css({"cursor": "no-drop"});
	}
	
	export function turnOffKeep(){
		if (!gPresentation.palette.keepWasForced) {
			return;
		}
		gPresentation.palette.keepWasForced = false;
		PalettePresentation.enterPaintMode({
			restoreHighlightIfNeeded: true,
			forcedKeep: false
		});
		if (!gPresentation.palette.keepLocked){
			$("td.note").css({"cursor": "pointer"});
		}
	}

	export function hideNoteClickedCaption(){
		$(".lblNoteClickedCaption").hide();
	}

    export function setNoteClickedCaption(cell, theColorClass, styleNum){
      var caption = "";
      if (cell.attr('midinum')){
          $(".lblNoteClickedCaption").show();
		  var celltable = cell.attr('celltable');
		  if (celltable){
			  celltable = celltable.substring("lbl".length);
		  }
          caption = " "
                   +cell.attr('noteName')+'&nbsp;&nbsp;&nbsp;<small>'+celltable+'</small>['
	                 +(parseInt(cell.attr('cellrow'))+1)+','
	                 +cell.attr('cellcol')+']&nbsp;<small>midi:</small>'
	                 +cell.attr('midinum')
					 +'&nbsp;<small>scientific:</small> '+midinumToScientificPitch(cell.attr('midinum'))
					 +'&nbsp;<small>'+Note.styleNumToCaption(styleNum)+':'+theColorClass+'</small>' ;
	    }
      $(".lblNoteClickedCaption").html(caption);
    }

  	export function getBeatNumber(){
		return getSong().getBeat();
	}

	export function doingAutomaticColor(){
		return $("#cbAutomaticColor").prop("checked");  //automaticColorScheme
	}

	export function doingAutomaticColorHighlight(){
		return $("#cbAutomaticColorHighlight").prop("checked");  //independent AutoColor flag for Pitch/Multi highlights
	}

	//Maps a HIDE DisplayOptions key to its checkbox: hideNamedNotes -> #cbHideNamedNotes, etc.
	function hideCheckboxSelector(hideKey){
		return `#cb${hideKey.charAt(0).toUpperCase()}${hideKey.slice(1)}`;
	}

	//Unchecks only the HIDE checkbox matching noteType (see hideKeyForNoteType); the rest stay as the user set them.
	//Highlight types (MidiPitches, MidiPitchesSingle) clear nothing.
	export function turnOffHiding(noteType){
		const hideKey = hideKeyForNoteType(noteType);
		const selector = hideKey ? hideCheckboxSelector(hideKey) : null;
		const wasChecked = selector ? $(selector).prop("checked") : false;
		if (wasChecked) {
			$(selector).prop("checked", false);
		}
		//Placing a note means we are no longer in the forced Keep mode, whichever flags remain.
		$("#lblHideWarning").hide();
		turnOffKeep();
		PalettePresentation.refreshPaletteHidingStatus();
		if (wasChecked){
			refreshDisplayOptionsSaveActionRequired();  //programmatic flip fires no change event
			clearAll();
			replay();
		}
	}

	function updateVisibleTablesInMemoryModel(){
	    return getSong().getVisibleTunings();
	}

	export function updateMemoryModelPreFileSave(){
	    updateVisibleTablesInMemoryModel();
	    captureAnchorageBeforeSave();
	    var bpm = parseInt($("#txtBPM").val());
	    if (Number.isNaN(bpm) || bpm == 0) { bpm = DEFAULT_BPM; }
	    getSong().prepareForSave({
	        songName: $("#txtFilename").val(),
	        theme: PrintLayoutController.getThemeToSave() ?? $('#selThemes').val(),   //Sprint 154: not the live Print theme
	        bpm,
	        userColors: gUserColorDict.dict,
	        plugins: pluginManager.exportSongPluginState()
	    });
	}

	export function downloadBackupThenClearGraveyard(){
		downloadPlayedNotes();
		getSong().graveyard.clear();
		Messages.showMessages(getSong().graveyard.buildGraveyardTable());
	}

	export function downloadBackupThenClearGraveyardByType(selectedTypes = []) {
		const normalizedSelectedTypes = (selectedTypes || [])
			.map((typeName) => `${typeName || ''}`.trim())
			.filter((typeName) => typeName.length > 0);

		if (normalizedSelectedTypes.length === 0) {
			return { result: 'no types selected' };
		}

		downloadPlayedNotes();
		const removed = getSong().graveyard.clearByTypes(normalizedSelectedTypes);
		Messages.showMessages(getSong().graveyard.buildGraveyardTable());
		return { result: `cleared: ${normalizedSelectedTypes.join(',')} (${removed})` };
	}

	//==================== 3) File open/save and persistence ==================

	export function getPersistentSongFile(){
		updateMemoryModelPreFileSave(); //last-minute sync of stuff that should have been done before like 
		                                // song name, bpm, myTunings, Theme, userColors, USERTuning, visibleTableIDs
	var text = getSong().getPersistentSongFile();
		return text;
	}

    // file save / save file / saveFile event
	export function downloadPlayedNotes(){
		var text = getPersistentSongFile();
	    var a = document.createElement('a'); // Attach href attribute with value of your file.
	    var fname = "";
	    fname = $("#txtFilename").val().trim();
	    if (fname==""){
	        fname = "untitled";
	    }

		const blob = new Blob([text], {type: "application/json"});
		const url = URL.createObjectURL(blob);
		a.setAttribute("href", url);
	    a.setAttribute("download", fname+".json");   // HTML5 property, to force browser to download it.
	    a.click();
	    hideAllMenuDivs();
	}

    // file open / open file / openFile event
	export function setupOpenFile(){
	  	var fileInput = document.getElementById('fileInput');
		fileInput.addEventListener('change', function(e) {  //click works, but is too jumpy. change doesn't work when you apply same file.
		    var file = fileInput.files[0];
			var textType = /json.*/;
			if (file.type.match(textType)) {
				const importOptions = {
					sections: $("#cbAppendSections").prop("checked"),
					stylesheets: $("#cbAppendStylesheets").prop("checked"),
					replaceUserTheme: $("#cbReplaceUserTheme").prop("checked"),
					graveyardRecords: $("#cbAppendGraveyardRecords").prop("checked")
				};
				var reader = new FileReader();
				reader.onload = function(e) {
					var str = JSON.stringify(reader.result, null, 2);
					openSong(reader.result, importOptions);
				}
				hideAllMenuDivs();
				reader.readAsText(file);
			} else {
				console.warn("File not supported!"+file.name);
			}
        });
	}

	function normalizeOpenSongImportOptions(appendOrOptions){
		if (appendOrOptions && typeof appendOrOptions === 'object') {
			return {
				sections: !!appendOrOptions.sections,
				stylesheets: !!appendOrOptions.stylesheets,
				replaceUserTheme: !!appendOrOptions.replaceUserTheme,
				graveyardRecords: !!appendOrOptions.graveyardRecords
			};
		}
		return {
			sections: !!appendOrOptions,
			stylesheets: false,
			replaceUserTheme: false,
			graveyardRecords: false
		};
	}

	function appendStylesheetsFromSong(newSong){
		const incomingColorDicts = newSong?.colorDicts && typeof newSong.colorDicts === 'object'
			? newSong.colorDicts
			: {};
		if (!getSong().colorDicts || typeof getSong().colorDicts !== 'object') {
			getSong().colorDicts = {};
		}

		Object.entries(incomingColorDicts).forEach(([name, scheme]) => {
			if (!name || name === '__proto__' || !scheme || typeof scheme !== 'object') {
				return;
			}
			if (scheme.readOnly || scheme.computed) {
				return;
			}
			getSong().colorDicts[name] = JSON.parse(JSON.stringify(scheme));
		});

		installDefaultColorDicts();
	}

	function replaceUserThemeFromSong(newSong){
		if (!newSong || typeof newSong !== 'object') {
			return;
		}
		getSong().userTheme = newSong.userTheme
			? JSON.parse(JSON.stringify(newSong.userTheme))
			: undefined;
	}

	function appendGraveyardRecordsFromSong(newSong){
		const currentRecords = Array.isArray(getSong()?.graveyard?.records)
			? getSong().graveyard.records
			: null;
		if (!currentRecords) {
			return;
		}

		const incomingRecords = Array.isArray(newSong?.graveyard?.records)
			? newSong.graveyard.records
			: [];
		incomingRecords.forEach((record) => {
			if (!record || typeof record !== 'object') {
				return;
			}
			currentRecords.push(JSON.parse(JSON.stringify(record)));
		});
	}

	export function openSong(str, append=false){
		var jsonObj = JSON.parse(str);
		if (jsonObj?.fileType === WORKBOOK_FILE_TYPE){
			alert('This file is a Workbook, not a Song.  Use "Open Workbook" (your own Workbook) or "Open Tutorial" (a Tutorial to mount next to it) in the Workbook section of the File page.');
			return;
		}
		const importOptions = normalizeOpenSongImportOptions(append);
		const hasSelectiveImport = importOptions.sections || importOptions.stylesheets || importOptions.replaceUserTheme || importOptions.graveyardRecords;
		if (!hasSelectiveImport) {
			gCurrentSongLibraryHref = gPendingSongLibraryHref;
			gPendingSongLibraryHref = '';
			gCurrentWorkbookPath = gPendingWorkbookPath;
			gCurrentWorkbookMount = gPendingWorkbookPath ? gPendingWorkbookMount : '';
			gPendingWorkbookPath = '';
			gPendingWorkbookMount = '';
		}
		if (Globals.getSong() && hasSelectiveImport){
			let newSong = new Song(jsonObj);

			if (importOptions.sections) {
				let sections = newSong.getSections();
				for (const section of sections){
					Globals.getSong().addSection(section);
				}
				let newTunings = newSong.getMyTunings();
				if (newTunings){
					Globals.getSong().addTunings(newTunings);
				}
			}

			if (importOptions.stylesheets) {
				appendStylesheetsFromSong(newSong);
			}

			if (importOptions.replaceUserTheme) {
				replaceUserThemeFromSong(newSong);
			}

			if (importOptions.graveyardRecords) {
				appendGraveyardRecordsFromSong(newSong);
			}

			updateAfterAppendSong(importOptions);
			return;
		}
		Globals.setSong(new Song(jsonObj));
		UserLog.clearUserLog();
		Globals.getSong().ensureDefaultSection();
		pluginManager.loadSongPluginState(Globals.getSong());
		updateAfterOpenSong();
	}

	export function updateAfterAppendSong(importOptions = { sections: true, stylesheets: false, replaceUserTheme: false, graveyardRecords: false }){
		const song = getSong();
		if (!song || song.isHeadless){
			return;
		}

		if (importOptions.replaceUserTheme) {
			installUserTheme(getSong().userTheme);
			$('#selThemes').val('USER').trigger('change');
		}

		if (importOptions.stylesheets || importOptions.replaceUserTheme) {
			applyStylesheetsTo_gUserColorDict();
			buildColorDicts();
		}

		if (importOptions.sections) {
			// Stale floating windows from whatever song was previously open must not survive
			// into the newly-appended sections: their DOM ids can collide with the tables
			// ReinstallAllTuningsTables is about to (re)build. See sprint-141 Iteration 1 analysis.
			DisplayOptionsMatrixBuilder.dockBeforeDispose();  //disposeAllDockables() would delete a floating Matrix.
			disposeAllDockables();
			requestReloadTuningsDisplays();
			EventBus.trigger('ReinstallAllTuningsTables');
			EventBus.trigger('UpdateAllWiringSelects');
			applyPersistedAnchorage();
		}

		

		replay();
		sectionChanged();
	}

	export function updateAfterOpenSong(){
		// Stale floating windows from a previously open song must not survive a new song
		// load: they'd share DOM ids with the tables about to be (re)built below, causing
		// duplicate-id bugs (mash-the-Float-button, UF affecting both, etc.). See
		// sprint-141 Iteration 1 analysis.
		DisplayOptionsMatrixBuilder.dockBeforeDispose();  //disposeAllDockables() would delete a floating Matrix.
		disposeAllDockables();
		PrintLayoutController.reset();   //Sprint 154: a Song never opens in print; the old Song's tiles are gone with it
		getSong().resetRecording?.();
		syncRecordingViews();
		getSong().fixupCurrentIndexForLoadedSong();
		chartInputController?.refreshCatalogs();   //Sprint 161 it7: Tonal's chord types now include this Song's custom chords
		// Sprint 148 it3: the SELECT is built from built-ins + THIS Song's User sets; sectionChanged() below
		// re-applies whichever set Section 1's stored DisplayOptions name.
		FunctionSymbolsBuilder.onSongOpened();
		DisplayOptionsMatrixBuilder.onSongOpened();
		// Sprint 148 it4: no session-level DisplayOptions -- every Song open starts the controls from the Song
		// defaults; sectionChanged() below then applies whatever this Song's Sections store.
		applyDisplayOptionDefaults();
		applyOpenTimeSizes();  //Song-DEFAULTS sizes, then Scaling Prefs; Presentation Mode (sectionChanged() below) wins over both.
		hideGraveyard();
		installDefaultColorDicts();
		const hasUserTheme = !!installUserTheme(getSong().userTheme);
		
		const songTheme = resolveLoadedThemeId(getSong().theme, hasUserTheme);
		$('#selThemes').val(songTheme).trigger('change');

		$("#txtFilename").val(getSong().songName).trigger('change');
		$("#cbPresentationMode").prop("checked", !!getSong().presentationMode).trigger('change');
		$("#cbAllowThemeAutomation").prop("checked", !!getSong().allowThemeAutomation).trigger('change');

		setBPM(getSong().defaultBPM);

		applyStylesheetsTo_gUserColorDict();
		buildColorDicts();
		resetStylesheetEditor();
		requestReloadTuningsDisplays();
		refreshFileMenuSongInstrumentBadges();
		EventBus.trigger('ReinstallAllTuningsTables');
		EventBus.trigger('UpdateAllWiringSelects');
		applyPersistedAnchorage();
		
		var tuningsShowing = TuningsLibrary.showTuningsForTablesInFile();
		const ghostTableIds = getSong().getGhostTableIDs();
		if (ghostTableIds.length > 0) {
			const rows = ghostTableIds.map((tableID) => {
				const tuningID = tableID.startsWith(Constants.TABLE_ID_PREFIX)
					? tableID.substring(Constants.TABLE_ID_PREFIX.length)
					: tableID;
				const tuning = TuningsLibrary.findTuningForID(tuningID);
				const fromBaseID = tuning?.fromBaseID || '(unknown)';
				return `"${tableID}", ID: "${tuningID}", Lineage("from"): ${fromBaseID}<br>`;
			});
			Messages.showMessages(
				`Tunings without views found in song:<br>${rows.join('')}`
				+ 'These will continue to be accessible to Observers and Listeners through the Wiring page, and their Sections and Notes are visible in "Chart | Notes".<br>'
				+ 'If you wish to attach a visible instrument to this Tuning, Clone a Tuning with a baseID equal to Lineage("from") and set its ID to the ID shown.'
			);
		}
		if (tuningsShowing == 0){
			// Preserve loaded no-visible state; UI already provides warning and recovery flows.
		}

		// Sprint 153: the print-only chart widgets start off for every Song (154's panel re-applies its choices).
		InstrumentChartBuilder.setMode({ top: false, left: false });
		leaveFullscreen();
		hideCmdLine();
		hideAllMenuDivs(true);

		applySongDefaultsAtOpen();
		replay();
		sectionChanged();
		InfoBuilder.renderFromSong(getSong());
		InfoBuilder.handleSongLoaded(getSong());
		SongWidgetsBuilder.renderFromSong(getSong());
		MidiTabBuilder.renderFromSong(getSong());
		scheduleUrlMacroRun();
	}

	export function resolveLoadedThemeId(themeId, hasUserTheme = false){
		if (themeId && getThemes()[themeId]){
			return themeId;
		}
		if (hasUserTheme){
			return 'USER';
		}
		return getDefaultTheme().id;
	}

	function showDefaultTunings(){
		let preferredTuningArray = applyInstrumentPrefs();
		const params = new URLSearchParams(window.location.search);
		const songParam = normalizeUrlSongPath(params.get('song'));
		if (songParam) {
			// song= opens a saved song, and that song's own tunings should win.
			return;
		}
		const tuning = params.get('tuning');
		if (tuning){
			TuningsLibrary.showDefaultTuning(tuning);
		} else if ( Array.isArray(preferredTuningArray) && preferredTuningArray.length>0 ){
			preferredTuningArray.forEach(baseID => {
				TuningsLibrary.showDefaultTuning(baseID);//calls showHideTunings and shows S6 if none found.
			});
		} else {
			TuningsLibrary.showDefaultTuning();
		}
	}

	function normalizeUrlSongPath(rawSongPath = '') {
		let text = `${rawSongPath || ''}`.trim();
		if (!text) {
			return '';
		}
		try {
			text = decodeURIComponent(text);
		} catch {
			// Keep original if decodeURIComponent fails.
		}
		text = text
			.trim()
			.replace(/\\/g, '/')
			.replace(/^\/+/, '')
			.replace(/^songs\//i, '')
			.replace(/\s+\.json$/i, '.json');
		if (!text || text.includes('..')) {
			return '';
		}
		return text;
	}

	function loadSongFromUrlQueryParam(){
		if (typeof window === 'undefined') {
			return false;
		}
		const params = new URLSearchParams(window.location.search);
		const songPath = normalizeUrlSongPath(params.get('song'));
		if (!songPath) {
			return false;
		}
		loadSong(songPath);
		leaveFullscreen();
		hideCmdLine();
		hideAllMenuDivs(true);
		return true;
	}

	function scheduleUrlMacroRun(){
		if (gUrlMacroRunAttempted || typeof window === 'undefined') {
			return;
		}
		const params = new URLSearchParams(window.location.search);
		const macroId = `${params.get('macro') || ''}`.trim();
		if (!macroId) {
			return;
		}
		gUrlMacroRunAttempted = true;
		setTimeout(() => {
			const result = runSongMacroById(macroId);
			if (!result.ok) {
				UserLog.addToUserLog('Macro', `URL macro ${macroId} failed: ${result.error}`);
			}
		}, 0);
	}

	export function installDefaultColorDicts(){
		const song = getSong();
		const existingColorDicts = song.colorDicts && typeof song.colorDicts === 'object'
			? song.colorDicts
			: {};
		const userEntries = Object.entries(existingColorDicts).filter(([, scheme]) => (
			scheme && typeof scheme === 'object' && !scheme.readOnly && !scheme.computed
		));
		// Sprint 150: names are cleaned and made unique, unsafe classes and unknown roles are dropped.
		const { dicts: userColorDicts, renames } = sanitizeColorDicts(userEntries, {
			knownRoles: new Set(Object.keys(gUserColorDictOEM.dict))
		});
		// Sprint 155: the system sheets are module singletons placed in the order of SYSTEM_LAYOUT (systemFolders.js).
		// Every Song open resets their ticks to the shipping set (no carry-over from an earlier Song); each user
		// sheet keeps its own saved `checked` flag.  There is no "Default" sheet: Default is a Look.
		song.colorDicts = assembleColorDicts({
			"All-Clear": gAllClear,
			"CycleOfColors": gDefault_CycleOfColors,
			"Roles": gUserColorDictRolesDefault,
			"Fingerings": gUserColorDictFingeringsDefault,
			"Highlights": gUserColorDictHighlightsDefault,
			...OPTIONAL_SHEETS
		}, userColorDicts);
		renames.forEach(({ from, to, reason }) => {
			if (to) {
				const count = repointReferences(song, from, to);
				UserLog.addToUserLog('Stylesheet', `Stylesheet "${escapeHtml(String(from))}" was renamed "${escapeHtml(to)}" (${reason}); ${count} stored reference${count === 1 ? '' : 's'} updated.`);
			} else {
				UserLog.addToUserLog('Stylesheet', `Stylesheet "${escapeHtml(String(from))}" was dropped (${reason}).`);
			}
		});
	}


	export function loadSong(songName){
		$.get( "songs/"+songName, function( data ) {  //jQuery automatically calls something like JSON.parse and turns the result into a real javascript Object.
			if (!getSong().isEmpty(getSong().getCurrentSection())){
				var yes = confirm("Did you save the current Song with File | Download already? ( 'Cancel' cancels, otherwise 'OK' forgets the current song and opens the new one.");
				if (!yes){
					return;
				}
			}
			gPendingSongLibraryHref = normalizeUrlSongPath(songName);
			openSong(JSON.stringify(data));
		});
	}

	export function songLibrary(){
		SongLibrary.initializeSongLibrary('#divSongList');
	}

	/** Sprint 157: opens a Song from the Workbook (text comes from the Workbook store).  Same "did you save?" guard as loadSong().
	 *  Returns false when the User cancels. */
	export function openWorkbookSong(mountId, path, text){
		if (!getSong().isEmpty(getSong().getCurrentSection())){
			if (!confirm("Did you save the current Song with File | Download or Save to Workbook already? ( 'Cancel' cancels, otherwise 'OK' forgets the current song and opens the new one.")){
				return false;
			}
		}
		gPendingWorkbookPath = path;
		gPendingWorkbookMount = mountId;
		try {
			openSong(text);
		} finally {
			gPendingWorkbookPath = '';
			gPendingWorkbookMount = '';
		}
		return true;
	}

	export function showGraveyard(){
		hideAllMenuDivs();
		Messages.showMessages(getSong().graveyard.buildGraveyardTable());
	}

	export function showDisplayOptions(){
		Messages.showMessages(displayOptionsTable());
	}

	export function increaseUIFont(){
		setUIFontSize(getUIFontSize() + 1);
	}

	export function decreaseUIFont(){
		setUIFontSize(getUIFontSize() - 1);
	}

	export function increaseNoteFont(){
		setNoteFontSize(getNoteFontSize() + 1);
		refreshDisplayOptionsSaveActionRequired();
	}

	export function decreaseNoteFont(){
		if (getNoteFontSize() > 0.5){
			setNoteFontSize(getNoteFontSize() - 1);
			refreshDisplayOptionsSaveActionRequired();
		}
	}

	export function installAllTuningsTables(){
		var count = 0;
		var tunings = TuningsLibrary.getMyTunings();
		for (let i = 0; i < tunings.length; i++) {
			const tuning = tunings[i];
			const tableID = Constants.TABLE_ID_PREFIX + tuning.baseID;
			const divID = Constants.TABLEDIV_ID_PREFIX + tuning.baseID;
			// Sprint 146 Phase 5: resolve this table's per-instrument Theme override (if any,
			// walking back through earlier Sections) so buildNoteTable() can apply it as an
			// inline-style override, letting two instruments render two different Themes at once.
			const themeInEffect = tableThemeInEffect(tableID);
			var outerDiv = TableBuilder.buildNoteTable({ ...tuning, visible: true, themeInEffect });
			if (outerDiv){
				if (isDivFloating(divID)) {
					// Rebuild-in-place: to the User, a floated instrument has only moved
					// over a bit -- it's still "the same table" -- so MyTunings structural
					// changes (Frets, reverse, etc.) must apply without disturbing the
					// floating window's chrome/position. Swap just the instrumentBackground
					// content node (id=divID) in place; the floating wrapper it lives inside
					// is left untouched. See sprint-141 Iteration 3.
					const newContent = outerDiv.find('#' + divID);
					const existingContent = document.getElementById(divID);
					if (existingContent && newContent.length > 0) {
						$(existingContent).replaceWith(newContent);
					} else {
						$('#tabledest').append(outerDiv);
					}
				} else {
					$('#tabledest').append(outerDiv);
				}
				if (!getSong().isTableVisible(tableID)) {
					$('#' + divID).hide();
				}
				count++;
			}
	    }
		if (count==0){
			var warning = $("<div class='warningMessage'>");
			warning.html("No tunings chosen: click the Tunings button.<br>");
			$('#tabledest').append(warning);
		}
		buildColorDicts();
		installFillPageSelects();
	}

	export function reinstallAllTuningsTables(){
			var target = $("#tabledest");
			// Sprint 153: tear down the widgets of the tables about to be replaced (they stay subscribed to the EventBus
			// otherwise).  Only table-owned SectionStatus widgets: the lead-sheet one ('leadsheet') is not rebuilt here.
			InstrumentChartBuilder.removeAll();
			for (const ownerID of [...SectionStatusBuilder.registry.keys()]) {
				if (ownerID.startsWith(Constants.TABLE_ID_PREFIX)) {
					SectionStatusBuilder.removeByOwnerID(ownerID);
				}
			}
			target.empty();
			installAllTuningsTables();
			installTDNoteClick();
			installBtnHamburgerClicks();
			clearAll();
			resetNoteNames();
			TuningsLibrary.showHideTunings();
			getSong().getLayout().doToggles();
			setUIFromNoteTablesLayoutOptions();
			$('#spanFillVisibleTablesSelect').html(getVisibleTablesSelect());
			// Tables just (re)built above are now attached to the live document, so this
			// is the first point where the .paletteHighlightStatus/.paletteModeStatus
			// spans TableBuilder.js's buildCaptionRow() creates can actually be found by
			// a document-scoped $() query. Runs on every reinstall (startup, song load,
			// append, MyTunings edits, etc.), covering the case where these tables are
			// (re)built before templates/palette/palette.html has finished loading -- once it
			// does, installRBColorChangeEvents()'s own initializePalettePresentation()
			// call refreshes them again.
			PalettePresentation.refreshPaletteStatusSpans();
			// Sprint 154 it5: every table was just rebuilt, so its .divWiring is a fresh, visible element.  Re-apply the
			// Wiring open/closed state (the 'e' key) to it, as WiringBuilder does after it fills the widgets.
			restoreWiringOpenState();
	}

	/** Resolves the { left, top, width, height, zIndex, handleOrientation } rect to
	 *  pass to dockable.js's makeDivDockable() for tableID, reading floatRect/
	 *  handleOrientation straight from the model's saved anchorage. If the table has
	 *  no zIndex recorded yet (a table that's never been floated before), assigns and
	 *  persists a new one via song.getNextAnchorageZIndex()/setTableZIndex() -- see
	 *  sprint-141 Iteration 4, point 3. */
	export function buildFloatRectForTable(song, tableID){
		if (!song || !tableID) {
			return null;
		}
		const anchorage = song.getTableAnchorage(tableID);
		let zIndex = anchorage?.zIndex;
		if (typeof zIndex !== 'number' || !Number.isFinite(zIndex)) {
			zIndex = song.getNextAnchorageZIndex();
			song.setTableZIndex(tableID, zIndex);
		}
		const rect = { ...(anchorage?.floatRect || {}), zIndex };
		if (anchorage?.handleOrientation) {
			rect.handleOrientation = anchorage.handleOrientation;
		}
		return rect;
	}

	/** Applies each noteTablesLayout entry's saved anchorage.floated/floatRect by
	 *  floating the corresponding table's div. Must run only once, right after a
	 *  song is loaded (not on every reinstallAllTuningsTables() call) -- otherwise a
	 *  table the User explicitly docks mid-session would be re-floated the next time
	 *  any unrelated MyTunings change triggers a reinstall. See sprint-141 Iteration 3,
	 *  section 7 (restore-on-open order) and the discussion following section 10. */
	export function applyPersistedAnchorage(){
		const song = getSong();
		if (!song) {
			return;
		}
		song.getNoteTablesLayout().forEach((entry) => {
			const anchorage = entry?.anchorage;
			if (!anchorage || anchorage.floated !== true || entry.visible === false) {
				return;
			}
			const tableID = `${entry.tableID || ''}`;
			if (!tableID.startsWith(Constants.TABLE_ID_PREFIX)) {
				return;
			}
			const baseID = tableID.substring(Constants.TABLE_ID_PREFIX.length);
			const divID = Constants.TABLEDIV_ID_PREFIX + baseID;
			makeDivDockable(divID, null, buildFloatRectForTable(song, tableID));
		});
	}

	/** The opposite of dockAllDockables()/'/vwd': walks every noteTablesLayout entry
	 *  that has a non-empty anchorage.floatRect and (re-)floats it, restoring whatever
	 *  floating layout the User last had, regardless of anchorage.floated (a table may
	 *  have been docked, or never explicitly marked floated, yet still carry a
	 *  remembered floatRect worth restoring). Idempotent: makeDivDockable() is a no-op
	 *  for a div that's already floating, so this still works correctly if some of the
	 *  group have already been re-floated. See sprint-141 Iteration 4, point 5. */
	export function refloatAllDockables(){
		const song = getSong();
		if (!song) {
			return;
		}
		song.getNoteTablesLayout().forEach((entry) => {
			const floatRect = entry?.anchorage?.floatRect;
			if (!floatRect || typeof floatRect !== 'object' || Object.keys(floatRect).length === 0) {
				return;
			}
			if (entry.visible === false) {
				return;
			}
			const tableID = `${entry.tableID || ''}`;
			if (!tableID.startsWith(Constants.TABLE_ID_PREFIX)) {
				return;
			}
			const baseID = tableID.substring(Constants.TABLE_ID_PREFIX.length);
			const divID = Constants.TABLEDIV_ID_PREFIX + baseID;
			makeDivDockable(divID, null, buildFloatRectForTable(song, tableID));
		});
		const menuDivID = getVisibleMenu();
		makeDivDockable(stripDivHash(menuDivID), 900, null);
	}
	if (typeof window !== 'undefined') {
		window.refloatAllDockables = refloatAllDockables;
	}

	/** Captures each currently-floating table's live position/size as percentages of
	 *  the viewport into noteTablesLayout[].anchorage, right before the song file is
	 *  serialized. This is a safety net for any case the live hooks below might miss
	 *  (e.g. a resize, which has no live end-of-resize hook) -- drags and docks are
	 *  already captured live as they happen (see captureAnchorageOnDragEnd() and
	 *  captureAnchorageOnDock() below), so this mostly just reaffirms their result at
	 *  save time. See sprint-141 Iteration 3, point 9.1. */
	export function captureAnchorageBeforeSave(){
		const song = getSong();
		if (!song || typeof window === 'undefined' || typeof document === 'undefined') {
			return;
		}
		const viewportWidth = window.innerWidth || 1;
		const viewportHeight = window.innerHeight || 1;
		song.getMyTunings().forEach((tuning) => {
			if (!tuning || !tuning.baseID) {
				return;
			}
			const tableID = Constants.TABLE_ID_PREFIX + tuning.baseID;
			const divID = Constants.TABLEDIV_ID_PREFIX + tuning.baseID;
			const floatWin = document.getElementById('floating-' + divID);
			if (floatWin) {
				const rect = floatWin.getBoundingClientRect();
				song.setTableFloated(tableID, true);
				song.setTableFloatRect(tableID, {
					left: (rect.left / viewportWidth) * 100,
					top: (rect.top / viewportHeight) * 100,
					width: (rect.width / viewportWidth) * 100,
					height: (rect.height / viewportHeight) * 100
				});
			} else {
				song.setTableFloated(tableID, false);
			}
		});
	}

	/** Resolves divId to its tableID only when it's a currently-registered Tuning's
	 *  instrument table div (Constants.TABLEDIV_ID_PREFIX-prefixed and found via
	 *  TuningsLibrary.findTuningForID()) -- returns '' for non-tuning-backed divs
	 *  (Info, ChartInput, etc.), which have no anchorage to persist. */
	function tableIDForDockableDivID(divId){
		if (!divId.startsWith(Constants.TABLEDIV_ID_PREFIX)) {
			return '';
		}
		const baseID = divId.substring(Constants.TABLEDIV_ID_PREFIX.length);
		if (!TuningsLibrary.findTuningForID(baseID)) {
			return '';
		}
		return Constants.TABLE_ID_PREFIX + baseID;
	}

	/** Registered with dockable.js via setDockCaptureHook() below: fires with
	 *  (divId, rectPercent) at the moment any div is docked (Dock/pin button, or
	 *  dockIfFloating() in TuningsLibrary.js before a move-up/down). Persists that
	 *  live rect into the Song model immediately -- rather than waiting for the next
	 *  save (captureAnchorageBeforeSave() above still runs at save time, for tables
	 *  still floating) -- so the model is *always* current, even mid-session before
	 *  any save. This is what re-Floating (see floatNoteTableDiv() below) reads back
	 *  from. See sprint-141 Iteration 3 bugfix ("Float button throws away floatRect" /
	 *  "consult the model, not a window var"). No-op for non-tuning-backed divs (Info,
	 *  ChartInput, etc.), identified via TuningsLibrary.findTuningForID(). */
	function captureAnchorageOnDock(divId, rect){
		const tableID = tableIDForDockableDivID(divId);
		const song = getSong();
		if (!tableID || !song) {
			return;
		}
		song.setTableFloated(tableID, false);
		song.setTableFloatRect(tableID, rect);
	}
	setDockCaptureHook(captureAnchorageOnDock);

	/** Registered with dockable.js via setDragEndCaptureHook() below: fires with
	 *  (divId, rectPercent) right when a User finishes dragging a still-floating
	 *  table. Persists the new position/size into anchorage.floatRect immediately
	 *  (without touching anchorage.floated, since the table is still floating) --
	 *  responding to the User's action live, in the in-memory model, without waiting
	 *  for a file save. */
	function captureAnchorageOnDragEnd(divId, rect){
		const tableID = tableIDForDockableDivID(divId);
		const song = getSong();
		if (!tableID || !song) {
			return;
		}
		song.setTableFloatRect(tableID, rect);
	}
	setDragEndCaptureHook(captureAnchorageOnDragEnd);

	/** Registered with dockable.js via setZIndexCaptureHook() below: fires with
	 *  (divId, zIndex) whenever a floating window's stacking order changes (currently:
	 *  a .dockable-handle click, raising it to the front of the "deck"). See
	 *  sprint-141 Iteration 4, points 1-2. */
	function captureZIndexOnChange(divId, zIndex){
		const tableID = tableIDForDockableDivID(divId);
		const song = getSong();
		if (!tableID || !song) {
			return;
		}
		song.setTableZIndex(tableID, zIndex);
	}
	setZIndexCaptureHook(captureZIndexOnChange);

	/** Registered with dockable.js via setHandleOrientationCaptureHook() below: fires
	 *  with (divId, orientation) whenever a floating window's drag-handle orientation
	 *  is toggled. See sprint-141 Iteration 4, point 4. */
	function captureHandleOrientationOnChange(divId, orientation){
		const tableID = tableIDForDockableDivID(divId);
		const song = getSong();
		if (!tableID || !song) {
			return;
		}
		song.setTableHandleOrientation(tableID, orientation);
	}
	setHandleOrientationCaptureHook(captureHandleOrientationOnChange);

	/** Global handler for the per-instrument-table Float button's inline onclick (see
	 *  TableBuilder.js's btnPopOutDiv) -- looks up this table's saved anchorage from
	 *  the Song model and passes it to makeDivDockable(), so re-Floating (after a
	 *  prior Dock) reopens exactly where the table was last left, with the same
	 *  stacking order and handle orientation, the same way applyPersistedAnchorage()
	 *  does at song-open time. Falls back to makeDivDockable's hardcoded defaults when
	 *  there's no saved anchorage yet (e.g. a table that's never been floated before).
	 *  See sprint-141 Iteration 3 bugfix ("Float button throws away floatRect"). */
	export function floatNoteTableDiv(divId){
		const baseID = divId.startsWith(Constants.TABLEDIV_ID_PREFIX)
			? divId.substring(Constants.TABLEDIV_ID_PREFIX.length)
			: '';
		const tableID = baseID ? Constants.TABLE_ID_PREFIX + baseID : '';
		makeDivDockable(divId, null, buildFloatRectForTable(getSong(), tableID));
	}
	if (typeof window !== 'undefined') {
		window.floatNoteTableDiv = floatNoteTableDiv;
	}

	export function installTDNoteClick(){
		const eventNamespace = '.installTDNoteClick';
		$('td.note')
			.off(`click${eventNamespace}`)
			.on(`click${eventNamespace}`, function(event) {
			colorNote($(this));
			event.stopPropagation();
		});
	}

	export function installRBColorChangeEvents(){
		const eventNamespace = '.installRBColorChangeEvents';

		$('input[name="rbPaletteMode"]:radio, input[name="rbColor"]:radio, input[name="rbHighlight"]:radio')
			.off(eventNamespace);

		$(document)
			.off(`change${eventNamespace}`, 'input[name="rbPaletteMode"]:radio')
			.on(`change${eventNamespace}`, 'input[name="rbPaletteMode"]:radio', function() {
				if (!$(this).is(":checked")) {
					return;
				}

				const mode = $(this).val();
				if (mode !== 'keep') {
					//Keep is no longer selected, so the forced-Keep warning is stale (a HIDE box may still be checked).
					$("#lblHideWarning").hide();
				}
				if (mode === 'keep') {
					PalettePresentation.enterKeepMode();
					$("td.note").css({"cursor": "no-drop"});
					return;
				}

				if (mode === 'clear') {
					PalettePresentation.enterClearMode();
					$("td.note").css({"cursor": "crosshair"});
					return;
				}

				if (mode === 'dropper') {
					PalettePresentation.enterDropperMode();
					$("td.note").css({"cursor": "zoom-in"});
					return;
				}

				PalettePresentation.enterPaintMode({
					restoreHighlightIfNeeded: true,
					forcedKeep: false
				});
				if (!gPresentation.palette.keepLocked){
					$("td.note").css({"cursor": "pointer"});
				}
			});
	
		$(document)
			.off(`change${eventNamespace}`, 'input[name="rbColor"]:radio')
			.on(`change${eventNamespace}`, 'input[name="rbColor"]:radio', function() {
				if ($(this).is(":checked") && !gPresentation.palette.suppressRbColorRemember) {
					if (PalettePresentation.isMultiHighlightActive()) {
						PalettePresentation.rememberRestorableMultiColor(this);
					} else {
						PalettePresentation.rememberRestorableRbColor(this);
					}
				}
				PalettePresentation.updateRestoreRbColorButton();
			});

		$(document)
			.off(`change${eventNamespace}`, 'input[name="rbHighlight"]:radio')
			.on(`change${eventNamespace}`, 'input[name="rbHighlight"]:radio', function() {
				if (!$(this).is(":checked")) {
					return;
				}
				PalettePresentation.rememberRestorableRbHighlight(this);
				if (PalettePresentation.isMultiHighlightRadio($(this))) {
					PalettePresentation.restoreLastMultiColor();
				}
				PalettePresentation.enterPaintMode({
					restoreHighlightIfNeeded: false,
					forcedKeep: false
				});
				if (!gPresentation.palette.keepLocked){
					$("td.note").css({"cursor": "pointer"});
					turnOffHiding($(this).val());
				}
			});

		//A click on an already-selected radio fires 'click' but not 'change', and pressing 6/7 etc. when that note
		//type is already selected is exactly that case, so the reveal is also bound to 'click'.
		$(document)
			.off(`click${eventNamespace}`, 'input[name="rbHighlight"]')
			.on(`click${eventNamespace}`, 'input[name="rbHighlight"]', function() {
				if (!gPresentation.palette.keepLocked){
					turnOffHiding($(this).val());
				}
			});
	
		$(document)
			.off(`click${eventNamespace}`, 'input[name="rbColor"]')
			.on(`click${eventNamespace}`, 'input[name="rbColor"]', function() {
				$('input[name="rbColor"]').css({"box-shadow": "none"});
				PalettePresentation.enterPaintMode({
					restoreHighlightIfNeeded: true,
					forcedKeep: false
				});
				if (!gPresentation.palette.keepLocked){
					$("td.note").css({"cursor": "pointer"});
				}
			});
	
		PalettePresentation.initializePalettePresentation();
	}

    export function addBeat(){
		clearHighlights();
		getSong().addBeat();
    }

	export function fixDockableHandlesIfFullscreen(){
		if (isFullscreenActive()){
			$(".dockable-handle").hide();
		}
	}

	export function leaveFullscreen(){
		var wasVisible =  $('.container').is(':visible');
		$('.container').show();
		$(".dockable-handle").show();
		$("#divESCAPE").hide();
		updateFullscreenLeadSheetLineHost();
		updateFullscreenChartHost();
		getSong().getLayout().leaveFullscreen();
		return !wasVisible;
	}
	export function enterFullscreen(showESCButton){
		$('.container').hide();
		$(".dockable-handle").hide();
		if (showESCButton){ // undefined ==> false
			$("#divESCAPE").show();
		}
		updateFullscreenLeadSheetLineHost();
		updateFullscreenChartHost();
		getSong().getLayout().enterFullscreen();
	}
	
	export function toggleFullscreen(){
		var wasVisible =  $('.container').is(':visible');  //container holds the menu buttons, so NOT fullscreen when visible.
		$('.container').toggle();
		if (wasVisible){
			getSong().captionsRowShowing = $('.captionRow').is(":visible");
			$('.captionRow').hide();
			$(".dockable-handle").hide()
			setWiringOpenState(false); //going fullscreen
			updateFullscreenLeadSheetLineHost();
			updateFullscreenChartHost();
			getSong().getLayout().enterFullscreen();
		} else {
			if (getSong().captionsRowShowing){
				$('.captionRow').show();
			} else {
				$('.captionRow').hide();
			}
			$(".dockable-handle").show()
			$("#divESCAPE").hide();
			updateFullscreenLeadSheetLineHost();
			updateFullscreenChartHost();
			getSong().getLayout().leaveFullscreen();
		}
	}
	export function showTransport(parkMode = false) {
		TransportBuilder.showTransport(parkMode);
	}
	export function toggleTransport(){
		TransportBuilder.toggleTransport();
	}
	export function syncRecordingViews(){
		const recording = getSong()?.isRecording?.() === true;
		if (recording) {
			$('.RecordButton').addClass('ButtonOn');
		} else {
			$('.RecordButton').removeClass('ButtonOn');
		}
		return recording;
	}
	export function toggleRecording(){
		const recording = getSong()?.toggleRecording?.() === true;
		syncRecordingViews();
		if (recording) {
			clearRecordedNotes();
			showBeats(getSong().getBeat());
		}
		return recording;
	}
	export function toggleSectionDrawer(){
		TransportBuilder.toggleSectionDrawer();
	}

	export function setSongFlats(){
		getSong().sharps = false;
	}
	
	export function setSongSharps(){
		getSong().sharps = true;
	}
	export function setSectionKeysFlats(){
		getCurrentSection().sharps = false;
		resetNoteNames();
		updateSectionsStatus();
		showBeats(); //resetNoteNames() rebuilds cell DOM, so recorded/played notes need repainting for the current beat.
	}
	
	export function setSectionKeysSharps(){
		getCurrentSection().sharps = true;
		resetNoteNames();
		updateSectionsStatus();
		showBeats(); //resetNoteNames() rebuilds cell DOM, so recorded/played notes need repainting for the current beat.
	}
	// see also: song.js :: cycleThruKeysAllSections()
	export function cycleThruKeys(amount){
		var curr = toInt(getCurrentSection().rootID, 0);
		curr=(12+curr + amount) % 12;
		getCurrentSection().rootID = curr;
		SectionDrawerBuilder.rootIDChanged();
		resetNoteNames();
		clearRecordedNotes();// TODO: make sure this is OK, and delete this comment: This clears highlights correctly, and used to be in updateSectionsStatus, but didn't belong there.
		updateSectionsStatus();
	}
	export function cycleThruLeadKeys(amount){
		var curr = toInt(getCurrentSection().rootIDLead, 0);
		curr=(12+curr + amount) % 12;
		getCurrentSection().rootIDLead = curr;
		SectionDrawerBuilder.rootIDLeadChanged();
		resetNoteNames();
		clearRecordedNotes();// TODO: make sure this is OK, and delete this comment: This clears highlights correctly, and used to be in updateSectionsStatus, but didn't belong there.
		updateSectionsStatus();
	}

	export function transpose(amount){
		cycleThruKeys(amount);
		getSong().moveNamedNotes(amount); //operates on getCurrentSection().

		//fullRepaint();//Don't do this, it is a bit slow because it rebuilds.
		clearAll();
		replay();
		showBeats();
		var namedNoteName =  getSong().getCurrentSection().getRootNoteName();
		highlightOneNote(namedNoteName);
	}

	export function transposeSong(amount, options = {}){
		//options is {amount: 1, NamedNotes: true, doKeyLead:false}
		const song = getSong();
		const normalizedOptions = {
			NamedNotes: options.NamedNotes !== false,
			doKeyLead: !!options.doKeyLead
		};
		song.cycleThruKeysAllSections(amount, normalizedOptions.doKeyLead);
		if (normalizedOptions.NamedNotes){
			song.moveNamedNotesAllSections(amount);
		}
		if (song.isHeadless){
			return;
		}
		fullRepaint();
		//Did the whole song, but at least give visual cue that we did something by highlighting current section:
		var namedNoteName =  song.getCurrentSection().getRootNoteName();
		highlightOneNote(namedNoteName);
	}

	export function transposeSongKeys(amount, doKeyLead=false){
		const song = getSong();
		song.cycleThruKeysAllSections(amount, doKeyLead);
		if (song.isHeadless){
			return;
		}
		fullRepaint();
		showBeats();
	}

	export function updatePrintSections(){
		$("#divChartSummaryTab").html(SectionPrinter.printSections(getSong(), getSections(), false));
		$("#divChartDetailsTab").html(SectionPrinter.printSections(getSong(), getSections(), true));
		$("#divChartNotesTab")  .html(SectionPrinter.printSectionsNotes(getSong(), getSections()));
		$("#divChartOptionsTab").html(SectionPrinter.printChartOptions(getSong()));
		$("#divChartTab")       .html(SectionPrinter.printChart(getSong(), getSections()));
		$("#divChartLineTab")   .html(SectionPrinter.printLeadSheetLine(getSong(), getSections()));
		getChartInputController().ensurePanel('#divChartInputTab');
		updateFullscreenLeadSheetLineHost();
		updateFullscreenChartHost();
		// Notes added or removed (colorNote calls this) change ${notesPlayed} etc. in the Section Caption and Song Widgets.
		refreshSectionTexts();
	}

	export function printSections(showDetail) {
		updatePrintSections();
		if (showDetail) {
			showChartTab("Details");
		} else {
			showChartTab("Summary");
		}
		showOneMenu("#divChart", true);
	}

	export function printSectionsNotes(){
		updatePrintSections();
		showChartTab("Notes");
		showOneMenu("#divChart", true);
	}

	export function printSectionsInput(){
		updatePrintSections();
		showChartTab("Input");
		showOneMenu("#divChart", true);
		getChartInputController().focusChordField();
	}

	export function printSectionsOptions(){
		updatePrintSections();
		showChartTab("Options");
		showOneMenu("#divChart", true);
	}

	export function printSectionsChart(){
		updatePrintSections();
		showChartTab("Chart");
		if (isChartHostAllowed()) {
			setFullscreenChartVisible(true);
			return "Chart shown";
		}
		showOneMenu("#divChart", true);
		return "Chart shown";
	}

	export function printSectionsLine(){
		updatePrintSections();
		showChartTab("Line");
		if (isChartHostAllowed()) {
			setFullscreenLeadSheetLineVisible(true);
			return "LeadSheetLine shown";
		}
		showOneMenu("#divChart", true);
		return "Chart Line shown";
	}

	export function linkToSectionChartPosition(idx, chartPosition) {
		getSong().sections[idx].chartPosition = chartPosition;
		let doSectionChanged = (arguments.length < 3) ? true : arguments[2];
		if (doSectionChanged){
			sectionChanged();
		}
	}

	export function linkToSectionChartCaptionWidth(idx, chartCaptionWidth) {
		getSong().sections[idx].chartCaptionWidth = chartCaptionWidth;
		let doSectionChanged = (arguments.length < 3) ? true : arguments[2];
		if (doSectionChanged){
			sectionChanged();
		}
	}

	export function linkToSectionBeatsPerBar(idx, beatsPerBar) {
		const section = getSong().sections[idx];
		if (!section) {
			return;
		}

		const rawValue = beatsPerBar == null ? '' : String(beatsPerBar).trim();
		if (!rawValue) {
			delete section.beatsPerBar;
			let doSectionChanged = (arguments.length < 3) ? true : arguments[2];
			if (doSectionChanged){
				sectionChanged();
			}
			return;
		}

		if (!/^[1-9]\d*$/.test(rawValue)) {
			Messages.showMessages(`<b>Chart Details:</b> Section ${idx + 1} Beats must be a positive, non-zero integer.`);
			updatePrintSections();
			return;
		}

		section.beatsPerBar = rawValue;
		let doSectionChanged = (arguments.length < 3) ? true : arguments[2];
		if (doSectionChanged){
			sectionChanged();
		}
	}

	export function linkToSectionCaption(idx, caption) {
		const section = getSong().sections[idx];
		if (!section) {
			return;
		}

		section.caption = caption;
		let doSectionChanged = (arguments.length < 3) ? true : arguments[2];
		if (doSectionChanged){
			sectionChanged();
		}
	}

	export function linkToSongChartOption(optionName, optionValue) {
		if (optionName === 'HEADNames') {
			const doSectionChanged = (arguments.length < 3) ? true : arguments[2];
			linkToSongChartHeadNames(optionValue, doSectionChanged);
			return;
		}
		if (!getSong().chartOptions || typeof getSong().chartOptions !== 'object') {
			getSong().chartOptions = {};
		}
		if (optionName === 'stripTonalRoots' && optionValue !== true) {
			getSong().chartOptions.addTransposedRootToChord = false;
		}
		if (optionName === 'addTransposedRootToChord' && optionValue === true && getSong().chartOptions.stripTonalRoots !== true) {
			optionValue = false;
		}
		if (optionName === 'tonalBassMode') {
			optionValue = Constants.normalizeTonalBassMode(optionValue);
		}
		getSong().chartOptions[optionName] = optionValue;
		let doSectionChanged = (arguments.length < 3) ? true : arguments[2];
		if (doSectionChanged){
			sectionChanged();
		}
	}

	/** Sprint 161 it7: Chart > Options "Custom chords" textarea.  All or nothing: any bad line leaves the Song as it was and shows
	 *  the problems in the red label under the textarea.  Returns true when the text was accepted. */
	export function linkToSongCustomChords(text) {
		const { chords, errors } = parseCustomChordsText(text);
		const errorLabel = $('.songCustomChordsError');
		if (errors.length > 0) {
			errorLabel.text(formatCustomChordErrors(errors).join('\n')).prop('hidden', false);
			return false;
		}
		errorLabel.text('').prop('hidden', true);
		if (formatCustomChordsText(chords) === formatCustomChordsText(getSong().customChords)) {
			return true;
		}
		getSong().customChords = chords;
		applyCustomChords(chords);
		chartInputController?.refreshCatalogs();
		sectionChanged();
		return true;
	}

	export function linkToSongChartHeadNames(headNames) {
		if (!getSong().chartOptions || typeof getSong().chartOptions !== 'object') {
			getSong().chartOptions = {};
		}
		const normalizedHeadNames = SectionPrinter.normalizeChartHeadNames(headNames);
		getSong().chartOptions.HEADNames = normalizedHeadNames;

		if (!normalizedHeadNames.includes(Constants.SECTION_CHART_POSITION.HEAD)) {
			const replacementHeadName = normalizedHeadNames[0];
			getSong().sections.forEach((section) => {
				if (section?.chartPosition === Constants.SECTION_CHART_POSITION.HEAD) {
					section.chartPosition = replacementHeadName;
				}
			});
		}

		let doSectionChanged = (arguments.length < 2) ? true : arguments[1];
		if (doSectionChanged){
			sectionChanged();
		}
	}

	export function linkToSection(idx) {
		getSong().gotoSection(idx);
		hideCmdLine();
	}
	export function linkToSectionChartChord(idx, chartChord) {
		const section = getSong().sections[idx];
		const rootName = Constants.noteIDToTonalName(section?.rootID ?? 0);
		section.chartChord = canonicalizeChordForStorage(chartChord, { rootNoteName: rootName });
		let doSectionChanged = (arguments.length < 3) ? true : arguments[2];
		if (doSectionChanged){
			sectionChanged(); //updateSectionsStatus(); //calls printSectionsNotes();
		}
	}
	export function linkToSectionChartMode(idx, chartMode) {
		const section = getSong().sections[idx];
		const rootName = Constants.noteIDToTonalName(section?.rootID ?? 0);
		section.chartMode = canonicalizeModeForStorage(chartMode, { rootNoteName: rootName });
		let doSectionChanged = (arguments.length < 3) ? true : arguments[2];
		if (doSectionChanged){
			sectionChanged(); //updateSectionsStatus(); //calls printSectionsNotes();
		}
	}

	export function linkToSectionChangedTonal(){
		sectionChanged();
	}

		export function linkToSectionTableTonalSourceSet(idx, tableID, tonalSourceSet) {
			let section = getSong().sections[idx];
			if (!section){
				return;
			}
			let sn = section.getSectionNotes(tableID);
			sn.tonalSourceSet = tonalSourceSet;
			let doSectionChanged = (arguments.length < 4) ? true : arguments[3];
			if (doSectionChanged){
				sectionChanged();
			}
		}

	export function linkToSectionTableChord(idx, tableID, chord) {
		let section = getSong().sections[idx];
		let sn = section.sectionNotesByTable[tableID];
		if (!sn){
			return;	
		}
		const rootName = Constants.noteIDToTonalName(section?.rootID ?? 0);
		sn.chord = canonicalizeChordForStorage(chord, { rootNoteName: rootName });
		let doSectionChanged = (arguments.length < 4) ? true : arguments[3];
		if (doSectionChanged){
			sectionChanged();
		}
	}

	export function linkToSectionTableMode(idx, tableID, mode) {
		let section = getSong().sections[idx];
		let sn = section.sectionNotesByTable[tableID];
		if (!sn){
			return;	
		}
		const rootName = Constants.noteIDToTonalName(section?.rootID ?? 0);
		sn.mode = canonicalizeModeForStorage(mode, { rootNoteName: rootName });
		let doSectionChanged = (arguments.length < 4) ? true : arguments[3];
		if (doSectionChanged){
			sectionChanged();
		}
	}

	export function rangeNamedNoteSlide(element_id, value) {  //called when someone drags the slider--fires javascript onChange from html.
		//console.log("rangeSlide:"+element_id+" value: "+value);
		setNamedNoteOpacity_inner(element_id, value);
	}

	export function setNamedNoteOpacity_inner(element_id, newValue){
		getSong().namedNoteOpacity = newValue;
		//console.log("setNamedNoteOpacity_inner element_id:"+element_id+" value: "+newValue);
		clearAll();
		replay();
		showHighlightsForBeat(getSong().getBeat());  // clearAll() removed the current beat's recorded notes; put them back.
		updateSectionsStatus();
	}

	export function getNamedNoteOpacity(){
		return $("#rangeNamedNoteOpacity").val();
	}

	export function setNamedNoteOpacity(newValue){
		$("#rangeNamedNoteOpacity").val(newValue);
		setNamedNoteOpacity_inner(null, newValue);
	}

	//======== SingleNote opacity ==========

	export function getSingleNoteOpacity(){
		return $("#rangeSingleNoteOpacity").val();
	}

	export function setSingleNoteOpacity(newValue){
		$("#rangeSingleNoteOpacity").val(newValue);
		setSingleNoteOpacity_inner(null, newValue);
	}

	export function setSingleNoteOpacity_inner(element_id, newValue){
		getSong().singleNoteOpacity = newValue;
		clearAll();
		replay();
		showHighlightsForBeat(getSong().getBeat());
		updateSectionsStatus();
	}

	export function rangeSingleNoteOpacitySlide(element_id, value) {
		setSingleNoteOpacity_inner(element_id, value);
	}

	//======== TinyNote opacity ==========

	export function getTinyNoteOpacity(){
		return $("#rangeTinyNoteOpacity").val();
	}

	export function setTinyNoteOpacity(newValue){
		$("#rangeTinyNoteOpacity").val(newValue);
		setTinyNoteOpacity_inner(null, newValue);
	}

	export function setTinyNoteOpacity_inner(element_id, newValue){
		getSong().tinyNoteOpacity = newValue;
		clearAll();
		replay();
		showHighlightsForBeat(getSong().getBeat());
		updateSectionsStatus();
	}

	export function rangeTinyNoteOpacitySlide(element_id, value) {
		setTinyNoteOpacity_inner(element_id, value);
	}

	//==============  Other functions that set CSS vars but not in Themes (or themeFunctions.js) =====================


	//This is a Closure state machine
	export const cycleThruNutWidths = (() => {
		let gNutSizeState = -1; 
		const arr = ["0", "30px", "60px", "100px", "140px", "220px", "340px", "800px"];
		return function(direction) {
			let newValue = "200px";
			let show = true;
			if (gNutSizeState === -1) {
				gNutSizeState = arr.length - 1;
			}
			gNutSizeState = (gNutSizeState + 1) % arr.length;
			if (gNutSizeState === 0) {
				newValue = "0";
				show = false;
				$('.nut, .nutR, .diamondRowSupernut').hide();
			} else {
				newValue = arr[gNutSizeState];
			}
			setOneCssVar("--nut-width", newValue);
			// .diamondRowSupernut must be hidden/shown together with the note-row nut cells
			// (.nut / .nutR): it's a separate <td> sharing the same table column, has no
			// width of its own (relies on that column's width being driven by the note-row
			// nut cell), and previously wasn't touched here at all -- so hiding just the note
			// nut cells left this cell visible with only its tiny "&nbsp;"/diamond content to
			// size the column, shifting every diamond fret marker over by one column. Likewise
			// .nutR (reverse-tuning nut cells) was never hidden here either.
			if (show) $('.nut, .nutR, .diamondRowSupernut').show();
		};
	})();



	//=============== Misc functions under development  ===========================================

	export function updateFontLabel(){
			$('#lblUIFontSize').html(""+getFontSize()).show();
			$('#lblCellFontSize').html(""+getNoteFontSize()).show();
	}



	export function refreshShowAllNoteNames(){
		let isChecked = $("#cbShowAllNoteNames").prop("checked");
		showAllNoteNames(isChecked);
	}

	export function toggleShowAllNoteNames(){
		let isChecked = $("#cbShowAllNoteNames").prop("checked");
		console.log("toggleShowAllNoteNames isChecked: "+isChecked);
		showAllNoteNames(!isChecked);
	}

	export function showAllNoteNames(show){
		console.log("showAllNoteNames: "+show);
		$("#cbShowAllNoteNames").prop("checked", !!show);
		$('#btnShowAllNoteNames')
			.toggleClass("BtnPunchedIn", !!show)
			.toggleClass("BtnPunchedOut", !show);
		$('body').toggleClass('ShowAllNoteNames', !!show);
	}

	/** Sprint 149: hides the baseline Nut labels via a body class (CSS only, see infinite-neck.css).
	 *  Unlike the HIDE Named/Single/Tiny/Fingering checkboxes this does not touch Palette::Keep or replay(). */
	export function hideNutNames(hide){
		$("#cbHideNutNames").prop("checked", !!hide);
		$('body').toggleClass('HideNutNames', !!hide);
	}

	export function getVisibleTablesSelect() {
		const tableIds = getSong().getVisibleTunings();
		const prefix = Constants.TABLE_ID_PREFIX;
		let html = '<select id="fillVisibleTablesSelect">';
		tableIds.forEach(tableId => {
			// Remove the prefix from the tableId for display
			let displayText = tableId.startsWith(prefix) ? tableId.slice(prefix.length) : tableId;
			html += `<option value="${tableId}">${displayText}</option>`;
		});
		html += '</select>';
		return html;
	}


	export function automateDisplay(){

	}

	//=========================================================================

	export function displayOptionsToControls(options, skipRepaint){
		// Sprint 148 it4: `options` is SPARSE (the resolver's 'apply' result): a key that is absent leaves
		// its control alone.  Never assume a key is present.
		const has = (key) => options[key] !== undefined;
		const setSelect = (selector, key) => { if (has(key)) { $(selector).val(String(options[key])); } };
		const sizesObj = options.NoteDisplaySizes || {};
		const naturalFontScaling = options.naturalFontScaling;

		if (getSong().allowThemeAutomation && !isPrintLayoutActive()){
			let sectionTheme = options.sectionTheme;
			if (sectionTheme){
				$('#selThemes').val(sectionTheme).trigger('change');
			}

		}
		if (getSong().presentationMode){
			if (sizesObj.width != null){
				$("#dropDownCellWidth").val(String(sizesObj.width));
			}
			if (sizesObj.height != null){
				$("#dropDownCellHeight").val(String(sizesObj.height));
			}
			if (sizesObj.NoteFontSize){
				setNoteFontSize(sizesObj.NoteFontSize);
			}
		}

		if (has('hideNutNames')){
			hideNutNames(options.hideNutNames);
		}

		if (has('showAllNoteNames')){
			if (options.showAllNoteNames){
				$("#cbShowAllNoteNames").prop("checked", true);
				$('#btnShowAllNoteNames').addClass("BtnPunchedIn").removeClass("BtnPunchedOut");
			} else {
				$("#cbShowAllNoteNames").prop("checked", false);
				$('#btnShowAllNoteNames').addClass("BtnPunchedOut").removeClass("BtnPunchedIn");
			}
			showAllNoteNames(options.showAllNoteNames);
		}

		if (has('showCellNotes')){
			$("#cbShowCellNotes").prop("checked", options.showCellNotes);
		}
		if (has('showCellNotes') || has('useCenterForRightFunction')){
			if ($("#cbShowCellNotes").prop("checked")){
				if (has('useCenterForRightFunction')){
					$("#cbCenterForRightFunction").prop("checked", options.useCenterForRightFunction);
				}
			} else {
				$("#cbCenterForRightFunction").prop("checked", false);  //otherwise unchecked.
			}
		}

		if (has('cellIsFunction')){
			if (options.cellIsFunction){
				$('input[name=rbnFunctionNotename][value=showFunction]').prop('checked', true);
			} else {
				$('input[name=rbnFunctionNotename][value=showNotename]').prop('checked', true);
			}
		}

	    if (has('showSubscriptFunctions')){ $("#cbShowSubscriptFunctions").prop("checked", options.showSubscriptFunctions); }
	    if (has('showMidiNum')){ $("#cbMidiNum").prop("checked", options.showMidiNum); }

	 	if (has('naturalFretWidths')){ $("#cbNaturalFretWidths").prop("checked", options.naturalFretWidths); }

		const hideKeys = [['hideNamedNotes', '#cbHideNamedNotes'], ['hideTinyNotes', '#cbHideTinyNotes'],
		                 ['hideSingleNotes', '#cbHideSingleNotes'], ['hideFingering', '#cbHideFingering']];
		if (hideKeys.some(([key]) => has(key))){
			hideKeys.forEach(([key, selector]) => { if (has(key)){ $(selector).prop("checked", options[key]); } });
			if (hideKeys.some(([, selector]) => $(selector).prop("checked"))){
				turnOnKeep();
				$("#lblHideWarning").show();
			} else {
				$("#lblHideWarning").hide();
				turnOffKeep();
			}
			PalettePresentation.refreshPaletteHidingStatus();
		}

		if (has('namedNoteOpacity')){
			getSong().namedNoteOpacity = options.namedNoteOpacity;
			$("#rangeNamedNoteOpacity").val(options.namedNoteOpacity);
		}
		if (has('singleNoteOpacity')){
			getSong().singleNoteOpacity = options.singleNoteOpacity;
			$("#rangeSingleNoteOpacity").val(options.singleNoteOpacity);
		}
		if (has('tinyNoteOpacity')){
			getSong().tinyNoteOpacity = options.tinyNoteOpacity;
			$("#rangeTinyNoteOpacity").val(options.tinyNoteOpacity);
		}

		// Sprint 148 it3: Sections store the set's id; FunctionSymbolsBuilder works with no widget mounted
		// (appInit applies DisplayOptions before the template loads) and falls back to the default set.
		if (options.functionSymbols != null){
			FunctionSymbolsBuilder.applyFunctionSymbols(options.functionSymbols, { skipRepaint: true });
		}


		var currentColorDict = options.currentColorDict;
		if (currentColorDict){
			// Sprint 150: a Section stores a Look name, a recipe ("Fingerings+mine") or a legacy sheet name.
			// Applying it sets the ticked set absolutely; it does not touch the stylesheet editor or name field.
			applyColorLook(currentColorDict);
		}

		// Only force these two checkboxes when the caller's options object actually specifies
		// them (i.e. came from a real, stored section.displayOptions) -- see syncSectionUi(),
		// which now omits these keys entirely when falling back to the synthetic navigation
		// default, so the user's current toggle survives Section boundaries/looping untouched.
		if (has('autoColorHighlight')){
			PalettePresentation.setAutomaticColorHighlightUi(options.autoColorHighlight);
		}
		if (has('autoColor')){
			PalettePresentation.setAutomaticColorUi(options.autoColor);
		}

		//ignore #cbPresentationMode because it is Song-scope, not Section-scope.
		if (naturalFontScaling != null){
			$("#selNaturalFontScaling").val(String(naturalFontScaling));
		}
		setSelect("#selPianoHeightScaleFactor", 'pianoHeightScaleFactor');
		setSelect("#selPianoWidthScaleFactor", 'pianoWidthScaleFactor');
		setSelect("#selPianoWhiteToBlackWidthRatio", 'pianoWhiteToBlackWidthRatio');
		setSelect("#selPianoFingeringHPosition", 'pianoFingeringHPosition');
		if (has('showLooperLightBeats')){ $("#cbShowLooperLightBeats").prop("checked", !!options.showLooperLightBeats); }
		setSelect("#selNoteFont", 'noteFont');
		setSelect("#selLeftSubscriptFontSize", 'leftSubscriptFontSize');
		setSelect("#selRightSubscriptFontSize", 'rightSubscriptFontSize');
		setSelect("#selMidiFontSize", 'midiFontSize');
		setSelect("#selFingeringFontSize", 'fingeringFontSize');
		setSelect("#selFingeringPosition", 'fingeringPosition');
		setSelect("#selTinyNoteFontSize", 'tinyNoteFontSize');
		setSelect("#selTinyNoteMaxHeight", 'tinyNoteMaxHeight');
		setSelect("#selTinyNoteVPosition", 'tinyNoteVPosition');
		setSelect("#selTinyNoteWidth", 'tinyNoteWidth');
		setSelect("#selTinyNoteHPosition", 'tinyNoteHPosition');
		setSelect("#selTinyNoteRadius", 'tinyNoteRadius');
		
		setOneCssVar("--td-note-font-family",  $("#selNoteFont").val());
		setOneCssVar("--left-subscript-font-size", $("#selLeftSubscriptFontSize").val());
		setOneCssVar("--right-subscript-font-size", $("#selRightSubscriptFontSize").val());
		setOneCssVar("--tiny-note-max-height", $("#selTinyNoteMaxHeight").val());
		setOneCssVar("--tiny-note-vposition",  $("#selTinyNoteVPosition").val());
		setOneCssVar("--tiny-note-width",      $("#selTinyNoteWidth").val());
		setOneCssVar("--tiny-note-max-width",  $("#selTinyNoteMaxWidth").val());
		setOneCssVar("--tiny-note-hposition",  $("#selTinyNoteHPosition").val());
		setOneCssVar("--tiny-note-radius",     $("#selTinyNoteRadius").val());
		setOneCssVar("--tiny-note-font-size",  $("#selTinyNoteFontSize").val());
		setOneCssVar("--midi-font-size",       $("#selMidiFontSize").val());
		setOneCssVar("--fingering-font-size",  $("#selFingeringFontSize").val());
		setOneCssVar("--fingering-position",   $("#selFingeringPosition").val());
		setOneCssVar("--piano-fingering-hposition", $("#selPianoFingeringHPosition").val());
		updateDisplayOptionsReadonlyValues();
		if (!skipRepaint){
			fullRepaint();
		}
	}

	export function controlsToDisplayOptions(){
		var options = {};
		options.autoColorHighlight = $("#cbAutomaticColorHighlight").prop("checked");
		options.autoColor = $("#cbAutomaticColor").prop("checked");
		options.showCellNotes = $("#cbShowCellNotes").prop("checked");
	    options.showSubscriptFunctions = $("#cbShowSubscriptFunctions").prop("checked");
	    options.cellIsFunction = ($('input[name="rbnFunctionNotename"]:checked').val() == "showFunction");
	    options.showMidiNum = $("#cbMidiNum").prop("checked");
		options.useCenterForRightFunction = $("#cbCenterForRightFunction").prop("checked");
		options.naturalFretWidths = $("#cbNaturalFretWidths").prop("checked");

		options.hideNamedNotes = $("#cbHideNamedNotes").prop("checked");
		options.hideTinyNotes = $("#cbHideTinyNotes").prop("checked");
		options.hideSingleNotes = $("#cbHideSingleNotes").prop("checked");
		options.hideFingering = $("#cbHideFingering").prop("checked");
		options.hideNutNames = $("#cbHideNutNames").prop("checked");

		options.showAllNoteNames = $("#cbShowAllNoteNames").prop("checked");

		options.namedNoteOpacity = getNamedNoteOpacity();
		options.singleNoteOpacity = getSingleNoteOpacity();
		options.tinyNoteOpacity = getTinyNoteOpacity();

		options.currentColorDict = getSong().currentColorDict;
		options.NoteDisplaySizes =  {
										"caption": parseInt($("#dropDownCellWidth").val()) + 'x' + parseInt($("#dropDownCellHeight").val()) + ':' + getNoteFontSize(),
			                        	"width":$("#dropDownCellWidth").val(),
										"height":$("#dropDownCellHeight").val(),
										"NoteFontSize":getNoteFontSize()
									};
		options.functionSymbols = FunctionSymbolsBuilder.getCurrentID();
		options.naturalFontScaling = $("#selNaturalFontScaling").val();
		options.pianoHeightScaleFactor = $("#selPianoHeightScaleFactor").val();
		options.pianoWidthScaleFactor = $("#selPianoWidthScaleFactor").val();
		options.pianoWhiteToBlackWidthRatio = $("#selPianoWhiteToBlackWidthRatio").val();
		options.pianoFingeringHPosition = $("#selPianoFingeringHPosition").val();
		options.showLooperLightBeats = $("#cbShowLooperLightBeats").prop("checked");
		options.noteFont = $("#selNoteFont").val();
		options.leftSubscriptFontSize = $("#selLeftSubscriptFontSize").val();
		options.rightSubscriptFontSize = $("#selRightSubscriptFontSize").val();
		options.midiFontSize = $("#selMidiFontSize").val();
		options.fingeringFontSize = $("#selFingeringFontSize").val();
		options.fingeringPosition = $("#selFingeringPosition").val();
		options.tinyNoteFontSize = $("#selTinyNoteFontSize").val();
		options.tinyNoteMaxHeight = $("#selTinyNoteMaxHeight").val();
		options.tinyNoteVPosition = $("#selTinyNoteVPosition").val();
		options.tinyNoteWidth = $("#selTinyNoteWidth").val();
		options.tinyNoteHPosition = $("#selTinyNoteHPosition").val();
		options.tinyNoteRadius = $("#selTinyNoteRadius").val();
		
		//This is for storing theme, but only if allowThemeAutomation is in effect:
		if (getSong().allowThemeAutomation){
			options.sectionTheme = PrintLayoutController.getThemeToSave() ?? $('#selThemes').val();
		}

		//Ignore #cbPresentationMode because it really is Song-scope and not per Section.
		return options;
	}

	//================================================================

	export function installBtnHamburgerClicks(){
		const eventNamespace = '.installBtnHamburgerClicks';

		$(".showsubcaption")
			.off(`click${eventNamespace}`)
			.on(`click${eventNamespace}`, function() {
			$(".subcaption").toggle();
		});
		$(".showCaptionRowButtons")
			.off(`click${eventNamespace}`)
			.on(`click${eventNamespace}`, function() {
			$(".captionRowNoteCell").toggle();
			$(".captionRowButtons").toggle();
		});
		$(".showcolordict")
			.off(`click${eventNamespace}`)
			.on(`click${eventNamespace}`, function() {
			var $dicts = $(".currentColorDict");
			if (!$dicts.is(":visible")) {
				// If not visible, show them and ensure largeColorDict is removed
				$dicts.removeClass("largeColorDict").toggle();
			} else if (!$dicts.hasClass("largeColorDict")) {
				// If visible and not large, add large
				$dicts.addClass("largeColorDict");
			} else {
				// If visible and large, remove large and hide
				$dicts.removeClass("largeColorDict").hide();
			}
		});
		$(".toggleCaptionLooperLayout")
			.off(`click${eventNamespace}`)
			.on(`click${eventNamespace}`, function() {
				getSong().getLayout().toggleCaptionLooperLayout();
		});
		$(".showLeftCaption")
			.off(`click${eventNamespace}`)
			.on(`click${eventNamespace}`, function() {
				let tableID = $(this).data('tableid');
				let CaptionLeft = $('#'+tableID+'_leftRailCaptionHost').toggle().css('display') !== 'none';
				getSong().setNoteTablesLayoutOption(tableID, "CaptionLeft", CaptionLeft);
		});
		$(".swapToolTopCaption")
			.off(`click${eventNamespace}`)
			.on(`click${eventNamespace}`, function() {
				let tableID = $(this).data('tableid');
				let TopToolCaption = $('#'+tableID+'_TopToolCaptionHost').toggle().css('display') !== 'none';
				//We also have a div that has to be toggled:
				$('#'+tableID+'_TopToolCaptionHost_Div').toggle(TopToolCaption).css('display') !== 'none';
				// Then make the inline one be the opposite:
				let InlineToolCaption = $('#'+tableID+'_InlineToolCaptionHost').toggle(!TopToolCaption).css('display') !== 'none';
				getSong().setNoteTablesLayoutOption(tableID, "TopToolCaption", TopToolCaption);
		});
		$(".clearFloatRectRecordButton")
			.off(`click${eventNamespace}`)
			.on(`click${eventNamespace}`, function() {
				let tableID = $(this).data('tableid');
				let entry = getSong().noteTablesLayout.find((one) => one.tableID === tableID);
				if (entry?.anchorage?.floatRect){
					entry.anchorage.floatRect = {};
				}
		});
		$(".showLeftSectionStatus")
			.off(`click${eventNamespace}`)
			.on(`click${eventNamespace}`, function() {
				let tableID = $(this).data('tableid');
				let SectionStatusLeft = $('#'+tableID+'_leftRailSectionStatusHost').toggle().css('display') !== 'none';
				getSong().setNoteTablesLayoutOption(tableID, "SectionStatusLeft", SectionStatusLeft);
		});
		$(".showTuningDetails")
			.off(`click${eventNamespace}`)
			.on(`click${eventNamespace}`, function() {
			$(".spanTuningDetails").toggle();
		});
		$(".showNoteDetails")
			.off(`click${eventNamespace}`)
			.on(`click${eventNamespace}`, function() {
			$(".spanNoteDetails").toggle();
		});
		$(".showTonalDetails")
			.off(`click${eventNamespace}`)
			.on(`click${eventNamespace}`, function() {
			$(".spanTonalDetails").toggle();
		});

		//This should become an id not a class, when the button just affect one instrument.  For now, it shows all wirings.
		$(".showWiringButton")
			.off(`click${eventNamespace}`)
			.on(`click${eventNamespace}`, function() {
			toggleWiringOpenState();
		});

		// Tool tables: toggle freeze/unfreeze of the current View DisplayOptions (colors,
		// opacities, fonts, etc.) into noteTablesLayout[].ToolDisplayOptions. Button reads
		// "F" (Freeze) when no ToolDisplayOptions exists yet, or "U" (Unfreeze) once it does --
		// mirroring how the Save Display Options button reflects section.displayOptions state.
		// Deliberately does NOT touch rootID/rootIDLead/sharps/noteNamesFuncArr: Tool tables
		// must keep following the live current Section for those so the same fixed set of
		// NamedNotes keeps recoloring/relabeling correctly as the song moves between Sections/keys.
		$(".toolDisplayOptionsToggleButton")
			.off(`click${eventNamespace}`)
			.on(`click${eventNamespace}`, function() {
			let tableID = $(this).data('tableid');
			const song = getSong();
			const existingEntry = song.getNoteTablesLayout().find((one) => one.tableID === tableID);
			if (existingEntry && existingEntry.ToolDisplayOptions) {
				song.clearToolDisplayOptions(tableID);
			} else {
				song.setToolDisplayOptions(tableID, controlsToDisplayOptions());
			}
			const updatedEntry = song.getNoteTablesLayout().find((one) => one.tableID === tableID);
			updateToolDisplayOptionsToggleButton(tableID, updatedEntry);
			resetNoteNames();
		});

	}

	function updateToolDisplayOptionsToggleButton(tableID, entry){
		const button = $(`.toolDisplayOptionsToggleButton[data-tableid="${tableID}"]`);
		if (button.length === 0) {
			return;
		}
		if (entry && entry.ToolDisplayOptions) {
			button.text('UF').attr('title', "Unfreeze DisplayOptions");
		} else {
			button.text('Fr').attr('title', 'Freeze DisplayOptions');
		}
	}

	export function setUIFromNoteTablesLayoutOptions(){
		const song = getSong();
		if (!song) {
			return;
		}

		const layout = typeof song.getNoteTablesLayout === 'function'
			? song.getNoteTablesLayout()
			: (Array.isArray(song.noteTablesLayout) ? song.noteTablesLayout : []);

		layout.forEach((entry) => {
			const tableID = `${entry?.tableID || ''}`.trim();
			if (!tableID) {
				return;
			}

			const sectionStatusLeft = entry?.SectionStatusLeft === true;
			const captionLeft = entry?.CaptionLeft === true;
			const TopToolCaption = entry?.TopToolCaption === true;

			$(`#${tableID}_leftRailSectionStatusHost`).toggle(sectionStatusLeft);
			$(`#${tableID}_leftRailCaptionHost`).toggle(captionLeft);

			$(`#${tableID}_TopToolCaptionHost`).toggle(TopToolCaption);
			//We also have a div that has to be toggled:
			$('#'+tableID+'_TopToolCaptionHost_Div').toggle(TopToolCaption);
			// Then make the inline one be the opposite:
			$('#'+tableID+'_InlineToolCaptionHost').toggle(!TopToolCaption);

			updateToolDisplayOptionsToggleButton(tableID, entry);
		});
	}

	function applyLoopSectionsUi(active){
        const song = getSong();
        const sectionCount = song && typeof song.getSections === 'function' ? song.getSections().length : 0;
        const caption = getLoopCaptionModel({
            looping: active,
            random: !!(song && song.randomLoop),
            includeInLoopingSectionIndexes: isTutorialSong(song) ? (tutorialRuntimeState.includeInLoopingSectionIndexes || []) : [],
            sectionCount
        });
        $('#btnLoopSections').html(caption).toggleClass('ButtonOn', active);
        $('.classLoopSections').html(caption).toggleClass('ButtonOn', active);
		updateLoopSubsetIndicator();
		EventBus.trigger('Widget:SectionStatus:loopChanged', {
			isLoopActive: active
		});
    }

    function applyLoopBeatsUi(active){
        $('#btnLoopBeats').toggleClass('ButtonOn', active);
        $('.classLoopBeats').toggleClass('ButtonOn', active);
		updateLoopSubsetIndicator();
		EventBus.trigger('Widget:SectionStatus:loopChanged', {
			isLoopActive: active
		});
    }

	export function toggleAutoColorCheckbox(){
		var cbac = $("#cbAutomaticColor");
		PalettePresentation.setAutomaticColorUi(!cbac.prop("checked"));
		$("#cbAutomaticColor").trigger("change");
		resetNoteNames();
	}
	export function turnOffAutoColorCheckbox(){
		PalettePresentation.setAutomaticColorUi(false);
		$("#cbAutomaticColor").trigger("change");
		resetNoteNames();
	}

	//====== Sprint 148 it4: DisplayOptions matrix commands (SaveDiff, SaveAll, Clear, cell clear, gates, undo) ======
	// The rules live in templates/display-options/ (pure modules, Jest-tested); these functions only
	// plan, apply, then refresh the UI and report.

	function currentSectionIndex(){
		return getSong().getSections().indexOf(getCurrentSection());
	}

	/** options.quiet (Sprint 148 it5, the interactive Matrix): still logs to the UserLog, but does not open Messages
	 *  (which scrolls the page and hides the command line); the caller shows result.report itself.
	 *  options.keepDirty: leave the SAVE Diff "dirty" baseline alone, so unsaved live edits keep their magenta highlight. */
	function finishDisplayOptionsModelChange(result, options = {}){
		if (result.changed){
			showHideDisplayOptionsPresent();
			if (options.keepDirty){
				reconcileDisplayOptionsDirtyBaseline();
				refreshDisplayOptionsSaveActionRequired();
			} else {
				captureDisplayOptionsDirtyBaseline();
			}
			ThemesBuilder.renderThemeMatrix();  //Theme Matrix's "default" column reflects this Section's sectionTheme.
			FunctionSymbolsBuilder.refresh();   //usage count of a User Function Symbols set may have changed.
			EventBus.trigger('DisplayOptionsModel:changed', { report: result.report });
		} else if (options.reconcileDirty){
			// SaveDiff with nothing to write: the model already matches those controls, so they are not "unsaved".
			reconcileDisplayOptionsDirtyBaseline();
			refreshDisplayOptionsSaveActionRequired();
		}
		const html = escapeHtml(result.report);
		UserLog.addToUserLog('DisplayOptions', html);
		if (!options.quiet && isDisplayOptionsShowMessages()){
			Messages.showMessages(html);
		}
		return result;
	}

	/** Sprint 148 it7: the single source of truth is the #cbShowDisplayOptionsShowMessages checkbox on the View page.
	 *  Checked: Display Options results (SAVE Diff, CLEAR, Save All, Undo...) also open Messages.  Unchecked: UserLog only. */
	export function isDisplayOptionsShowMessages(){
		return $('#cbShowDisplayOptionsShowMessages').prop('checked') === true;
	}

	/** /vpms: flips the checkbox (the source of truth) and returns the new state. */
	export function toggleDisplayOptionsShowMessages(){
		const checkbox = $('#cbShowDisplayOptionsShowMessages');
		const next = !checkbox.prop('checked');
		checkbox.prop('checked', next).trigger('change');
		return next;
	}

	/** Parses a 1-based "Section number" typed in the command line into a 0-based index. */
	function sectionIndexFromNumberText(text){
		const number = parseInt(`${text ?? ''}`.trim(), 10);
		const idx = number - 1;
		if (!Number.isInteger(number) || idx < 0 || idx >= getSong().getSections().length){
			throw new Error(`no Section "${text}" (1..${getSong().getSections().length})`);
		}
		return idx;
	}

	function runDisplayOptionsCommand(fn, finishOptions = {}){
		try {
			return finishDisplayOptionsModelChange(fn(), finishOptions);
		} catch (e) {
			return finishDisplayOptionsModelChange({ changed: false, report: `DisplayOptions: ${e.message}` }, finishOptions);
		}
	}

	/** Sprint 148 it5: applies a plan from the interactive Matrix.  Quiet (no Messages panel); the dirty highlight is kept. */
	export function runDisplayOptionsPlan(plan, { quiet = true } = {}) {
		return runDisplayOptionsCommand(() => applyPlan(getSong(), plan), { quiet, keepDirty: true });
	}

	/** Sprint 148 it6: "Current to Song-DEFAULTS" -- mirrors the Current Section's STORED cells (not the live controls)
	 *  into song.displayOptionsDefault.  Overrides all gates; the Undo slot is untouched.  Copies the model only, so the
	 *  controls and their dirty highlight stay as they are. */
	export function handleBtnCurrentSectionToSongDisplayOptions(options) {
		return runDisplayOptionsCommand(() => {
			const song = getSong();
			return applyPlan(song, planCurrentToSongDefaults(song, currentSectionIndex()));
		}, { quiet: options?.quiet !== false, keepDirty: true });
	}

	/** Sprint 148 it6: "Clear Song-DEFAULTS" -- empties song.displayOptionsDefault (gates and Undo slot untouched). */
	export function handleBtnClearSongDisplayOptions(options) {
		return runDisplayOptionsCommand(() => applyPlan(getSong(), planClearSongDefaults(getSong())),
			{ quiet: options?.quiet !== false, keepDirty: true });
	}

	/** SAVE Diff: writes only the cells whose control value differs from what this Section inherits.
	 *  Pass { quiet: true } from the Matrix to skip the Messages panel. */
	export function handleBtnSaveDiff(options) {
		return runDisplayOptionsCommand(() => {
			const song = getSong();
			return applyPlan(song, planSaveDiff(song, currentSectionIndex(), controlsToDisplayOptions(), displayOptionsDirtyBaseline));
		}, { quiet: options?.quiet === true, reconcileDirty: true });
	}

	/** Save All: writes every writable cell from the controls to this Section. */
	export function handleBtnSaveAll(options) {
		return runDisplayOptionsCommand(() => {
			const song = getSong();
			return applyPlan(song, planSaveAll(song, currentSectionIndex(), controlsToDisplayOptions()));
		}, { quiet: options?.quiet === true });
	}

	/** CLEAR: removes this Section's stored cells (a write block stops it; a read block does not). */
	export function handleBtnDeleteDisplayOptions() {
		return runDisplayOptionsCommand(() => {
			const song = getSong();
			return applyPlan(song, planClear(song, currentSectionIndex()));
		});
	}

	/** /vpm c : clear one cell.  sectionNumberText is 1-based. */
	export function clearDisplayOptionsCell(sectionNumberText, key) {
		return runDisplayOptionsCommand(() => {
			const song = getSong();
			return applyPlan(song, planClearCell(song, sectionIndexFromNumberText(sectionNumberText), `${key ?? ''}`.trim()));
		});
	}

	/** /vpm g : scope 'column' (key), 'row' (Section number), 'cell' (Section number + key).
	 *  valueText: read-blocked | write-blocked | blocked (default). */
	export function setDisplayOptionsGate({ scope, sectionNumberText = null, key = null, valueText = '', on = true }) {
		return runDisplayOptionsCommand(() => {
			const direction = parseGateDirection(valueText);
			if (!direction){
				throw new Error(`unknown gate value "${valueText}" (use read-blocked, write-blocked or blocked)`);
			}
			const trimmedKey = key == null ? null : `${key}`.trim();
			if (trimmedKey !== null && !isDisplayOptionKey(trimmedKey)){
				throw new Error(`unknown DisplayOptions key "${trimmedKey}"`);
			}
			const song = getSong();
			const sectionIndex = scope === 'column' ? null : sectionIndexFromNumberText(sectionNumberText);
			return applyPlan(song, planGate(song, { scope, sectionIndex, key: trimmedKey, direction, on }));
		});
	}

	/** One level of undo for the last Save/Clear/gate command (covers gate edits).
	 *  Pass { quiet: true } from the Matrix to skip the Messages panel. */
	export function undoDisplayOptionsOp(options) {
		const result = canUndoDisplayOptionsOp(getSong())
			? undoLastDisplayOptionsOp(getSong())
			: { changed: false, report: 'nothing to undo' };
		return finishDisplayOptionsModelChange(result, { quiet: options?.quiet === true, keepDirty: options?.quiet === true });
	}

	/** Sprint 148 it5 (/vpmo): opens the interactive Matrix, bringing the View page up if the Matrix is not floating. */
	export function showDisplayOptionsMatrix() {
		if (!DisplayOptionsMatrixBuilder.isFloating() && !$('#divViewControls').is(':visible')) {
			showOneMenu('#divViewControls', true);
		}
		DisplayOptionsMatrixBuilder.setOpen(true);
	}

	/** Sprint 146 (table-themes): saves the Theme page's current control values as tableID's
	 *  Theme on the current Section (mirrors handleBtnControlsToDisplayOptions() exactly, just
	 *  scoped to one table via getSong().setTableTheme() instead of the whole Section). */
	export function handleBtnControlsToTableTheme(tableID) {
		var themeObject = controlsToTheme();
		getSong().setTableTheme(tableID, themeObject);
		refreshTableThemeDisplay(tableID);
		return themeObject;
	}

	/** Removes tableID's saved Theme from the CURRENT Section only (mirrors
	 *  handleBtnDeleteDisplayOptions()). Earlier Sections' saved Themes for this table, if any,
	 *  are untouched -- see Song.getStoredTableThemeInEffect(). */
	export function handleBtnDeleteTableTheme(tableID) {
		getSong().clearTableTheme(tableID);
		refreshTableThemeDisplay(tableID);
	}

	/** Sprint 146 Iteration 2 (146-it2-design.md point 3, revised per user feedback): writes the
	 *  Theme page's CURRENT control values (same as handleBtnControlsToTableTheme(), via
	 *  controlsToTheme()) onto destTableID's Theme at destSectionIndex -- an arbitrary Table+
	 *  Section, not necessarily the one #selThemeTable/the current Section point at. Despite the
	 *  "Copy" name/button label, this is always a fresh write (never reads any existing stored
	 *  Theme) -- the "copy" framing is just the convenience of having arrived at these control
	 *  values by first selecting a source Section+Table (or leaving "default" selected, which
	 *  works identically since controlsToTheme() only reads the DOM controls, not #selThemeTable).
	 *  Only refreshes the live display if destSectionIndex IS the current Section (writing to a
	 *  different Section doesn't change what's on-screen). */
	export function handleBtnCopyThemeToSection(destTableID, destSectionIndex) {
		var themeObject = controlsToTheme();
		const copied = getSong().setTableThemeAtSection(destTableID, destSectionIndex, themeObject);
		if (copied && destSectionIndex === getSectionsCurrentIndex()) {
			refreshTableThemeDisplay(destTableID);
		}
		return copied;
	}

	/** Sprint 146 Phase 5: re-resolves tableID's Theme-in-effect and re-applies it directly to
	 *  that table's live element, so Save/Clear Table Theme show up immediately without a full
	 *  reinstallAllTuningsTables() rebuild. No-op if the table isn't currently on-screen (e.g.
	 *  hidden/not installed). Applies to the instrumentBackground div (id="div"+baseID), NOT
	 *  the table.fretTable element itself -- see buildNoteTable()'s matching comment for why. */
	export function refreshTableThemeDisplay(tableID) {
		const baseID = `${tableID || ''}`.startsWith(Constants.TABLE_ID_PREFIX)
			? tableID.slice(Constants.TABLE_ID_PREFIX.length)
			: tableID;
		const instrumentBackgroundEl = document.getElementById(Constants.TABLEDIV_ID_PREFIX + baseID);
		if (!instrumentBackgroundEl) {
			return;
		}
		const themeInEffect = tableThemeInEffect(tableID);
		applyThemeToTableElement(instrumentBackgroundEl, themeInEffect);
	}

	/** The stored per-table Theme for the current Section; none in print, where the Print Layout's Theme covers every tile. */
	function tableThemeInEffect(tableID) {
		return isPrintLayoutActive() ? null : getSong().getStoredTableThemeInEffect(getCurrentSection(), tableID);
	}

	/** Sprint 146 Iteration 2 (146-it2-design.md point 5): re-applies every known table's
	 *  resolved per-table Theme on every Section change (navigation, next/prev, looping) --
	 *  called from syncSectionUi() so an Instrument's Theme correctly "rolls over" once you
	 *  cross into a Section (or loop back around) with a different stored Theme for it. */
	export function refreshAllTableThemeDisplays() {
		TuningsLibrary.getMyTunings().forEach((tuning) => {
			if (tuning && tuning.baseID) {
				refreshTableThemeDisplay(Constants.TABLE_ID_PREFIX + tuning.baseID);
			}
		});
	}

	export function toggleRandomLoop(){
		getSong().randomLoop = ! getSong().randomLoop;
		if (getSong().randomLoop){
			$('#btnRandomLoop').addClass("BtnPunchedIn").removeClass("BtnPunchedOut");
		} else {
			$('#btnRandomLoop').addClass("BtnPunchedOut").removeClass("BtnPunchedIn");
		}
		if (sectionsLooping()){
			restartLoopSections();
		}
	}
	
	export function toggleQuickMenu(){
		$('#divQuick').toggle();
	}

	export function hideQuickMenu(){
		$('#divQuick').hide();
	}

	export function showQuickMenu(){
		$('#divQuick').show();
	}

	export function runMobileCommandLine(line){
		const result = runMacroLine(line);
		updateCmdLineView();
		return result;
	}
	export function runMobilePreset(){
		TransportBuilder.hideTransport();
		$('#divQuick').show();
		$('.MainMenuTabBtn').addClass('BigMobileBtn');
		$('#divQuick .MenuButton').addClass('BigMobileBtn');
		ChromeFullscreen();
		applyScalingPrefs(false);
		runMacroLine("/vhwi");
		hideAllMenuDivs();
	}

	export function runDesktopPreset(){
		$('#divQuick').hide();
		$('.MainMenuTabBtn').removeClass('BigMobileBtn');
		$('#divQuick .MenuButton').removeClass('BigMobileBtn');
		hideAllMenuDivs();
	}


	//==================== 4) UI event binding and control wiring =============

	function showChartTab(which) {
		var showNotesTab = which === "Notes";
		var showSummaryTab = which === "Summary";
		var showInputTab = which === "Input";
		var showDetailsTab = which === "Details";
		var showOptionsTab = which === "Options";
		var showChartOnlyTab = which === "Chart";
		var showLineTab = which === "Line";
		
		$('#divChartSummaryTab').toggle(showSummaryTab);
		$('#divChartInputTab').toggle(showInputTab);
		$('#divChartNotesTab').toggle(showNotesTab);
		$('#divChartDetailsTab').toggle(showDetailsTab);
		$('#divChartOptionsTab').toggle(showOptionsTab);
		$('#divChartTab').toggle(showChartOnlyTab);
		$('#divChartLineTab').toggle(showLineTab);

		$('#btnChartSummaryTab')
			.toggleClass('BtnPunchedIn', showSummaryTab)
			.toggleClass('BtnPunchedOut', !showSummaryTab);
		$('#btnChartInputTab')
			.toggleClass('BtnPunchedIn', showInputTab)
			.toggleClass('BtnPunchedOut', !showInputTab);
		$('#btnChartNotesTab')
			.toggleClass('BtnPunchedIn', showNotesTab)
			.toggleClass('BtnPunchedOut', !showNotesTab);
		$('#btnChartDetailsTab')
			.toggleClass('BtnPunchedIn', showDetailsTab)
			.toggleClass('BtnPunchedOut', !showDetailsTab);
		$('#btnChartOptionsTab')
			.toggleClass('BtnPunchedIn', showOptionsTab)
			.toggleClass('BtnPunchedOut', !showOptionsTab);
		$('#btnChartTab')
			.toggleClass('BtnPunchedIn', showChartOnlyTab)
			.toggleClass('BtnPunchedOut', !showChartOnlyTab);
		$('#btnChartLineTab')
			.toggleClass('BtnPunchedIn', showLineTab)
			.toggleClass('BtnPunchedOut', !showLineTab);	
	}

	/** The Desktop tabs: one row per tab.  Keyboard is the default when `which` matches no row. */
	const DESKTOP_TABS = [
		{ which: 'Keyboard', button: '#btnDesktopTabKeyboard', panel: '#divMobileKeyboard' },
		{ which: 'Buttons', button: '#btnDesktopTabButtons', panel: '#divDesktopButtons' },
		{ which: 'SongWidgets', button: '#btnDesktopTabSongWidgets', panel: '#divSongWidgetsTab', onLeave: () => SongWidgetsBuilder.persistSongWidgets() },
		{ which: 'MIDI', button: '#btnDesktopTabMIDI', panel: '#divMidiTab' },
		{ which: 'PrintLayout', button: '#btnDesktopTabPrintLayout', panel: '#divPrintLayoutTab', onEnter: () => PrintLayoutBuilder.refresh() }
	];

	function showDesktopTab(which) {
		const chosen = DESKTOP_TABS.some((tab) => tab.which === which) ? which : DESKTOP_TABS[0].which;
		DESKTOP_TABS.forEach((tab) => {
			const show = tab.which === chosen;
			if (!show && tab.onLeave && $(tab.panel).is(':visible')) {
				tab.onLeave();
			}
			$(tab.panel).toggle(show);
			$(tab.button)
				.toggleClass('BtnPunchedIn', show)
				.toggleClass('BtnPunchedOut', !show);
			if (show && tab.onEnter) {
				tab.onEnter();
			}
		});
	}

	export function bindDesktopEvents(){
		const eventNamespace = '.bindDesktopEvents';

		function namespaceEvents(events){
			return events
				.split(' ')
				.map((eventName) => `${eventName}${eventNamespace}`)
				.join(' ');
		}

		function bindEvent(events, selector, handler){
			const namespacedEvents = namespaceEvents(events);
			$(selector)
				.off(namespacedEvents)
				.on(namespacedEvents, handler);
		}

		function bindDisplayOptionsDirtyEvent(events, selector){
			const namespacedEvents = events
				.split(' ')
				.map((eventName) => `${eventName}${eventNamespace}.displayOptionsDirty`)
				.join(' ');
			$(selector)
				.off(namespacedEvents)
				.on(namespacedEvents, function() {
					refreshDisplayOptionsSaveActionRequired();
				});
		}

		function bindDelegatedEvent(events, selector, handler){
			const namespacedEvents = namespaceEvents(events);
			$(document)
				.off(namespacedEvents, selector)
				.on(namespacedEvents, selector, handler);
		}

		function isPlainEnterKey(e) {
			return e.key === 'Enter'
				&& !e.shiftKey
				&& !e.ctrlKey
				&& !e.altKey
				&& !e.metaKey
				&& !e.isComposing;
		}

		function commitFieldOnEnter(e) {
			if (!isPlainEnterKey(e)) {
				return;
			}
			e.preventDefault();
			this.blur();
		}

		function openChartCaptionEditor(container) {
			const jContainer = $(container);
			jContainer.find('.sectionChartCaptionDisplay, .sectionChartCaptionEditButton').prop('hidden', true);
			jContainer.find('.sectionChartCaptionEditor').prop('hidden', false);
			const textarea = jContainer.find('.sectionChartCaptionTextarea').get(0);
			if (textarea) {
				textarea.focus();
				textarea.setSelectionRange(textarea.value.length, textarea.value.length);
			}
		}
		
		// Sprint 161 it8: the Tonal bass note circle button and its shared pop-up (own document-level click/change listeners).
		installTonalBassWidget({ setOption: linkToSongChartOption });

		bindDelegatedEvent('click', '.graveyard-raise-link', function(e) {
			e.preventDefault();
			const index = toInt($(this).data('grave-index'), -1);
			if (index >= 0) {
				getSong().graveyard.raise(index);
			}
		});

		bindDelegatedEvent('click', '.graveyard-delete-link', function(e) {
			e.preventDefault();
			const index = toInt($(this).data('grave-index'), -1);
			if (index >= 0) {
				getSong().graveyard.deleteRecordByIndex(index);
				Messages.showMessages(getSong().graveyard.buildGraveyardTable());
			}
		});

		const ACTION_LINK_CONTAINERS = ['#divInfoRendered', '#divTutorialPrompt', '#lblSongWidgets', '.lblSectionCaption'];
		const ACTION_LINK_SELECTOR = ACTION_LINK_CONTAINERS
			.flatMap((container) => [`${container} a[href^="#raise="]`, `${container} a[href^="#macro="]`])
			.join(', ');
		bindDelegatedEvent('click', ACTION_LINK_SELECTOR, function(e) {
			e.preventDefault();
			const href = $(this).attr('href') || '';
			if (href) {
				if (window.history && typeof window.history.pushState === 'function') {
					window.history.pushState(null, '', href);
				}
				handleInfoActionFragment(href);
			}
		});

		bindDelegatedEvent('click', '#divInfoRendered a[href^="help.html#"], #divInfoRendered a[href^="help-plugins.html#"]', function(e) {
			e.preventDefault();
			const href = ($(this).attr('href') || '').trim();
			if (href) {
				window.open(href, 'infinitehelp');
			}
		});

		bindDelegatedEvent('click', '.graveyard-toggle-json', function(e) {
			e.preventDefault();
			const target = $(this).data('target');
			if (target) {
				const jTarget = $(target);
				jTarget.toggle();
				const deleteTarget = $(this).data('delete-target');
				if (deleteTarget) {
					$(deleteTarget).toggle(jTarget.is(':visible'));
				}
				const moreText = $(this).data('more-text');
				const lessText = $(this).data('less-text');
				if (moreText && lessText) {
					const nextText = jTarget.is(':visible') ? lessText : moreText;
					$(this).empty().append($('<u></u>').text(nextText));
				}
			}
		});

		bindDelegatedEvent('keydown', '#txtFilename, #txtBPM, #txtTutorialBPM, #txtCaption, .inputTuningID, .sectionChartBeatsPerBarInput', commitFieldOnEnter);
		bindDelegatedEvent('change', '.sectionChartBeatsPerBarInput', function() {
			const idx = toInt($(this).data('section-idx'), -1);
			if (idx >= 0) {
				linkToSectionBeatsPerBar(idx, $(this).val());
			}
		});
		bindDelegatedEvent('change', '.sectionChartPositionSelect', function() {
			const idx = toInt($(this).data('section-idx'), -1);
			if (idx >= 0) {
				linkToSectionChartPosition(idx, $(this).val());
			}
		});
		bindDelegatedEvent('change', '.sectionChartCaptionWidthSelect', function() {
			const idx = toInt($(this).data('section-idx'), -1);
			if (idx >= 0) {
				linkToSectionChartCaptionWidth(idx, $(this).val());
			}
		});
		bindDelegatedEvent('dblclick', '.sectionChartCaptionDisplay', function() {
			openChartCaptionEditor($(this).closest('.sectionChartCaptionCell'));
		});
		bindDelegatedEvent('click', '.sectionChartCaptionEditButton', function() {
			openChartCaptionEditor($(this).closest('.sectionChartCaptionCell'));
		});
		bindDelegatedEvent('click', '.sectionChartCaptionSaveButton', function() {
			const container = $(this).closest('.sectionChartCaptionCell');
			const idx = toInt(container.data('section-idx'), -1);
			if (idx >= 0) {
				linkToSectionCaption(idx, container.find('.sectionChartCaptionTextarea').val());
			}
		});
		bindDelegatedEvent('change', '.songChartOptionsCheckbox', function() {
			const optionName = $(this).data('chart-option');
			if (optionName) {
				linkToSongChartOption(optionName, $(this).prop('checked'));
			}
		});
		bindDelegatedEvent('change', '.songChartBarClassSelect', function() {
			linkToSongChartOption('barClass', $(this).val());
		});
		bindDelegatedEvent('change', '.songChartSpacingSelect', function() {
			linkToSongChartOption('chartSpacing', $(this).val());
		});
		bindDelegatedEvent('change', '.songChartFontsizeSelect', function() {
			const optionName = $(this).data('chart-option');
			if (optionName) {
				linkToSongChartOption(optionName, $(this).val());
			}
		});
		bindDelegatedEvent('change', '.songChartTonalBassModeSelect', function() {
			linkToSongChartOption('tonalBassMode', $(this).val());
		});
		bindDelegatedEvent('change blur', '.songChartHeadNamesTextarea', function() {
			const headNames = SectionPrinter.parseChartHeadNamesTextarea($(this).val());
			linkToSongChartHeadNames(headNames);
		});
		bindDelegatedEvent('change blur', '.songCustomChordsTextarea', function() {
			linkToSongCustomChords($(this).val());
		});
		bindDelegatedEvent('change blur', '.songChartGlobalCaptionTextarea', function() {
			const globalCaption = String($(this).val());
			if (globalCaption !== (getSong().chartOptions?.globalCaption ?? '')) {
				linkToSongChartOption('globalCaption', globalCaption);
			}
		});
		bindDelegatedEvent('keydown', '#txtColorSchemeName', function(e) {
			if (!isPlainEnterKey(e)) {
				return;
			}
			e.preventDefault();
			$('#btnRecordUserColors').trigger('click');
			$(this).trigger('blur');
		});

		bindDelegatedEvent('input change', '#rangeNamedNoteOpacity, #rangeSingleNoteOpacity, #rangeTinyNoteOpacity', function() {
			const id = this.id;
			const value = this.value;
			if (id === 'rangeNamedNoteOpacity') {
				rangeNamedNoteSlide(id, value);
			} else if (id === 'rangeSingleNoteOpacity') {
				rangeSingleNoteOpacitySlide(id, value);
			} else if (id === 'rangeTinyNoteOpacity') {
				rangeTinyNoteOpacitySlide(id, value);
			}
		});

		bindEvent('click', '#btnPalette', function() {
			showOneMenu("#palette");
		});
		bindEvent('click', '#btnDesktop', function() {
		    showOneMenu("#divDesktop");
		});
		//======= Chart TabGroup buttons ========
		bindEvent('click', '#btnChart', function() {
		    showOneMenu("#divChart");
		});
		bindEvent('click', '#btnChartSummaryTab', function() {
			showChartTab("Summary");
		});
		bindEvent('click', '#btnChartInputTab', function() {
			showChartTab("Input");
			getChartInputController().ensurePanel('#divChartInputTab');
			getChartInputController().focusChordField();
		});
		bindEvent('click', '#btnChartNotesTab', function() {
			showChartTab("Notes");
		});
		bindEvent('click', '#btnChartDetailsTab', function() {
			showChartTab("Details");
		});
		bindEvent('click', '#btnChartOptionsTab', function() {
			showChartTab("Options");
		});
		bindEvent('click', '#btnChartTab', function() {
			showChartTab("Chart");
		});
		bindEvent('click', '#btnChartLineTab', function() {
			showChartTab("Line");
		});
		//=========================================
		bindEvent('click', '#btnDesktopTabKeyboard', function() {
			showDesktopTab("Keyboard");
		});
		bindEvent('click', '#btnDesktopTabButtons', function() {
			showDesktopTab("Buttons");
		});
		bindEvent('click', '#btnDesktopTabSongWidgets', function() {
			showDesktopTab("SongWidgets");
		});
		bindEvent('click', '#btnDesktopTabMIDI', function() {
			showDesktopTab("MIDI");
		});
		bindEvent('click', '#btnDesktopTabPrintLayout', function() {
			showDesktopTab("PrintLayout");
		});
		//=========================================
		bindEvent('click', '#btnHelp', function() {

		});
		bindEvent('click', '#btnHamburger', function() {
		   $("#divControls").toggle();
		   hideAllMenuDivs();
		});
		bindEvent('change', '#cbPresentationMode', function(){
			getSong().presentationMode = this.checked;
			EventBus.trigger('DisplayOptionsModel:changed', { report: `presentationMode: ${this.checked}`, adapter: true });  //the Matrix's NoteDisplaySizes marks
		});
		bindEvent('change', '#cbAllowThemeAutomation', function(){
			getSong().allowThemeAutomation = this.checked;
			updateDisplayOptionsReadonlyValues();
			ThemesBuilder.renderThemeMatrix();  //Theme Matrix's "default" column only shows when this is on.
			EventBus.trigger('DisplayOptionsModel:changed', { report: `allowThemeAutomation: ${this.checked}`, adapter: true });  //the Matrix's sectionTheme marks
		});

		bindEvent('click', '#btnMessagesTab', function() {
			Messages.showMessagesTab('Messages');
		});
		bindEvent('click', '#btnJsonTreeTab', function() {
			Messages.showMessagesTab('JsonTree');
		});
		bindEvent('click', '#btnUserLog', function() {
			Messages.showMessagesTab('UserLog');
		});
		bindEvent('click', '#btnHideMessagesJsonTree', function() {
			Messages.hideMessages();
		});

		bindEvent('click', '#btnFileControls', function() {
		    showOneMenu("#divFileControls")
		});
		bindEvent('click', '#btnInfo', function() {
			let forceMode = isFloaty() ? 'float' : 'parked';
			showInfoDialog(forceMode);
		});
		bindEvent('click', '#btnTunings', function() {
			showOneMenu("#divTunings");//toggles on
			requestReloadTuningsDisplays();//sets MyTunings button to PunchedIn, so has to go last.
		});
		bindEvent('click', '#btnFillNotes', function() {
		    showOneMenu("#divFillNotes");
		});
		bindEvent('click', '#btnViewControls', function() {
		    showOneMenu("#divViewControls");
		});
		bindEvent('click', '#btnThemeControls', function() {
		    showOneMenu("#divThemeControls");
		    ThemesBuilder.updateThemeTableSelect();  //sprint 146: instrument list may have changed since last shown.
		    ThemesBuilder.updateThemeTableDestSelect();  //sprint 146 it2: same for the Copy destination picker.
		});


		// ======== BEGIN "Quick" Menu: ==========
		function linkButtonToCB(btnSelector, cbSelector){
			var btn = $(btnSelector);
			var cb = $(cbSelector);
			var wasChecked = cb.prop('checked');
			if (wasChecked){
				btn.addClass(   "BtnPunchedOut")
				   .removeClass("BtnPunchedIn");
				cb.prop('checked', false);
			} else {
				btn.addClass(   "BtnPunchedIn")
				   .removeClass("BtnPunchedOut");
				cb.prop('checked', true);
			}
		}
		bindEvent('click', '#btnShowAllNoteNames', function() {
			linkButtonToCB('#btnShowAllNoteNames', '#cbShowAllNoteNames');
			showAllNoteNames($('#cbShowAllNoteNames').prop('checked'));
		});
		bindEvent('click', '#btnRandomLoop', function() {
			toggleRandomLoop();
		});
		bindEvent('click', '#quickLoopToggle', function() {
			runActionByName('toggleLoopSections');
		});
		bindEvent('click', '#quickBeatLoopToggle', function() {
			runActionByName('toggleLoopBeats');
		});
		bindEvent('click', '#quickTransportToggle', function() {
			runActionByName('toggleTransport');
		});
		bindEvent('click', '#btnNoteV', function() {
			checkRB("#rbNotename");
			resetNoteNames();
		});
		bindEvent('click', '#btnFuncV', function() {
			checkRB("#rbFunction");
			resetNoteNames();
		});
		bindEvent('click', '#btnAutoColor,#btnAutoColor2', function() {
			toggleAutoColorCheckbox();
		});
		// ========== END "Quick" Menu ==========

		bindEvent('click', '#btnToggleTransport', function() {
			TransportBuilder.toggleTransport();
		});
		bindEvent('click', '#btnRunMobileCmdLine', function() {
			let line = $('#txtMobileCmdLine').val();
			runMobileCommandLine(line);
		});
		bindEvent('click', '#btnRunMobilePreset', function() {
			runMobilePreset();
		});
		bindEvent('click', '#btnRunDesktopPreset', function() {
			runDesktopPreset();
		});
		bindEvent('click', '#btnToggleCmdLine', function() {
			toggleCmdLine();
		});
		bindEvent('click', '#btnToggleQuick', function() {
			toggleQuickMenu();
		});

		bindEvent('click', '#btnClear', function() {
		    resetNoteNames();
		    clearAll();
		});
		bindEvent('click', '#btnDownload', function() {
		    downloadPlayedNotes();
		});
		bindEvent('click', '#btnPrevSection', function() {
			runActionByName('prevSection');
		});
		bindEvent('click', '#btnNextSection', function() {
			runActionByName('nextSection');
		});
		bindEvent('click', '#btnFirstSection', function() {
			runActionByName('firstSection');
		});
		bindEvent('click', '#btnLastSection', function() {
			runActionByName('lastSection');
		});

		bindEvent('click', '#btnLoopSections', function() {
		    runActionByName('toggleLoopSections');
		});
		bindEvent('click', '#btnLoopBeats', function() {
		    runActionByName('toggleLoopBeats');
		});
		bindEvent('click', '#btnEditSection', function() {
			toggleSectionDrawer();
		});


		bindEvent('click', '#cbShowAllNoteNames', function() {
			var show = $("#cbShowAllNoteNames").prop("checked");
			if (show){
				$('#btnShowAllNoteNames')
				   .addClass(   "BtnPunchedIn")
				   .removeClass("BtnPunchedOut");
			} else {
				$('#btnShowAllNoteNames')
				   .addClass(   "BtnPunchedOut")
				   .removeClass("BtnPunchedIn");
			}
			showAllNoteNames(show);
		});

		bindEvent('change', '#cbHideNutNames', function() {
			hideNutNames($("#cbHideNutNames").prop("checked"));
		});

		bindEvent('click', '.RecordButton', function() {
			toggleRecording();
		});

		bindEvent('click', '#btnPrevBeat', function() {
			runActionByName('prevBeat');
		});
		bindEvent('click', '#btnNextBeat', function() {
			runActionByName('nextBeat');
		});
		bindDelegatedEvent('click', '#transport button', function() {
			if ($(this).closest('#sectionDrawer').length > 0) {
				return;
			}
			this.blur();
		});
		bindEvent('change', '#txtFilename', function() {
			getSong().songName = $(this).val();
			$(".lblSongName").html(getSong().songName);
		});

		bindEvent('change', '#txtBPM', function() {
			getTransportController().setBPM($(this).val());
		});

		bindEvent('click', '#btnRowRangeReset', function() {
			//$('#textareaRowRange').val(JSON.stringify(noteNamesRowRangeArr));
			fullRepaint();
		});

		bindEvent('change', '#dropDownBaseInstrument', function() {
			var baseInstrumentID = $(this).val();
			fullRepaint();
			updateSectionsStatus();
		});

		bindEvent('change', '#dropDownCellHeight', function() {
			fullRepaint();
	    });
		bindEvent('change', '#dropDownCellWidth', function() {
			fullRepaint();
		});
		bindEvent('change', '#cbNaturalFretWidths,#selNaturalFontScaling,#selPianoHeightScaleFactor,#selPianoWidthScaleFactor,#selPianoWhiteToBlackWidthRatio,#selPianoFingeringHPosition', function(){
			setOneCssVar("--piano-fingering-hposition", $("#selPianoFingeringHPosition").val());
			fullRepaint();
		});
		bindEvent('change', '#cbShowLooperLightBeats', function() {
			updateSectionsStatus();
		});
		bindEvent('change', '#selNoteFont', function(){
			setOneCssVar("--td-note-font-family", $("#selNoteFont").val());
			fullRepaint();
		});
		bindEvent('change', '#selLeftSubscriptFontSize', function(){
			setOneCssVar("--left-subscript-font-size", $("#selLeftSubscriptFontSize").val());
			fullRepaint();
		});
		bindEvent('change', '#selRightSubscriptFontSize', function(){
			setOneCssVar("--right-subscript-font-size", $("#selRightSubscriptFontSize").val());
			fullRepaint();
		});
		bindEvent('change', '#selTinyNoteMaxHeight', function(){
			setOneCssVar("--tiny-note-max-height", $("#selTinyNoteMaxHeight").val());
			fullRepaint();
		});
		bindEvent('change', '#selTinyNoteVPosition', function(){
			setOneCssVar("--tiny-note-vposition", $("#selTinyNoteVPosition").val());
			fullRepaint();
		});
		bindEvent('change', '#selTinyNoteWidth', function(){
			setOneCssVar("--tiny-note-width", $("#selTinyNoteWidth").val());
			fullRepaint();
		});
		bindEvent('change', '#selTinyNoteHPosition', function(){
			setOneCssVar("--tiny-note-hposition", $("#selTinyNoteHPosition").val());
			fullRepaint();
		});
		bindEvent('change', '#selTinyNoteRadius', function(){
			setOneCssVar("--tiny-note-radius", $("#selTinyNoteRadius").val());
			fullRepaint();
		});
		bindEvent('change', '#selTinyNoteFontSize', function(){
			setOneCssVar("--tiny-note-font-size", $("#selTinyNoteFontSize").val());
			fullRepaint();
		});


		bindEvent('change', '#selMidiFontSize', function(){
			setOneCssVar("--midi-font-size", $("#selMidiFontSize").val());
			fullRepaint();
		});
		bindEvent('change', '#selFingeringFontSize', function(){
			setOneCssVar("--fingering-font-size", $("#selFingeringFontSize").val());
			fullRepaint();
		});
		bindEvent('change', '#selFingeringPosition', function(){
			setOneCssVar("--fingering-position", $("#selFingeringPosition").val());
			fullRepaint();
		});
		
		bindEvent('change', '#cbHideNamedNotes, #cbHideSingleNotes, #cbHideTinyNotes, #cbHideFingering', function() {
			var hnchecked = $('#cbHideNamedNotes').prop("checked");
			var hschecked = $('#cbHideSingleNotes').prop("checked");
			var htchecked = $('#cbHideTinyNotes').prop("checked");
			var hfchecked = $('#cbHideFingering').prop("checked");
		
			if (htchecked || hschecked || hfchecked || hnchecked){
				turnOnKeep();
				$("#lblHideWarning").show();
			} else {
				$("#lblHideWarning").hide();
				turnOffKeep();
			}
			PalettePresentation.refreshPaletteHidingStatus();
			clearAll();
			replay();
			showHighlightsForBeat(getSong().getBeat());  // clearAll() removed the current beat's recorded notes; put them back.
		});

		
		bindEvent('change', '#cbShowCellNotes', function() {

			if ( ! this.checked ) {
				$("#cbCenterForRightFunction").prop("checked", false);
			}
			resetNoteNames();
	    });
		bindEvent('change', '#cbCenterForRightFunction', function() {

			if ( this.checked ) {
				$("#cbShowCellNotes").prop("checked", true);
			}
			resetNoteNames();
	    });
		bindEvent('change', 'input[type=radio][name=rbnFunctionNotename]', function() {
	        resetNoteNames();
	    });

		bindEvent('change', '#cbShowSubscriptFunctions', function() {
	        resetNoteNames();
	    });
		bindEvent('change', '#cbMidiNum', function() {
	        resetNoteNames();
	    });
		// Sprint 148 it3: Function Symbols (select, textarea, buttons) is built and bound by
		// templates/function-symbols/function-symbols.builder.js.
		// CODE-EXAMPLE("TextAreaWButtonWidget", "BanjoNut")
		bindEvent('click', '#btnBanjoNutExamples', function() {
			$("#divBanjoNutExamples").toggle();
		});

		bindEvent('click', '#divBanjoNutExamples tr[data-banjo-nut-value]', function() {
			$("#textareaBanjoNut").val($(this).attr("data-banjo-nut-value")).trigger("change");
			$("#divBanjoNutExamples").hide();
		});
		// END-CODE-EXAMPLE("TextAreaWButtonWidget") 
		bindEvent('click', '#btnFillChord', function() {
	        fillChord();
	    });

		bindEvent('click', '#btnSaveDiff_View', function() {
	        handleBtnSaveDiff();
	    });
		bindEvent('click', '#btnSaveAll_View', function() {
			handleBtnSaveAll();
	    });
		bindEvent('click', '#btnDeleteDisplayOptions_View', function() {
			handleBtnDeleteDisplayOptions();
	    });
		// Sprint 148 it7: the Help Tips panel starts closed (arrow right); the arrow follows the panel like the Matrix's.
		bindEvent('click', '#btnToggleDisplayOptionsTips', function() {
			const opening = !$('#displayOptionsTips').is(':visible');
			$('#displayOptionsTips').toggle(opening);
			$('#spanDisplayOptionsTipsArrow').html(opening ? '&#x25BC;' : '&#x25B6;');
			this.blur();
	    });
		// Function Symbols widget controls are drafts, not DisplayOptions: they are bound separately
		// (see EventBus 'FunctionSymbols:changed'), and typing in them must not light up Save.
		// Likewise the interactive Matrix (Sprint 148 it5): its tool radios and Auto-apply checkbox are not DisplayOptions.
		bindDisplayOptionsDirtyEvent('change input', '#divViewControls input:not(#cbPresentationMode):not(#cbAllowThemeAutomation):not(#cbShowDisplayOptionsShowMessages):not(#widgetFunctionSymbols *):not(#divDisplayOptionsMatrix *), #divViewControls select:not(#widgetFunctionSymbols *), #divViewControls textarea:not(#widgetFunctionSymbols *)');
		bindDelegatedEvent('change', '#cbAutomaticColor', function() {
			refreshDisplayOptionsSaveActionRequired();
			this.blur();
		});
		bindDelegatedEvent('change', '#cbAutomaticColorHighlight', function() {
			refreshDisplayOptionsSaveActionRequired();
			this.blur();
		});
	}
	
	export function bindDataActionHandlers(){
		const dataActionHandlers = {
			help: () => window.open(getHelpTopic(), 'infinitehelp'),
			songLibrary,
			showGraveyard,
			showDisplayOptions,
			increaseUIFont,
			decreaseUIFont,
			increaseNoteFont,
			decreaseNoteFont,
			ChromeFullscreen,
			enterFullscreen,
			leaveFullscreen,
			hideAllMenuDivs,
			saveScalingPrefs,
			applyScalingPrefs,
			clearScalingPrefs,
			loadSong,
			linkToSection,
			linkToSectionChartChord,
			linkToSectionChartMode,
			tutorialToggleHamburgerControls,
			tutorialToggleSectionList,
			tutorialGotoSection,
			tutorialToggleDone,
			tutorialEditPrompt,
			tutorialEditCaption,
			tutorialEditBpm,
			tutorialCommitBpm,
			tutorialToggleBookmark,
			tutorialToggleIncludeInLooping,
			tutorialToggleAllIncludeInLooping,
			tutorialNextSection,
			tutorialPrevSection,
			tutorialFirstSection,
			tutorialLastSection,
			tutorialLoopBeats,
			tutorialLoopSections,
			hideGraveyard,
			saveInstrumentPrefs,
			applyInstrumentPrefs,
			clearInstrumentPrefs,
			copyApprovedPattern,
			copySongLink,
			mountLibraryWorkbook,
			downloadLibraryWorkbook
		};

		// Sprint 152 it3: blur does not bubble, focusout does.  Losing focus for any reason (a click elsewhere, Esc, looping) accepts the edit.
		$(document).off('focusout.tutorialPromptEditor').on('focusout.tutorialPromptEditor', '#tutorialPromptEditor', tutorialPromptEditorBlurred);
		$(document).off('focusout.tutorialCaptionEditor').on('focusout.tutorialCaptionEditor', '#tutorialCaptionEditor', tutorialCaptionEditorBlurred);
		$(document).off('focusout.tutorialBpm').on('focusout.tutorialBpm', '#txtTutorialBPM', tutorialCommitBpm);

		$(document).on('click', '[data-action]', function(e) {
			e.preventDefault();
			const action = $(this).data('action');
			let args = $(this).data('action-args');
			if (typeof args === 'string') {
				try { args = JSON.parse(args); } catch { args = [args]; }
			}
			if (!Array.isArray(args)) args = args !== undefined ? [args] : [];
			const handler = dataActionHandlers[action];
			if (typeof handler === 'function') {
				handler(...args);
			} else {
				console.warn('No data-action handler registered for:', action);
			}
		});
	}

	//==================== document.ready helper functions =====================

	export function ChromeFullscreen() {
	  document.documentElement.webkitRequestFullScreen();
	}

	//============= Scaling Prefs in localStorage ==========================

	const SCALING_PREFS = "ScalingPrefs";

	export function saveScalingPrefs(){
		var scalingPrefs = {
			UIFontSize:   getUIFontSize(),
			NoteFontSize: getNoteFontSize(),
			CellWidth:    $("#dropDownCellWidth").val(),
			CellHeight:  $("#dropDownCellHeight").val()
		};
		localStorage.setItem(SCALING_PREFS, JSON.stringify(scalingPrefs));
		$("#divScalingPrefs").html(JSON.stringify(scalingPrefs));
	}

	export function applyScalingPrefs(noSnark){
		var scalingPrefsStr = localStorage.getItem(SCALING_PREFS);
		if (scalingPrefsStr){
			var scalingPrefs = JSON.parse(scalingPrefsStr);
			if (scalingPrefs.UIFontSize){
				setUIFontSize(scalingPrefs.UIFontSize);
				setNoteFontSize(scalingPrefs.NoteFontSize);
				$("#dropDownCellWidth").val(scalingPrefs.CellWidth).trigger('change');
				$("#dropDownCellHeight").val(scalingPrefs.CellHeight).trigger('change');
				$("#divScalingPrefs").html(JSON.stringify(scalingPrefs));
			}
		} else {
			if (!noSnark){
				$("#divScalingPrefs").html("No ScalingPrefs in browser storage: click [Save Scaling Prefs] first.");
			}
		}
	}

	export function clearScalingPrefs(){
		localStorage.removeItem(SCALING_PREFS);
		$("#divScalingPrefs").html("ScalingPrefs: "+JSON.stringify(localStorage.getItem(SCALING_PREFS)));
	}

	//============= Instrument Prefs in localStorage ==========================

	const INSTRUMENT_PREFS = "InstrumentPrefs";

	export function saveInstrumentPrefs(){
		let baseIDArray = TuningsLibrary.getMyTunings().map(tuning => tuning.fromBaseID)
		let instrumentPrefs = {baseIDArray: baseIDArray};

		localStorage.setItem(INSTRUMENT_PREFS, JSON.stringify(instrumentPrefs));
		$("#divInstrumentPrefs").html(JSON.stringify(instrumentPrefs));

	}

	export function applyInstrumentPrefs(){
		$("#divInstrumentPrefs").html("");
		var instrumentPrefsStr = localStorage.getItem(INSTRUMENT_PREFS);
		if (instrumentPrefsStr){
			var instrumentPrefs = JSON.parse(instrumentPrefsStr);
			if (instrumentPrefs){
				$("#divInstrumentPrefs").html(JSON.stringify(instrumentPrefs));
				if (instrumentPrefs.baseIDArray){
					return instrumentPrefs.baseIDArray;
				}
			}
		}
		return "";
	}

	export function clearInstrumentPrefs(){
		localStorage.removeItem(INSTRUMENT_PREFS);
		$("#divInstrumentPrefs").html("");
	}

	//========================================================================

	/** After calling this, choose a theme either by default or by looking in song you just opened for USER theme. */
	export function rebuildThemesDropdown(){
		ThemesBuilder.rebuildThemesDropdown();
	}

	//==================== 5) App init and EventBus integration ===============

	function installHeadlessJQueryStub() {
		if (typeof globalThis.$ === 'function') {
			return;
		}

		const chain = {
			length: 0,
			each() { return this; },
			html(value) { return value === undefined ? '' : this; },
			val(value) { return value === undefined ? '' : this; },
			show() { return this; },
			hide() { return this; },
			toggle() { return this; },
			empty() { return this; },
			append() { return this; },
			prepend() { return this; },
			appendTo() { return this; },
			remove() { return this; },
			find() { return this; },
			prop(name, value) { return value === undefined ? undefined : this; },
			attr(name, value) { return value === undefined ? undefined : this; },
			data(name, value) { return value === undefined ? undefined : this; },
			on() { return this; },
			off() { return this; },
			change() { return this; },
			click() { return this; },
			trigger() { return this; },
			is() { return false; },
			get() { return undefined; },
			map() { return []; },
			text(value) { return value === undefined ? '' : this; },
			addClass() { return this; },
			removeClass() { return this; },
			toggleClass() { return this; },
			focus() { return this; },
			blur() { return this; }
		};

		globalThis.$ = function () {
			return chain;
		};
		globalThis.jQuery = globalThis.$;
	}

	// Headless replacement for document.ready for testing
	export function setupSongTests() {
		installHeadlessJQueryStub();
		Globals.setSong(new Song());   //var song global in this file (at top).
		Globals.getSong().setHeadless(true, true);
		Globals.getSong().ensureDefaultSection();
		pluginManager.loadSongPluginState(Globals.getSong());

		installModuleProviders();
		
		//getSong().graveyard = makeGraveyard();
		installDefaultColorDicts();
		applyStylesheetsTo_gUserColorDict();
		TuningsLibrary.ensureDefaultMyTuning('S6');

		//TODO: in each test be sure to set this somehow: getSong().songName = currentFilename;
	}

	// appInit() called by document.ready
	// File-level appInit for browser startup
	export function appInit() {
		gAppInit_running = true;

		window.onerror = function (message, url, lineNo, colno, error){
			let logString = 'window.onerror: ' + message
				+ '\r\n URL:'+url
				+'\r\n Line Number: ' + lineNo
				+'\r\n Col Number: '+colno
				+'\r\n Stack: '+error.stack
			;
			console.warn(logString);
			alert(logString);
			return true;
		}

		fetchVersionInBrowser();

		Globals.setSong(new Song());
		Globals.getSong().ensureDefaultSection();
		pluginManager.loadSongPluginState(Globals.getSong());

		
		installAllTuningsTables();
		installBtnHamburgerClicks();
		setupOpenFile();

		/* Sprint 148 it4: no session-level DisplayOptions.  The controls start from the Song defaults
		 * (DISPLAY_OPTIONS_DEFAULTS); the Color defaults are applied again once the palette has loaded.
		 */
		applyDisplayOptionDefaults();

		sectionChanged();
		installTDNoteClick();
		bindDesktopEvents();
		installLoopTimingModeControls();
		applyScalingPrefs(true);
		captureDisplayOptionsDirtyBaseline();
		
		setOneCssVar("--cmd-menu-opacity", "90%");

		var currentFilename = $("#txtFilename").val();
		$(".lblSongName").html(currentFilename);
		getSong().songName = currentFilename;
		refreshFileMenuSongInstrumentBadges();
		$('.topControlsCaptions').show();

		
      	$("#lblHideWarning").hide(); //in divViewControls

		showHideDisplayOptionsPresent();  //enables and disables btnDeleteDisplayOptions_* etc.
 		hideAllMenuDivs();
		$("#divQuick").hide();
		$("#CmdMenu").hide();
		SongLibrary.initializeSongLibrary('#divSongList');
		initializeWorkbook({
			getPersistentSongFile,
			getSongProgressState,
			getLibraryHref: () => gCurrentSongLibraryHref,
			getFilenameBoxValue: () => $("#txtFilename").val(),
			getCurrentWorkbookPath: () => gCurrentWorkbookPath,
			getCurrentWorkbookMount: () => gCurrentWorkbookMount,
			setCurrentWorkbook: (mountId, path) => {
				gCurrentWorkbookPath = path || '';
				gCurrentWorkbookMount = path ? (mountId || '') : '';
			},
			openWorkbookSong
		});
		setLoopSectionFilter((candidateIndex, context = {}) => filterIncludedLoopSectionIndex(candidateIndex, {
			...context,
			tutorialActive: isTutorialSong(getSong()),
			sectionCount: getSong()?.getSections?.().length ?? context.sectionCount,
			includeInLoopingSectionIndexes: tutorialRuntimeState.includeInLoopingSectionIndexes || []
		}));

		updateFontLabel();

		loadTemplates('templates/palette/palette.html').then(() => {
			PaletteBuilder.addToDest("#divPalette");
			installDefaultColorDicts();
			applyStylesheetsTo_gUserColorDict();
			buildColorDicts();
			$('#divColorDicts').hide();
			$("#CustomColorEditors").hide();

			buildUserColors();
			installRBColorChangeEvents();

			// Palette startup applies the Color defaults (AutoColor on, AutoColorHighlight off) through the
			// same path as every Song open, now that the palette controls really exist.
			applyDisplayOptionDefaults();
			fullRepaint();
			captureDisplayOptionsDirtyBaseline();
		});


		bindDataActionHandlers();
		TuningsLibrary.bindFormTuningsEvents();
		

		$(document).on('keydown', document_keydown);
		$(document).on('keypress', document_keypress);
		$("#txtCmdLine").on('keydown', txtCmdLine_keydown);
		$("#txtCmdLine").on('keypress', txtCmdLine_keypress);
		$("#txtCmdLine").on('beforeinput', txtCmdLine_beforeinput);
		$(document).on('keyup', document_keyup);

		setWiringOpenState(false);

		$( window ).on( "resize", function() {
			TransportBuilder.transportResize();
		} );
		TransportBuilder.transportResize(true);
        draggable(document.getElementById('transport'));
		TransportBuilder.showTransport();

		showDefaultTunings();
		showChartTab("Summary"); //choose tab but don't show Chart menu yet.
		showDesktopTab("Keyboard"); //choose tab but don't show Desktop menu yet.
		getSong().getLayout().leaveFullscreen();
		scrollToTop();

		const promises = [
			loadTemplates().then(() => {
				getSong().getVisibleTuningIDs().forEach(tuningID => {
					WiringBuilder.addWiringWidget(tuningID, Constants.TABLE_ID_PREFIX+tuningID);
				});
				setWiringOpenState(false);
			}),

			loadTemplates('templates/info/info.html').then(() => {
				InfoBuilder.addToDest('#divInfo');
				InfoBuilder.renderFromSong(getSong());
			}),

			loadTemplates('templates/mobile-keyboard/mobile-keyboard.html').then(() => {
				MobileKeyboardBuilder.addToDest('#divMobileKeyboard');
				MobileKeyboardBuilder.renderFromSong(getSong());
			}),

			loadTemplates('templates/midi/midi.html').then(() => {
				MidiTabBuilder.addToDest('#divMidiTab');
				MidiTabBuilder.renderFromSong(getSong());
			}),

			loadTemplates('templates/macros/macros.html').then(() => {
				MacroBuilder.addToDest('#divMacros');
			}),

			Promise.resolve().then(() => {
				PrintLayoutBuilder.addToDest('#divPrintLayoutTab');
			}),

			loadTemplates('templates/songwidgets/songwidgets.html').then(() => {
				SongWidgetsBuilder.addToDest('#divSongWidgetsTab');
				SongWidgetsBuilder.renderFromSong(getSong());
			}),

			loadTemplates('templates/function-symbols/function-symbols.html').then(() => {
				FunctionSymbolsBuilder.addToDest('#divFunctionSymbols');
			}),

			loadTemplates('templates/display-options/display-options.html').then(() => {
				DisplayOptionsMatrixBuilder.addToDest('#divDisplayOptionsMatrixHost');
			}),

			loadTemplates('templates/themes.html').then(() => {
				ThemesBuilder.addToDest('#divThemeControls');
				rebuildThemesDropdown();
				$('#selThemes').val("Autobahn").trigger('change');
			}),
			
			loadTemplates('templates/section-drawer.html').then(() => {
				SectionDrawerBuilder.addToDest("#spanSectionDrawer");
				sectionChanged();
			}),

			loadTemplates('templates/SectionStatus/section-status.html').then(() => {
				SectionStatusBuilder.addToDest('#spanSectionStatusLeadSheetHost', 'leadsheet', 'leadSheet', 'horizontal');
	
			}),

			loadTemplates('templates/tutorial/tutorial.html').then(() => {
				TutorialPromptBuilder.addToDest('#divTutorialPrompt');
				renderTutorialPrompt();
	
			})
		];
		Promise.all(promises).then(() => {
			setSectionKeysFlats();  //The default. Calls resetNoteNames();
			EventBus.trigger('ReinstallAllTuningsTables');
			EventBus.trigger('UpdateAllWiringSelects');
			setWiringOpenState(false);
			gAppInit_running = false;
			loadSongFromUrlQueryParam();
			fullRepaint();
			scrollToTop();
		});
	}
	// End of appInit() with document ready call

	//========================================================================= 
	//  $(document).ready(appInit)                                      =======
	//      will now be called from index.html                          =======
	//      after all other script tags.                                =======
	//=========================================================================

	//Note the default param value.  This function is also called with other templates as "url".
	function loadTemplates(url = 'templates/templates.html') {
		return fetch(url)
			.then(response => response.text())
				.then(html => {
					const temp = document.createElement('div');
					temp.innerHTML = html;
					// Move all <template> elements to the main document
					temp.querySelectorAll('template').forEach(tpl => {
						document.body.appendChild(tpl);
				});
			});
	}


	

//==================== New handling of the EventBus =======================

function requestReloadTuningsDisplays() {
	refreshFileMenuSongInstrumentBadges();
	EventBus.trigger('ReloadTuningsDisplays');
}

EventBus.on('UpdateSectionStatus', function(event, data) {
  updateSectionsStatus();
});
EventBus.on('SectionChanged', function(event, data) {
  closeTonalBassPopup();
  sectionChanged();
});
EventBus.on('FunctionSymbols:changed', function() {
  refreshDisplayOptionsSaveActionRequired();  //the widget's SELECT is a DisplayOption; its draft controls are not.
});
EventBus.on('SectionMoved', function(event, data) {
  updateSectionsStatus();
  fullRepaint();
});
EventBus.on('SongUiClearAll', function() {
	clearAll();
});
EventBus.on('SongUiReplay', function() {
	replay();
});
EventBus.on('SongUiFullRepaint', function() {
	fullRepaint();
});
EventBus.on('SongUiClearHighlights', function() {
	clearHighlights();
});
EventBus.on('SongUiResetNoteNames', function() {
	resetNoteNames();
});
EventBus.on('SongUiShowBeats', function() {
	showBeats();
});
EventBus.on('SongUiUpdatePrintSections', function() {
	updatePrintSections();
});
EventBus.on('SongUiClearAndReplaySection', function() {
	clearAndReplaySection();
});
EventBus.on('NoteTableCache:invalidate', function() {
	invalidateNoteTableRenderCache();
});
EventBus.on('NoteTableCache:prewarmNextSection', function(event, data) {
	prewarmNextSectionNoteTables(data || {});
});
EventBus.on('NoteTableCache:prewarmSection', function(event, data) {
	prewarmNoteTablesForSection(data?.sectionIndex, data || {});
});
EventBus.on('ShowMessages', function(event, data) {
	Messages.showMessages(data && data.html ? data.html : '');
});
EventBus.on('UserLog', function(event, data) {
	UserLog.addToUserLog(data?.subSystem || '', data?.message || '', data?.level);
});
EventBus.on('PluginManager:ShowResult', function(event, data) {
	if (data && data.result) {
		addCmdResults(`${data.pluginId}:${data.eventName} >> ${data.result}`);
	}
	if (data && data.message) {
		UserLog.addToUserLog(data?.subSystem || 'PluginManager', data.message);
	}
});
EventBus.on('PluginGraveyard:linkAdded', function() {
	InfoBuilder.renderFromSong(getSong());
});

function refreshPluginMenus() {
	pluginManager.refreshPluginsMenuNode();
}

EventBus.on('ReinstallAllTuningsTables', function() {
	EventBus.trigger('NoteTableCache:invalidate', { reason: 'ReinstallAllTuningsTables' });
	reinstallAllTuningsTables();
	refreshPluginMenus();
});
EventBus.on('UpdateAllWiringSelects', function() {
	getSong().getVisibleTuningIDs().forEach(tuningID => {
		WiringBuilder.addWiringWidget(tuningID, Constants.TABLE_ID_PREFIX+tuningID);
	});
	updateAllWiringSelects();
	refreshPluginMenus();
});
EventBus.on('InstrumentAdded', function() {
	//setWiringOpenState(true);  // to open
	refreshPluginMenus();
});
EventBus.on('Wiring:added', function() {
	requestReloadTuningsDisplays();
	refreshPluginMenus();
});
EventBus.on('Wiring:removed', function() {
	requestReloadTuningsDisplays();
	refreshPluginMenus();
});
EventBus.on('TableVisibility:changed', function() {
	refreshFileMenuSongInstrumentBadges();
	refreshSectionCaption(); // ${notesNamed} etc. follow the first visible Instrument
});
EventBus.on('TableLayout:changed', function() {
	refreshFileMenuSongInstrumentBadges();
	refreshSectionCaption();
});
EventBus.on('Looper:OnLoopBeatsStart', function() {
	applyLoopBeatsUi(true);
});
EventBus.on('Looper:OnLoopBeatsStop', function() {
	applyLoopBeatsUi(false);
});
EventBus.on('Looper:OnLoopSectionsStart', function() {
    applyLoopSectionsUi(true);
});
EventBus.on('Looper:OnLoopSectionsStop', function() {
    applyLoopSectionsUi(false);
});


