// Metres. Verified public dimensions and photograph-derived construction choices
// are documented separately in REFERENCES.md; this is an original concert grand.
export const SPEC = Object.freeze({
  name: 'Concert Grand 275',
  length: 2.75,
  width: 1.58,
  closedHeight: 1.03,
  front: -1.41,
  tail: 1.34,
  bodyFront: -.89,
  rimTop: 1.0,
  keyTop: .745,
  octave: .1651,
  whitePitch: .1651 / 7,
  keyGap: .0009,
  whiteLength: .15,
  keyFront: -1.371,
  blackBase: .0127,
  blackTop: .0095,
  blackLength: .095,
  blackRise: .014,
  lidAngle: 36,
});

export const isBlack = midi => [1,3,6,8,10].includes(midi % 12);

export function keyLayout() {
  const width=52*SPEC.whitePitch;
  const offsets={1:-.00195,3:.00195,6:-.0039,8:0,10:.0039};
  const layout=[];let white=0;
  for(let midi=21;midi<=108;midi++) {
    const black=isBlack(midi);
    const x=-width/2+(black ? white*SPEC.whitePitch+offsets[midi%12] : (white+.5)*SPEC.whitePitch);
    layout.push({midi,black,x});if(!black)white++;
  }
  return layout;
}
