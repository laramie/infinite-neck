/*  Sprint 161 it8: the Tonal bass note widget.
 *
 *  A one-letter circle button (R / L / A, the Song-wide choice) sits after each Tonal source select.  Clicking it opens ONE shared
 *  pop-up (#tonalBassPopup, a child of <body>) because every change goes through sectionChanged(), which rebuilds all the
 *  pickers; a pop-up inside a picker would be destroyed mid-click.  The setting is global (Song.chartOptions), so the pop-up says so.
 *
 *  Pure functions (model, markup, position math) are unit tested; the DOM part is validated in the browser.
 *  This module imports nothing from infinite-neck.js: the writer is injected by installTonalBassWidget({ setOption }). */

import * as Constants from './Constants.js';
import { TonalSourceSet } from './TonalFunctions.js';

export const TONAL_BASS_POPUP_ID = 'tonalBassPopup';
export const TONAL_BASS_HELP_HREF = 'help.html#tonalBassNote';

const SOURCE_SET_LABELS = Object.freeze({
    [TonalSourceSet.NAMEDNOTE]: 'Named',
    [TonalSourceSet.SINGLENOTE]: 'Single',
    [TonalSourceSet.TINYNOTE]: 'Tiny'
});

const OPTION_CHECKBOXES = Object.freeze([
    Object.freeze({ option: 'tonalAssumePerfectFifth', label: 'Assume Perfect Fifth', flag: 'assumePerfectFifth' }),
    Object.freeze({ option: 'tonalHide_mb6', label: 'Hide mb6 chords', flag: 'hide_mb6' })
]);

function escapeHtml(value) {
    return `${value ?? ''}`.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function capitalize(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}

function choiceFor(mode) {
    return Constants.TONAL_BASS_MODE_CHOICES.find((choice) => choice.value === mode) || Constants.TONAL_BASS_MODE_CHOICES[0];
}

/** Everything the pop-up shows, from describeTonalBass() output and the table's Tonal source set.  No DOM. */
export function buildTonalBassWidgetModel(tonalBass, tonalSourceSet = TonalSourceSet.NAMEDNOTE) {
    const requested = Constants.normalizeTonalBassMode(tonalBass?.requested);
    const effective = Constants.normalizeTonalBassMode(tonalBass?.effective ?? requested);
    const choices = Constants.TONAL_BASS_MODE_CHOICES.map((choice) => ({
        value: choice.value,
        rowText: choice.rowText,
        description: choice.description,
        current: choice.value === requested
    }));
    const notes = Array.isArray(tonalBass?.notes) ? tonalBass.notes : [];
    const checkboxes = OPTION_CHECKBOXES.map((entry) => ({
        option: entry.option,
        label: entry.label,
        checked: tonalBass?.[entry.flag] === true
    }));

    // The choice is Song-wide; a table that cannot follow it (Lowest without pitched notes, or a forced noteRoot) is marked, not switched.
    const overridden = requested !== effective;
    const sourceLabel = SOURCE_SET_LABELS[tonalSourceSet] || SOURCE_SET_LABELS[TonalSourceSet.NAMEDNOTE];
    const facts = buildFacts({ tonalBass, overridden, effective, sourceLabel, notes });

    return {
        requested,
        effective,
        overridden,
        letter: choiceFor(requested).letter,
        modeCaption: capitalize(choiceFor(requested).caption),
        sourceSet: tonalSourceSet,
        sourceLabel,
        noteCount: Number.isInteger(tonalBass?.noteCount) ? tonalBass.noteCount : notes.length,
        notes,
        choices,
        checkboxes,
        textLead: 'global tonal bass note',
        facts
    };
}

const REASON_FACTS = Object.freeze({
    'named-source': () => 'Named notes have no pitch.',
    'no-played-notes': (sourceLabel) => `This table has no ${sourceLabel} notes.`,
    'missing-midi': (sourceLabel) => `Some ${sourceLabel} notes have no MIDI number.`,
    'noteRoot-forces': () => 'A placed noteRoot forces the bass.',
    'noteRoot-below': () => 'The placed noteRoot is put just below the lowest pitch, so it is the bass.'
});

/** The pop-up's bullets: each one a single fact about the current state.  Static explanations live in help.html, not here. */
function buildFacts({ tonalBass, overridden, effective, sourceLabel, notes }) {
    const facts = [];
    const reasonFact = REASON_FACTS[tonalBass?.reason];
    if (reasonFact) {
        facts.push(reasonFact(sourceLabel));
    }
    if (overridden) {
        facts.push(`This table uses [${choiceFor(effective).caption}] instead.`);
    }
    if (tonalBass?.filters?.includes('mb6 shown (only reading)')) {
        facts.push('mb6 is shown because it is the only reading.');
    }
    if (tonalBass?.modesNote) {
        facts.push(`${capitalize(tonalBass.modesNote)}.`);
    }
    facts.push(notes.length > 0 ? `Notes sent to Tonal.js: ${notes.join(', ')}.` : 'No notes are sent to Tonal.js.');
    return facts;
}

/** The closed circle button.  Empty string when there is no bass information (the picker is then built without one). */
export function formatTonalBassButton(ownerID, tableID, sectionIdx, tonalBass, tonalSourceSet) {
    if (!tonalBass) {
        return '';
    }
    const model = buildTonalBassWidgetModel(tonalBass, tonalSourceSet);
    const title = `${tonalBass.title || `Tonal bass note: ${model.requested}`}; click to change`;
    const payload = JSON.stringify({ tonalBass, tonalSourceSet });
    const classes = model.overridden ? 'tonalBassBtn tonalBassBtn--overridden' : 'tonalBassBtn';
    const ariaLabel = `Tonal bass note: ${model.requested}${model.overridden ? `; this table uses ${model.effective}` : ''}`;
    return `<button type="button" class="${classes}" data-tonal-bass-mode="${model.requested}"`
        + ` data-owner="${escapeHtml(ownerID)}" data-table="${escapeHtml(tableID)}" data-section="${escapeHtml(sectionIdx)}"`
        + ` data-model="${escapeHtml(payload)}" title="${escapeHtml(title)}" aria-label="${escapeHtml(ariaLabel)}"`
        + ` aria-haspopup="dialog" aria-expanded="false">${model.letter}</button>`;
}

/** Top row: | <b>R</b>oot | Single | 5 | X | */
export function formatTonalBassPopupSummary(model) {
    const notesTitle = model.notes.length > 0 ? `Notes sent to Tonal.js: ${model.notes.join(', ')}` : 'No notes are sent to Tonal.js';
    return "<div class='tonalBassPopupSummary'>"
        + `<span class='${model.overridden ? 'tonalBassPopupMode tonalBassPopupMode--overridden' : 'tonalBassPopupMode'}' title='Song-wide choice'><b>${escapeHtml(model.modeCaption.charAt(0))}</b>${escapeHtml(model.modeCaption.slice(1))}</span>`
        + `<span class='tonalBassPopupSource' title='Tonal source set'>${escapeHtml(model.sourceLabel)}</span>`
        + `<span class='tonalBassPopupCount' title="${escapeHtml(notesTitle)}">${model.noteCount}</span>`
        + "<button type='button' class='tonalBassPopupClose' title='Close' aria-label='Close'>X</button>"
        + '</div>';
}

/** Bottom block: the bold "global tonal bass note" heading, then one bullet per fact. */
export function formatTonalBassPopupText(model) {
    return "<div class='tonalBassPopupText'>"
        + `<b>${escapeHtml(model.textLead)}</b>`
        + "<ul class='tonalBassPopupFacts'>"
        + model.facts.map((fact) => `<li>${escapeHtml(fact)}</li>`).join('')
        + '</ul></div>';
}

export function formatTonalBassPopupHtml(model) {
    const choices = model.choices.map((choice) => {
        const classes = ['tonalBassPopupChoice'];
        if (choice.current) {
            classes.push('tonalBassPopupChoice--current');
        }
        return `<button type="button" class="${classes.join(' ')}" data-value="${choice.value}" title="${escapeHtml(choice.description)}">${escapeHtml(choice.rowText)}</button>`;
    }).join('');
    const checkboxes = model.checkboxes.map((box) => (
        `<label class='tonalBassPopupOption'><input type='checkbox' class='tonalBassPopupOptionInput' data-chart-option='${box.option}'${box.checked ? ' checked' : ''}> ${escapeHtml(box.label)}</label>`
    )).join('');
    return formatTonalBassPopupSummary(model)
        + `<div class='tonalBassPopupChoices'>${choices}</div>`
        + `<div class='tonalBassPopupOptions'>${checkboxes}</div>`
        + `<div class='tonalBassPopupHelpRow'><a class='tonalBassPopupHelp' href='${TONAL_BASS_HELP_HREF}'>help</a></div>`
        + formatTonalBassPopupText(model);
}

/** Where the fixed-position pop-up goes: under the button's bottom-left corner; flipped above, or clamped, when there is no room;
 *  shifted left when it would run off the right edge.  All arguments are plain {left, top, bottom, width, height} numbers. */
export function computeTonalBassPopupPosition(anchorRect, popupSize, viewport, { margin = 8, gap = 4 } = {}) {
    let left = anchorRect.left;
    let top = anchorRect.bottom + gap;
    if (top + popupSize.height > viewport.height - margin) {
        const above = anchorRect.top - gap - popupSize.height;
        top = above >= margin ? above : viewport.height - margin - popupSize.height;
    }
    if (left + popupSize.width > viewport.width - margin) {
        left = viewport.width - margin - popupSize.width;
    }
    return { left: Math.max(margin, left), top: Math.max(margin, top) };
}

// ---- DOM part (browser only) ----

let writeOption = null;
let installed = false;
let activeKey = null;

function buttonKey(btn) {
    return `${btn.dataset.owner}|${btn.dataset.table}|${btn.dataset.section}`;
}

function findButton(key) {
    return [...document.querySelectorAll('.tonalBassBtn')].find((btn) => buttonKey(btn) === key) || null;
}

function modelFromButton(btn) {
    try {
        const { tonalBass, tonalSourceSet } = JSON.parse(btn.dataset.model);
        return buildTonalBassWidgetModel(tonalBass, tonalSourceSet);
    } catch {
        return null;
    }
}

function getPopup() {
    return document.getElementById(TONAL_BASS_POPUP_ID);
}

function ensurePopup() {
    let popup = getPopup();
    if (!popup) {
        popup = document.createElement('div');
        popup.id = TONAL_BASS_POPUP_ID;
        popup.className = 'tonalBassPopup';
        popup.setAttribute('role', 'dialog');
        popup.setAttribute('aria-label', 'Global tonal bass note');
        popup.hidden = true;
        document.body.appendChild(popup);
    }
    return popup;
}

export function closeTonalBassPopup() {
    if (typeof document === 'undefined') {
        return;
    }
    const popup = getPopup();
    if (popup) {
        popup.hidden = true;
    }
    if (activeKey) {
        findButton(activeKey)?.setAttribute('aria-expanded', 'false');
    }
    activeKey = null;
}

function openTonalBassPopup(btn) {
    const model = modelFromButton(btn);
    if (!model) {
        return;
    }
    closeTonalBassPopup();
    const popup = ensurePopup();
    popup.innerHTML = formatTonalBassPopupHtml(model);
    popup.dataset.requested = model.requested;
    // Measure while invisible, then place.
    popup.classList.add('tonalBassPopup--measuring');
    popup.hidden = false;
    const rect = btn.getBoundingClientRect();
    const position = computeTonalBassPopupPosition(
        rect,
        { width: popup.offsetWidth, height: popup.offsetHeight },
        { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight }
    );
    popup.style.setProperty('--tonal-bass-popup-left', `${position.left}px`);
    popup.style.setProperty('--tonal-bass-popup-top', `${position.top}px`);
    popup.classList.remove('tonalBassPopup--measuring');
    activeKey = buttonKey(btn);
    btn.setAttribute('aria-expanded', 'true');
}

function refreshOpenPopup() {
    const popup = getPopup();
    const btn = activeKey ? findButton(activeKey) : null;
    if (!popup || !btn) {
        closeTonalBassPopup();
        return;
    }
    const model = modelFromButton(btn);
    if (!model) {
        closeTonalBassPopup();
        return;
    }
    btn.setAttribute('aria-expanded', 'true');
    popup.querySelector('.tonalBassPopupSummary')?.replaceWith(htmlToElement(formatTonalBassPopupSummary(model)));
    popup.querySelector('.tonalBassPopupText')?.replaceWith(htmlToElement(formatTonalBassPopupText(model)));
}

function htmlToElement(html) {
    const template = document.createElement('template');
    template.innerHTML = html.trim();
    return template.content.firstElementChild;
}

function onDocumentClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) {
        return;
    }
    const circle = target.closest('.tonalBassBtn');
    if (circle) {
        if (activeKey === buttonKey(circle)) {
            closeTonalBassPopup();
        } else {
            openTonalBassPopup(circle);
        }
        return;
    }
    const popup = target.closest(`#${TONAL_BASS_POPUP_ID}`);
    if (!popup) {
        return;
    }
    if (target.closest('.tonalBassPopupClose')) {
        closeTonalBassPopup();
        return;
    }
    const choice = target.closest('.tonalBassPopupChoice');
    if (choice) {
        const value = choice.dataset.value;
        const changed = value !== popup.dataset.requested;
        closeTonalBassPopup();
        if (changed && writeOption) {
            writeOption('tonalBassMode', value);
        }
        return;
    }
    const help = target.closest('.tonalBassPopupHelp');
    if (help) {
        event.preventDefault();
        window.open(help.getAttribute('href'), 'infinitehelp');
    }
}

function onDocumentChange(event) {
    const input = event.target instanceof Element ? event.target.closest('.tonalBassPopupOptionInput') : null;
    if (!input || !writeOption) {
        return;
    }
    writeOption(input.dataset.chartOption, input.checked);
    refreshOpenPopup();
}

/** One click and one change listener for the whole page.  `setOption(name, value)` writes Song.chartOptions and redraws
 *  (linkToSongChartOption).  Safe to call again; it only swaps the writer. */
export function installTonalBassWidget({ setOption }) {
    writeOption = setOption;
    if (installed || typeof document === 'undefined') {
        return;
    }
    installed = true;
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('change', onDocumentChange);
}
