# Sort chords in pitch order when sending to detect

This is wrong:
```
Eb,G,D,Bb
 
noteRoot:E♭»
E♭,Bb,D,Eb,G:

S
```
- Not sure if the flat character is going to tonal
- Gets sorted in "note order" (A,Bb,B....G,Ab) not pitch order

See: [chat note about sorting before calling detect](./sort-before-suggest.txt)