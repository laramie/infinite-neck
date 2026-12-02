import * as Constants from '../../Constants.js';
import { Section } from '../../Section.js';
import { Song } from '../../Song.js';
import { printChart, printChartOptions, printLeadSheetLine } from '../../section-printer.js';
import { setApprovedValueProviders } from '../../approved-values.js';

const CAPTION_WIDTH = Constants.SECTION_CHART_CAPTION_WIDTH;
const core = await import('../../templates/InstrumentChart/instrument-chart-core.js');
const templateSets = await import('../../templates/InstrumentChart/chart-widget-template-sets.js');

function createSongMock(sections, chartOptions = {}) {
    return {
        chartOptions,
        getCurrentSection: () => sections[0],
        gSectionsCurrentIndex: 0,
        noteIDToNoteName: (noteIndex) => Constants.noteIDToNoteNameRaw(Number.parseInt(noteIndex, 10) || 0)
    };
}

function makeSection(caption, chartCaptionWidth, beats = 4) {
    return new Section({ chartChord: 'C', rootID: '3', beats, caption, chartCaptionWidth });
}

beforeEach(() => {
    setApprovedValueProviders({
        getCurrentSection: () => ({}),
        getSectionsCurrentIndex: () => 0,
        getSong: () => ({ getVisibleTunings: () => [], getAllModelTableIDs: () => [] })
    });
});

describe('chart caption approved values', () => {
    test('BAR caption expands approved values for its own Section', () => {
        const sections = [makeSection('Beats ${beats}', CAPTION_WIDTH.MEDIUM, 6), makeSection('Beats ${beats}', CAPTION_WIDTH.SHORT, 3)];
        const html = printChart(createSongMock(sections), sections);
        expect(html).toContain("<div class='chartBARCaption'>Beats 6</div>");
        expect(html).toContain("<div class='chartBARCaption'>Beats 3</div>");
    });

    test('LINE caption expands approved values', () => {
        const sections = [makeSection('Count ${currentSectionCardinal}', CAPTION_WIDTH.LINE)];
        const html = printChart(createSongMock(sections), sections);
        expect(html).toContain("<div class='chartLineCaption'>1. Count 1</div>");
    });
});

describe('Global Caption', () => {
    test('is appended to each caption, after the Section caption', () => {
        const sections = [makeSection('Own', CAPTION_WIDTH.SHORT, 5), makeSection('Own2', CAPTION_WIDTH.LINE, 7)];
        const html = printChart(createSongMock(sections, { globalCaption: '[${beats}]' }), sections);
        expect(html).toContain("<div class='chartBARCaption'>Own <span class='chartGlobalCaption'>[5]</span></div>");
        expect(html).toContain("<div class='chartLineCaption'>2. Own2 <span class='chartGlobalCaption'>[7]</span></div>");
    });

    test('stands alone when the caption width is none, and is skipped when blank', () => {
        const sections = [makeSection('Hidden', CAPTION_WIDTH.NONE, 5)];
        const withGlobal = printChart(createSongMock(sections, { globalCaption: 'G ${beats}' }), sections);
        expect(withGlobal).toContain("<div class='chartBARCaption'><span class='chartGlobalCaption'>G 5</span></div>");
        expect(withGlobal).not.toContain('Hidden');
        expect(printChart(createSongMock(sections, { globalCaption: '  \n ' }), sections)).not.toContain('chartBARCaption');
        expect(printChart(createSongMock(sections, {}), sections)).not.toContain('chartBARCaption');
    });

    test('respects Show captions', () => {
        const sections = [makeSection('Own', CAPTION_WIDTH.SHORT), makeSection('Own', CAPTION_WIDTH.NONE)];
        const html = printChart(createSongMock(sections, { showCaptions: false, globalCaption: 'G' }), sections);
        expect(html).not.toContain('chartBARCaption');
        expect(html).not.toContain('chartGlobalCaption');
    });

    test('plain text is escaped; only approved values are HTML', () => {
        const sections = [makeSection('', CAPTION_WIDTH.NONE)];
        const html = printChart(createSongMock(sections, { globalCaption: '<b>x</b>\nline2' }), sections);
        expect(html).toContain('&lt;b&gt;x&lt;/b&gt;<br>line2');
    });

    test('Chart Options has a Global Caption textarea in the right column after the Chart Names', () => {
        const html = printChartOptions(createSongMock([new Section()], { globalCaption: 'a<b' }));
        expect(html).toContain("<label class='songChartGlobalCaptionLabel' for='songChartGlobalCaptionTextarea'>Global Caption</label>");
        expect(html).toContain("id='songChartGlobalCaptionTextarea' class='songChartGlobalCaptionTextarea'");
        expect(html).toContain('>a&lt;b</textarea>');
        expect(html.indexOf('songChartHeadNamesTextarea')).toBeLessThan(html.indexOf('songChartGlobalCaptionTextarea'));
        expect(html.indexOf('sectionPrinterChartOptionsColumn--right')).toBeLessThan(html.indexOf('songChartGlobalCaptionTextarea'));
    });

    test('is persisted in the Song chartOptions and defaults to empty', () => {
        expect(new Song({ sections: [{}] }).chartOptions.globalCaption).toBe('');
        expect(new Song({ sections: [{}], chartOptions: { globalCaption: '${beats}' } }).chartOptions.globalCaption).toBe('${beats}');
        expect(new Song({ sections: [{}], chartOptions: { globalCaption: 7 } }).chartOptions.globalCaption).toBe('');
    });
});

describe('parameterized tokens in widgets', () => {
    test('isSafeWidgetToken accepts parameterized notes tokens with a plain ID only', () => {
        expect(core.isSafeWidgetToken('notesPlayed(P46_1)')).toBe(true);
        expect(core.isSafeWidgetToken('notesNamed(P46_1)')).toBe(true);
        expect(core.isSafeWidgetToken('notesRecByBeat(S6_2)')).toBe(true);
        expect(core.isSafeWidgetToken('notesRec()')).toBe(true);
        expect(core.isSafeWidgetToken('rootKey(P46_1)')).toBe(false);
        expect(core.isSafeWidgetToken('getSongName(P46_1)')).toBe(false);
        expect(core.isSafeWidgetToken('notesRec(<b>)')).toBe(false);
        expect(core.isSafeWidgetToken('notesRec(a(b))')).toBe(false);
    });

    test('the widget template check allows them', () => {
        expect(templateSets.checkChartWidgetTemplate('<b>${notesPlayed(P46_1)}</b> ${notesRecByBeat(P46_1)}')).toBe('');
        expect(templateSets.checkChartWidgetTemplate('${getSongName(P46_1)}')).not.toBe('');
    });
});

describe('Show chord line and split BAR font sizes', () => {
    test('chords: false drops the chord line from chart bars and the line chart, and the default keeps it', () => {
        const sections = [makeSection('', CAPTION_WIDTH.NONE)];
        expect(printChart(createSongMock(sections, {}), sections)).toContain('chartBARChord');
        expect(printChart(createSongMock(sections, { chords: false }), sections)).not.toContain('chartBARChord');
        expect(printLeadSheetLine(createSongMock(sections, {}), sections)).toContain('leadSheetLineBARChord');
        expect(printLeadSheetLine(createSongMock(sections, { chords: false }), sections)).not.toContain('leadSheetLineBARChord');
    });

    test('Global Caption still shows with the chord line off', () => {
        const sections = [makeSection('', CAPTION_WIDTH.NONE, 5)];
        const html = printChart(createSongMock(sections, { chords: false, globalCaption: '${beats}' }), sections);
        expect(html).toContain("<span class='chartGlobalCaption'>5</span>");
    });

    test('detail and caption font sizes are separate CSS variables', () => {
        const sections = [makeSection('', CAPTION_WIDTH.NONE)];
        const html = printChart(createSongMock(sections, { lineCaptionFontsize: '70%', barCaptionFontsize: '160%' }), sections);
        expect(html).toContain('--chart-bar-secondary-font-size:70%');
        expect(html).toContain('--chart-bar-caption-font-size:160%');
    });

    test('new chartOptions persist with defaults', () => {
        const options = new Song({ sections: [{}] }).chartOptions;
        expect(options.chords).toBe(true);
        expect(options.barCaptionFontsize).toBe('100%');
    });
});
