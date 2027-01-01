import {
  buildChartInputHtml,
  buildChordSuggestionCatalog,
  buildModeSuggestionCatalog,
  createChartInputController,
  cycleSuggestion,
  filterChartInputSuggestions,
  formatSuggestionColumns,
  getDefaultChordTypeSymbols,
  parseNewSectionCommand
} from '../../ChartInput.js';

describe('Chart Input default chord catalog includes no5 forms (Sprint 161 it4)', () => {
  test('getDefaultChordTypeSymbols adds a no5 form for every type that has a perfect fifth', () => {
    const symbols = getDefaultChordTypeSymbols();

    expect(symbols).toEqual(expect.arrayContaining(['maj7', 'maj7no5', 'm7no5', 'M']));
    expect(symbols).not.toContain('5no5');
  });

  test('typing Cma suggests Cmaj7 and typing Cmaj7no5 in full finds it', () => {
    const catalog = buildChordSuggestionCatalog();

    expect(filterChartInputSuggestions('Cma', catalog, 'chord').map((entry) => entry.value)).toContain('Cmaj7');
    expect(filterChartInputSuggestions('Cmaj7no5', catalog, 'chord').map((entry) => entry.value)).toContain('Cmaj7no5');
  });
});

describe('Chart Input suggestion helpers', () => {
  test('panel markup includes current chart chord and mode spans', () => {
    const html = buildChartInputHtml();

    expect(html).toContain("class='chartInputCurrentValues'");
    expect(html).toContain("class='lblSectionChartChord'");
    expect(html).toContain("class='lblSectionMode'");
    expect(html.indexOf("class='chartInputCurrentValues'")).toBeLessThan(html.indexOf("id='chartInputSuggestions'"));
  });

  test('empty input and bare root do not show full suggestion catalog', () => {
    const catalog = buildChordSuggestionCatalog({ chordTypes: ['M', 'm7'], noteNamesFlat: ['C'], noteNamesSharp: [] });

    expect(filterChartInputSuggestions('', catalog, 'chord')).toEqual([]);
    expect(filterChartInputSuggestions('C', catalog, 'chord')).toEqual([]);
  });

  test('rooted chord input filters matching chord suggestions', () => {
    const catalog = buildChordSuggestionCatalog({ chordTypes: ['M', 'm', 'm7', 'maj7'], noteNamesFlat: ['C'], noteNamesSharp: [] });

    const suggestions = filterChartInputSuggestions('Cm', catalog, 'chord');

    expect(suggestions.map((entry) => entry.value)).toEqual(expect.arrayContaining(['Cm', 'Cm7']));
    expect(suggestions[0].value).toBe('Cm');
  });

  test('rooted major chord input is restricted to the typed key', () => {
    const catalog = buildChordSuggestionCatalog({ chordTypes: ['M', 'M7', 'm'], noteNamesFlat: ['A', 'Bb', 'C', 'Db'], noteNamesSharp: ['C#'] });

    const suggestions = filterChartInputSuggestions('CM', catalog, 'chord');
    const values = suggestions.map((entry) => entry.value);

    expect(values).toContain('CM');
    expect(values).toContain('CM7');
    expect(values).not.toContain('AM');
    expect(values).not.toContain('BbM');
    expect(values).not.toContain('C#M');
    expect(suggestions.every((entry) => entry.root === 'C' || entry.value === 'none')).toBe(true);
  });

  test('new-section easter egg parses key and lead-key forms', () => {
    expect(parseNewSectionCommand('!')).toEqual(expect.objectContaining({
      display: 'Create new Section in Key of C',
      keyName: 'C',
      keyID: 3,
      leadKeyName: '',
      leadKeyID: -1
    }));
    expect(parseNewSectionCommand('!C')).toEqual(expect.objectContaining({
      display: 'Create new Section in Key of C',
      keyName: 'C',
      keyID: 3,
      leadKeyID: -1
    }));
    expect(parseNewSectionCommand('!/c')).toEqual(expect.objectContaining({
      display: 'Create new Section in Key of C',
      keyName: 'C',
      keyID: 3,
      leadKeyID: -1
    }));
    expect(parseNewSectionCommand('!f/c')).toEqual(expect.objectContaining({
      display: 'Create new Section in Key of C with LeadKey of F',
      keyName: 'C',
      keyID: 3,
      leadKeyName: 'F',
      leadKeyID: 8
    }));
    expect(parseNewSectionCommand('!F/')).toEqual(expect.objectContaining({
      display: 'Create new Section in Key of C with LeadKey of F',
      keyName: 'C',
      leadKeyName: 'F'
    }));
  });

  test('new-section easter egg appears as a chord suggestion only', () => {
    const chordSuggestions = filterChartInputSuggestions('!F/C', [], 'chord');
    const modeSuggestions = filterChartInputSuggestions('!F/C', [], 'mode');

    expect(chordSuggestions).toHaveLength(1);
    expect(chordSuggestions[0]).toEqual(expect.objectContaining({
      action: 'newSection',
      display: 'Create new Section in Key of C with LeadKey of F',
      keyID: 3,
      leadKeyID: 8
    }));
    expect(modeSuggestions).toEqual([]);
  });

  test('enter accepts the highlighted value and rotates focus between fields', () => {
    const hadDocument = Object.hasOwn(globalThis, 'document');
    const previousDocument = globalThis.document;
    const listeners = {};
    const section = { rootID: 3, sharps: false, chartChord: '', chartMode: '' };
    const suggestionHost = { innerHTML: '' };
    const container = { innerHTML: '' };
    const fields = {};
    let newSectionArgs = null;

    function createField(kind) {
      return {
        value: '',
        selectCount: 0,
        selectedValue: '',
        dataset: { chartInputKind: kind },
        classList: { contains: (className) => className === 'chartInputField' },
        focus() { globalThis.document.activeElement = this; },
        select() {
          this.selectCount += 1;
          this.selectedValue = this.value;
        }
      };
    }

    fields['#txtChartInputChord'] = createField('chord');
    fields['#txtChartInputMode'] = createField('mode');

    globalThis.document = {
      activeElement: null,
      querySelector(selector) {
        return selector === '#divChartInputTab' ? container : fields[selector] || null;
      },
      getElementById(id) {
        return id === 'chartInputSuggestions' ? suggestionHost : null;
      },
      addEventListener(type, listener) {
        listeners[type] = listener;
      }
    };

    try {
      const controller = createChartInputController({
        getSong: () => ({ getCurrentSection: () => section }),
        getSectionsCurrentIndex: () => 0,
        linkToSectionChartChord: (index, value) => { section.chartChord = value; },
        linkToSectionChartMode: (index, value) => { section.chartMode = value; },
        createNewSectionAfterCurrent: (args) => {
          newSectionArgs = args;
          section.chartChord = '';
          section.chartMode = '';
        }
      });

      controller.ensurePanel();
      const chordField = fields['#txtChartInputChord'];
      const modeField = fields['#txtChartInputMode'];
      let prevented = false;

      modeField.focus();
      controller.focusChordField();
      expect(globalThis.document.activeElement).toBe(chordField);

      chordField.focus();
      chordField.value = 'CM';
      controller.updateSuggestionsForField(chordField);
      listeners.keydown({ key: 'Enter', target: chordField, preventDefault: () => { prevented = true; } });

      expect(prevented).toBe(true);
      expect(section.chartChord).toBe('CM');
      expect(globalThis.document.activeElement).toBe(modeField);
      expect(modeField.selectCount).toBe(1);
      expect(modeField.selectedValue).toBe('');

      modeField.value = 'C major';
      controller.updateSuggestionsForField(modeField);
      listeners.keydown({ key: 'Enter', target: modeField, preventDefault: () => {} });

      expect(section.chartMode).toBe('C major');
      expect(globalThis.document.activeElement).toBe(chordField);
      expect(chordField.selectCount).toBe(1);
      expect(chordField.selectedValue).toBe('CM');

      chordField.value = '!F/C';
      controller.updateSuggestionsForField(chordField);
      listeners.keydown({ key: 'Enter', target: chordField, preventDefault: () => {} });

      expect(newSectionArgs).toEqual({ rootID: 3, rootIDLead: 8 });
      expect(chordField.value).toBe('');
      expect(globalThis.document.activeElement).toBe(chordField);
      expect(modeField.selectCount).toBe(1);
    } finally {
      if (hadDocument) {
        globalThis.document = previousDocument;
      } else {
        delete globalThis.document;
      }
    }
  });

  test('mode compact input finds spaced mode suggestion', () => {
    const catalog = buildModeSuggestionCatalog({
      modeOptions: [{ value: 'minor pentatonic' }, { value: 'major' }],
      noteNamesFlat: ['C'],
      noteNamesSharp: []
    });

    const suggestions = filterChartInputSuggestions('Cminorpentatonic', catalog, 'mode');

    expect(suggestions.map((entry) => entry.value)).toContain('C minor pentatonic');
  });

  test('mode-only input applies current section root for suggestions', () => {
    const catalog = buildModeSuggestionCatalog({
      modeOptions: [{ value: 'minor pentatonic' }, { value: 'major' }],
      noteNamesFlat: ['C'],
      noteNamesSharp: []
    });

    const suggestions = filterChartInputSuggestions('minor pent', catalog, 'mode', { section: { rootID: 3, sharps: false } });

    expect(suggestions[0].value).toBe('C minor pentatonic');
  });

  test('chord suffix-only input applies current section root for suggestions', () => {
    const catalog = buildChordSuggestionCatalog({ chordTypes: ['M', 'm7'], noteNamesFlat: ['C'], noteNamesSharp: [] });

    const suggestions = filterChartInputSuggestions('m7', catalog, 'chord', { section: { rootID: 3, sharps: false } });

    expect(suggestions[0].value).toBe('Cm7');
  });

  test('current section sharp preference is used for suffix-only suggestions', () => {
    const catalog = buildChordSuggestionCatalog({ chordTypes: ['m7'], noteNamesFlat: ['Db'], noteNamesSharp: ['C#'] });

    const suggestions = filterChartInputSuggestions('m7', catalog, 'chord', { section: { rootID: 4, sharps: true } });

    expect(suggestions[0].value).toBe('C#m7');
  });

  test('explicit none can be selected after typing a prefix', () => {
    const catalog = buildModeSuggestionCatalog({ modeOptions: [{ value: 'major' }], noteNamesFlat: ['C'], noteNamesSharp: [] });

    const suggestions = filterChartInputSuggestions('n', catalog, 'mode', { section: { rootID: 3 } });

    expect(suggestions[0].value).toBe('none');
  });

  test('cycling wraps and empty suggestions are ignored', () => {
    expect(cycleSuggestion(-1, [])).toBe(-1);
    expect(cycleSuggestion(-1, [{ value: 'CM' }, { value: 'Cm' }])).toBe(0);
    expect(cycleSuggestion(0, [{ value: 'CM' }, { value: 'Cm' }])).toBe(1);
    expect(cycleSuggestion(1, [{ value: 'CM' }, { value: 'Cm' }])).toBe(0);
  });

  test('suggestion columns use five rows unless more than five columns are needed', () => {
    const suggestions = Array.from({ length: 26 }, (_, index) => ({ value: `C${index}`, display: `C${index}` }));

    const columns = formatSuggestionColumns(suggestions, 0);

    expect(columns).toHaveLength(5);
    expect(columns[0]).toHaveLength(6);
    expect(columns[4]).toHaveLength(2);
  });
});
