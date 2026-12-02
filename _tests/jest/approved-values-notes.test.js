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

const current = { sectionNotesByTable: { tblP46_1: sectionNotesP46, tblS6_1: sectionNotesS6 } };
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
      getAllModelTableIDs: () => ['tblP46_1', 'tblS6_1']
    }),
    addToUserLog: (subSystem, message) => logged.push([subSystem, message])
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
