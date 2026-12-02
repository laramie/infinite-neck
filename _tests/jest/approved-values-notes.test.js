import { jest } from '@jest/globals';

const approvedValues = await import('../../approved-values.js');

const note = (noteName) => ({ noteName });

const sectionNotesP46 = {
  namedNotes: { G: note('G'), Db: note('Db'), Empty: {} },
  playedNotes: [note('E'), { midinum: 60 }, note('E')],
  recordedNotes: {
    3: [note('C'), note('B'), note('A')],
    1: [note('Db')],
    2: [note('G'), note('Eb'), note('D'), note('G')],
    4: []
  }
};

const sectionNotesS6 = { namedNotes: { F: note('F') }, playedNotes: [], recordedNotes: {} };

const pitched = (noteName, midinum) => ({ noteName, midinum });
const sectionNotesP4 = {
  namedNotes: { G: note('G'), Db: note('Db') },
  playedNotes: [pitched('Gb', 66), pitched('C', 72), pitched('Gb', 54), pitched('Bb', 58), pitched('C', 60)],
  recordedNotes: { 2: [pitched('Gb', 66), pitched('C', 72)], 1: [pitched('Bb', 58), pitched('Bb', 58)] }
};
const sharpSection = { sharps: true, sectionNotesByTable: { tblP4_1: sectionNotesP4 } };
const flatSection = { sharps: false, sectionNotesByTable: { tblP4_1: sectionNotesP4 } };

const current = { sectionNotesByTable: { tblP46_1: sectionNotesP46, tblS6_1: sectionNotesS6, tblP4_1: sectionNotesP4 } };
const other = { sectionNotesByTable: { tblP46_1: sectionNotesS6, tblS6_1: sectionNotesP46 } };

const beatBox = (beat) => `<span class="noteRecBeatNumber">${beat}:</span>`;
const logged = [];

function useSong(visibleTunings = ['tblS6_1', 'tblP46_1']) {
  approvedValues.setApprovedValueProviders({
    getBPM: () => 120,
    getCurrentSection: () => current,
    getSectionsCurrentIndex: () => 0,
    getSong: () => ({
      getVisibleTunings: () => visibleTunings,
      getAllModelTableIDs: () => ['tblP46_1', 'tblS6_1', 'tblP4_1']
    }),
    addToUserLog: (subSystem, message) => logged.push([subSystem, message]),
    formatNoteNamesFunctions: (noteNames, section) => `[table ${noteNames.join(',')} sharps=${!!section?.sharps}]`
  });
}

beforeEach(() => {
  logged.length = 0;
  useSong();
});

describe('sprint 160 notes approved values', () => {
  test('first visible Instrument, flats form, in NOTE_NAMES_ARRAY order, no duplicates', () => {
    useSong(['tblP46_1', 'tblS6_1']);
    expect(approvedValues.resolveApprovedValue('notesNamed')).toBe('Db,G');
    expect(approvedValues.resolveApprovedValue('notesPlayed')).toBe('C,E');
    expect(approvedValues.resolveApprovedValue('notesRec')).toBe('A,B,C,Db,D,Eb,G');
    expect(approvedValues.resolveApprovedValue('notesRecByBeat'))
      .toBe(`${beatBox(1)}Db; ${beatBox(2)}D,Eb,G; ${beatBox(3)}A,B,C`);
  });

  test('base values use the first visible Instrument only', () => {
    expect(approvedValues.resolveApprovedValue('notesNamed')).toBe('F');
    expect(approvedValues.resolveApprovedValue('notesPlayed')).toBe('');
    expect(approvedValues.resolveApprovedValue('notesRecByBeat')).toBe('');
  });

  test('parameterized values pick the Instrument by ID', () => {
    expect(approvedValues.resolveApprovedValue('notesNamed(P46_1)')).toBe('Db,G');
    expect(approvedValues.resolveApprovedValue('notesRec(P46_1)')).toBe('A,B,C,Db,D,Eb,G');
    expect(approvedValues.resolveApprovedValue('notesPlayed(S6_1)')).toBe('');
    expect(logged).toEqual([]);
  });

  test('unknown Instrument ID resolves to empty string and warns in the User Log', () => {
    expect(approvedValues.resolveApprovedValue('notesRec(Nope_9)')).toBe('');
    expect(logged).toHaveLength(1);
    expect(logged[0][0]).toBe('ApprovedValues');
    expect(logged[0][1]).toContain('Nope_9');
  });

  test('expandApprovedTemplate accepts the argument form and leaves other parenthesized names alone', () => {
    expect(approvedValues.expandApprovedTemplate('[${notesNamed(P46_1)}]')).toBe('[Db,G]');
    expect(approvedValues.expandApprovedTemplate('${rootKey(P46_1)}')).toBe('${rootKey(P46_1)}');
    expect(approvedValues.expandApprovedTemplate('${notesNamed}')).toBe('F');
  });

  test('a context makes the values follow context.section', () => {
    expect(approvedValues.expandApprovedTemplate('${notesNamed(P46_1)}|${notesNamed}', { context: { section: other, sectionIndex: 1 } }))
      .toBe('F|Db,G');
  });

  test('/vdv listing and samples do not log and show no-instrument for parameterized forms', () => {
    const rows = approvedValues.listApprovedValues({ includeSamples: true });
    const param = rows.find((row) => row.name === 'notesPlayed(instrumentID)');
    expect(param.templatePattern).toBe('${notesPlayed(instrumentID)}');
    expect(param.sampleValue).toBe('no-instrument');
    expect(rows.find((row) => row.name === 'notesNamed').sampleValue).toBe('F');
    expect(logged).toEqual([]);
  });
});

describe('sprint 160 iteration 4: spelling and order parameters', () => {
  const resolve = (what, section = current) => approvedValues.resolveApprovedValue(what, { context: { section, sectionIndex: 0 } });

  test('three parameters: Instrument ID, spelling, order, with optional whitespace', () => {
    expect(resolve('notesPlayed(P4_1,flats,sort)')).toBe('Bb,C,Gb');
    expect(resolve('notesPlayed( P4_1 ,  flats ,sort )')).toBe('Bb,C,Gb');
    expect(resolve('notesPlayed(P4_1)')).toBe('Bb,C,Gb');
    expect(logged).toEqual([]);
  });

  test('spelling: flats and sharps force, spell follows the Section', () => {
    expect(resolve('notesPlayed(P4_1,sharps,sort)', flatSection)).toBe('A#,C,F#');
    expect(resolve('notesPlayed(P4_1,flats,sort)', sharpSection)).toBe('Bb,C,Gb');
    expect(resolve('notesPlayed(P4_1,spell,sort)', sharpSection)).toBe('A#,C,F#');
    expect(resolve('notesPlayed(P4_1,spell,sort)', flatSection)).toBe('Bb,C,Gb');
    expect(resolve('notesNamed(P4_1,sharps,sort)')).toBe('C#,G');
    expect(resolve('notesRec(P4_1,sharps,sort)')).toBe('A#,C,F#');
  });

  test('order for played notes: none/played keep persistence order, pitch is by midinum, dupes keeps repeats', () => {
    expect(resolve('notesPlayed(P4_1,flats,none)')).toBe('Gb,C,Bb');
    expect(resolve('notesPlayed(P4_1,flats,played)')).toBe('Gb,C,Bb');
    expect(resolve('notesPlayed(P4_1,flats,pitch)')).toBe('Gb,Bb,C');
    expect(resolve('notesPlayed(P4_1,flats,dupes)')).toBe('Gb,C,Gb,Bb,C');
    expect(resolve('notesPlayed(P4_1,sharps,none)')).toBe('F#,C,A#');
  });

  test('order for recorded notes follows the beats in order', () => {
    expect(resolve('notesRec(P4_1,flats,played)')).toBe('Bb,Gb,C');
    expect(resolve('notesRec(P4_1,flats,dupes)')).toBe('Bb,Bb,Gb,C');
    expect(resolve('notesRec(P4_1,flats,pitch)')).toBe('Bb,Gb,C');
    expect(resolve('notesRec(P4_1,flats,sort)')).toBe('Bb,C,Gb');
  });

  test('order within each beat of notesRecByBeat', () => {
    expect(resolve('notesRecByBeat(P4_1,flats,sort)')).toBe(`${beatBox(1)}Bb; ${beatBox(2)}C,Gb`);
    expect(resolve('notesRecByBeat(P4_1,flats,pitch)')).toBe(`${beatBox(1)}Bb; ${beatBox(2)}Gb,C`);
    expect(resolve('notesRecByBeat(P4_1,sharps,dupes)')).toBe(`${beatBox(1)}A#,A#; ${beatBox(2)}F#,C`);
  });

  test('notesNamed: pitch is sort, played/none/dupes are persistence order', () => {
    expect(resolve('notesNamed(P4_1,flats,sort)')).toBe('Db,G');
    expect(resolve('notesNamed(P4_1,flats,pitch)')).toBe('Db,G');
    expect(resolve('notesNamed(P4_1,flats,none)')).toBe('G,Db');
    expect(resolve('notesNamed(P4_1,flats,played)')).toBe('G,Db');
    expect(resolve('notesNamed(P4_1,flats,dupes)')).toBe('G,Db');
  });

  test('persistence order is kept when de-duping (first occurrence wins)', () => {
    expect(resolve('notesPlayed(P4_1,flats,none)')).not.toBe([...new Set(['Gb', 'C', 'Bb'])].sort().join(','));
    expect(resolve('notesPlayed(P4_1,flats,none)')).toBe('Gb,C,Bb');
  });

  test('two parameters, a bad spelling, a bad order, or too many: blank, with a User Log warning', () => {
    expect(resolve('notesPlayed(P4_1,sharps)')).toBe('');
    expect(logged).toHaveLength(1);
    expect(resolve('notesPlayed(P4_1,pretty,sort)')).toBe('');
    expect(resolve('notesPlayed(P4_1,flats,backwards)')).toBe('');
    expect(resolve('notesPlayed(P4_1,flats,sort,extra)')).toBe('');
    expect(resolve('notesPlayed(,flats,sort)')).toBe('');
    expect(logged).toHaveLength(5);
    expect(logged[1][1]).toContain('pretty');
  });

  test('expandApprovedTemplate takes the parameter lists, including whitespace', () => {
    expect(approvedValues.expandApprovedTemplate('[${notesRec(P4_1, sharps, pitch)}]', { context: { section: flatSection } })).toBe('[A#,F#,C]');
    expect(approvedValues.expandApprovedTemplate('${ notesPlayed(P4_1,  spell,pitch) }', { context: { section: sharpSection } })).toBe('F#,A#,C');
  });

  test('/vdv lists the three-parameter form without logging', () => {
    const rows = approvedValues.listApprovedValues({ includeSamples: true });
    const full = rows.find((row) => row.name === 'notesRecByBeat(instrumentID,spelling,order)');
    expect(full.sampleValue).toBe('no-instrument');
    expect(logged).toEqual([]);
  });
});

describe('sprint 160 iteration 5: pitchdupes and strings orders', () => {
  const onString = (noteName, midinum, row) => ({ noteName, midinum, row });
  // P4 rows 5..0, the lowest string is the highest cellrow.  The A on row 5 is higher in pitch than the notes of the strings above it.
  const stringNotes = {
    namedNotes: { G: note('G'), Db: note('Db') },
    playedNotes: [onString('Gb', 66, 1), onString('C', 72, 4), onString('E', 52, 5), onString('C', 60, 4), onString('E', 52, 5), onString('A', 81, 5)],
    recordedNotes: { 2: [onString('Gb', 66, 1), onString('E', 52, 5)], 1: [onString('C', 72, 4), onString('C', 60, 4), onString('A', 81, 5)] }
  };
  const section = { sharps: false, sectionNotesByTable: { tblP4_1: stringNotes } };
  const resolve = (what) => approvedValues.resolveApprovedValue(what, { context: { section, sectionIndex: 0 } });

  test('pitchdupes: midinum low to high, repeats kept', () => {
    expect(resolve('notesPlayed(P4_1,flats,pitchdupes)')).toBe('E,E,C,Gb,C,A');
    expect(resolve('notesPlayed(P4_1,flats,pitch)')).toBe('E,C,Gb,A');
  });

  test('strings: the lowest string on the page first, each string low to high, repeats kept', () => {
    expect(resolve('notesPlayed(P4_1,flats,strings)')).toBe('E,E,A,C,C,Gb');
  });

  test('strings: a high fret stays with its string, and the string order wins over pitch order', () => {
    const highFirst = { playedNotes: [onString('C', 72, 4), onString('A', 81, 5), onString('D', 50, 3)] };
    const high = { sharps: false, sectionNotesByTable: { tblP4_1: highFirst } };
    expect(approvedValues.resolveApprovedValue('notesPlayed(P4_1,flats,strings)', { context: { section: high, sectionIndex: 0 } })).toBe('A,C,D');
    expect(approvedValues.resolveApprovedValue('notesPlayed(P4_1,flats,pitchdupes)', { context: { section: high, sectionIndex: 0 } })).toBe('D,C,A');
  });

  test('recorded notes: the beats in order, then the order', () => {
    expect(resolve('notesRec(P4_1,flats,strings)')).toBe('E,A,C,C,Gb');
    expect(resolve('notesRec(P4_1,flats,pitchdupes)')).toBe('E,C,Gb,C,A');
    expect(resolve('notesRecByBeat(P4_1,flats,strings)')).toBe(`${beatBox(1)}A,C,C; ${beatBox(2)}E,Gb`);
  });

  test('named notes have no pitch or string, so both are note order', () => {
    expect(resolve('notesNamed(P4_1,flats,strings)')).toBe('Db,G');
    expect(resolve('notesNamed(P4_1,flats,pitchdupes)')).toBe('Db,G');
  });

  test('the new orders are accepted and listed in the error for a bad order', () => {
    expect(resolve('notesPlayed(P4_1,flats,backwards)')).toBe('');
    expect(logged[logged.length - 1][1]).toContain('pitchdupes, strings');
  });
});

describe('sprint 160 iteration 8: notesPlayedFunctions and notesNamedFunctions', () => {
  const resolve = (what, section = current) => approvedValues.resolveApprovedValue(what, { context: { section, sectionIndex: 0 } });

  test('no parameters: the first visible Instrument, flats, sort, drawn as the Functions table', () => {
    useSong(['tblP46_1', 'tblS6_1']);
    expect(approvedValues.resolveApprovedValue('notesPlayedFunctions')).toBe('[table C,E sharps=false]');
    expect(approvedValues.resolveApprovedValue('notesNamedFunctions')).toBe('[table Db,G sharps=false]');
  });

  test('one parameter picks the Instrument', () => {
    expect(resolve('notesPlayedFunctions(P4_1)')).toBe('[table Bb,C,Gb sharps=false]');
    expect(resolve('notesNamedFunctions(P4_1)')).toBe('[table Db,G sharps=false]');
  });

  test('three parameters apply spelling and order exactly as notesPlayed and notesNamed do', () => {
    expect(resolve('notesPlayedFunctions(P4_1,sharps,pitch)')).toBe('[table F#,A#,C sharps=false]');
    expect(resolve('notesPlayedFunctions( P4_1, spell, dupes )', sharpSection)).toBe('[table F#,C,F#,A#,C sharps=true]');
    expect(resolve('notesNamedFunctions(P4_1,flats,none)')).toBe('[table G,Db sharps=false]');
  });

  test('bad parameters give blank and a User Log warning; a missing Instrument too', () => {
    expect(resolve('notesPlayedFunctions(P4_1,flats)')).toBe('');
    expect(resolve('notesNamedFunctions(Nope_9)')).toBe('');
    expect(logged).toHaveLength(2);
  });

  test('there is no recorded-notes version', () => {
    expect(approvedValues.resolveApprovedValue('notesRecFunctions')).toBeUndefined();
  });

  test('/vdv lists the forms without logging', () => {
    const names = approvedValues.listApprovedValues({ includeSamples: true }).map((row) => row.name);
    expect(names).toEqual(expect.arrayContaining([
      'notesPlayedFunctions', 'notesPlayedFunctions(instrumentID)', 'notesPlayedFunctions(instrumentID,spelling,order)',
      'notesNamedFunctions', 'notesNamedFunctions(instrumentID)', 'notesNamedFunctions(instrumentID,spelling,order)'
    ]));
    expect(logged).toEqual([]);
  });
});
