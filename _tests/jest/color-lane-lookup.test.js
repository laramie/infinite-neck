import { Note } from '../../Note.js';
import {
    createLookupContext, lookupUserColorClass, lookupUserColorClassByClass, lookupClassForNote,
    getAllRegisteredColorClasses, laneClassOf
} from '../../colorFunctions.js';

// Sprint 159 Iteration 5: NamedNote and SingleNote resolve their own class; every other style uses Combined.
const colorDict = {
    note1: { colorClass: 'noteRed1', colorClassNamed: 'noteRed1 noteBorderArtCelticBlack', colorClassSingle: 'noteRed1 noteBorderA' },
    note2: { colorClass: 'noteBlue2', colorClassSingle: 'noteBlue2 noteBorderB' },
    note3: { colorClass: 'noteGreen3' }
};
const context = (extra = {}) => createLookupContext({ colorDict, autoColor: false, autoColorHighlight: false, ...extra });

describe('lane resolution in the lookups', () => {
    test('laneClassOf picks the lane for Named and Single, Combined for the rest, and falls back to Combined', () => {
        expect(laneClassOf(colorDict.note1, Note.STYLENUM_NAMED)).toBe('noteRed1 noteBorderArtCelticBlack');
        expect(laneClassOf(colorDict.note1, Note.STYLENUM_SINGLE)).toBe('noteRed1 noteBorderA');
        [Note.STYLENUM_TINY, Note.STYLENUM_BEND, Note.STYLENUM_FINGERING, Note.STYLENUM_MIDIPITCHES, undefined].forEach((styleNum) => {
            expect(laneClassOf(colorDict.note1, styleNum)).toBe('noteRed1');
        });
        expect(laneClassOf(colorDict.note2, Note.STYLENUM_NAMED)).toBe('noteBlue2');
        expect(laneClassOf(colorDict.note3, Note.STYLENUM_SINGLE)).toBe('noteGreen3');
        expect(laneClassOf(undefined, Note.STYLENUM_NAMED)).toBeUndefined();
    });
    test('manual lookup resolves by the note style', () => {
        const named = { colorClass: 'note1', styleNum: Note.STYLENUM_NAMED };
        const single = { colorClass: 'note1', styleNum: Note.STYLENUM_SINGLE };
        const tiny = { colorClass: 'note1', styleNum: Note.STYLENUM_TINY };
        expect(lookupUserColorClass(named, context())).toBe('noteRed1 noteBorderArtCelticBlack');
        expect(lookupUserColorClass(single, context())).toBe('noteRed1 noteBorderA');
        expect(lookupUserColorClass(tiny, context())).toBe('noteRed1');
    });
    test('a class that is not a role is returned as is, and the role buttons get Combined', () => {
        expect(lookupUserColorClass({ colorClass: 'noteBlue5', styleNum: Note.STYLENUM_NAMED }, context())).toBe('noteBlue5');
        expect(lookupUserColorClassByClass('note1', context())).toBe('noteRed1');
    });
    test('AutoColor resolves by the note style too', () => {
        // rootID 0 is note A; function 1 is note1.
        const auto = context({ autoColor: true, rootID: 0, rootIDLead: 0 });
        expect(lookupClassForNote({ noteName: 'A', styleNum: Note.STYLENUM_NAMED }, auto).colorClass).toBe('noteRed1 noteBorderArtCelticBlack');
        expect(lookupClassForNote({ noteName: 'A', styleNum: Note.STYLENUM_SINGLE }, auto).colorClass).toBe('noteRed1 noteBorderA');
        expect(lookupClassForNote({ noteName: 'A', styleNum: Note.STYLENUM_TINY }, auto).colorClass).toBe('noteRed1');
    });
    test('the registered classes include the lane classes, so highlight stripping removes them', () => {
        const all = getAllRegisteredColorClasses({ colorDict }).split(' ');
        ['noteRed1', 'noteBorderArtCelticBlack', 'noteBorderA', 'noteBorderB', 'noteBlue2', 'noteGreen3'].forEach((c) => {
            expect(all).toContain(c);
        });
    });
});
