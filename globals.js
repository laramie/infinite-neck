import { applyCustomChords } from './CustomChords.js';

var gSong = null;  //constructed in document ready.
	
export function getSong(){
    return gSong;
}
export function setSong(song){
    gSong = song;
    // Sprint 161 it7: Tonal's chord dictionary is global, so it follows the current Song (built-ins + this Song's custom chords).
    const { skipped } = applyCustomChords(song?.customChords);
    skipped.forEach(({ chord, message }) => console.warn(`Custom chord "${chord.name}" skipped: ${message}`));
}
