import { getDefaultTheme, getThemes, getWidget_SelectThemes, installUserTheme } from '../../themeFunctions.js';

describe('themeFunctions baseline contracts', () => {
    test('getDefaultTheme returns the Default theme object', () => {
        const themes = getThemes();
        const def = getDefaultTheme();

        expect(def).toBe(themes.Default);
        expect(def).toBeTruthy();
        expect(def.id).toBe('Default');
        expect(def.caption).toBe('Default');
    });

    test('themes registry contains multiple themes with ids', () => {
        const themes = getThemes();
        const ids = Object.keys(themes);

        expect(ids.length).toBeGreaterThan(3);
        ids.forEach((id) => {
            expect(themes[id]).toHaveProperty('id');
            expect(themes[id].id).toBe(id);
            expect(themes[id]).toHaveProperty('caption');
        });
    });

    test('themes expose corrected key font contrast pairs for representative variants', () => {
        const themes = getThemes();

        expect(themes.Default.noteWhiteKeyFontColor).toBe('black');
        expect(themes.Default.noteBlackKeyFontColor).toBe('white');
        expect(themes.Reverse.noteWhiteKeyFontColor).toBe('white');
        expect(themes.Reverse.noteBlackKeyFontColor).toBe('black');
        expect(themes.Matrix.noteWhiteKeyFontColor).toBe('chartreuse');
        expect(themes.Matrix.noteBlackKeyFontColor).toBe('chartreuse');
    });

    test('default theme still defines spacing inputs used by piano skeuomorphic insets', () => {
        const themes = getThemes();

        expect(themes.Default.notePadding).toBe('8pt');
        expect(themes.Default.cellSpacing).toBe('6pt');
    });

    test('Sprint 159: only the Note Art theme turns on note borders, and it closes the gaps between frames', () => {
        const themes = getThemes();

        // Default carries an explicit "0" so switching away from Note Art resets the Note Border Scale control.
        expect(themes.Default.noteBorderScale).toBe('0');
        const withBorders = Object.values(themes).filter((t) => Number(t.noteBorderScale) > 0).map((t) => t.id);
        expect(withBorders).toEqual(['NoteArt']);

        const art = themes.NoteArt;
        expect(art.caption).toBe('Note Art');
        ['noteRadius', 'notePadding'].forEach((key) => {
            expect(art[key]).toBe('0');
        });
        // cellSpacing needs the unit: a bare 0 makes the face diamonds render as unmoved squares
        expect(art.cellSpacing).toBe('0pt');
        // namedNoteRadius feeds calc() for left/right offsets in infinite-neck.css, where a bare 0 is not a length
        expect(art.namedNoteRadius).toBe('0%');
        expect(art.singleNoteShrink).toBe('0%');
        expect(art.singleNoteShadowColor).toBe('transparent');
        // not an edit of Wite-Out: that theme must keep its spacing for the Songs that use it
        expect(themes.WiteOut.notePadding).toBe('12pt');
        expect(themes.WiteOut.noteBorderScale).toBeUndefined();
    });

    test('getWidget_SelectThemes includes all theme ids in the select HTML', () => {
        const themes = getThemes();
        const widget = getWidget_SelectThemes();

        expect(widget).toContain("<select class='selThemesClass' id='selThemes'");

        Object.keys(themes).forEach((id) => {
            expect(widget).toContain("value='" + id + "'");
        });
    });

    test('installUserTheme keeps the runtime USER slot addressable as USER', () => {
        const runtimeUserTheme = installUserTheme({
            id: 'Matrix-Matrix',
            caption: 'Matrix+Matrix ',
            noteRadius: '12%'
        });

        expect(runtimeUserTheme.id).toBe('USER');
        expect(runtimeUserTheme.caption).toBe('USER');
        expect(runtimeUserTheme.noteRadius).toBe('12%');
        expect(getThemes().USER).toEqual(runtimeUserTheme);
    });
});
