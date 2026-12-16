// Quarter-bar positions in a 16-step phrase. Scale degrees follow each art style's
// current chord. The sequencer supplies its own tempo, swing, synths and music bus.
const phrases = {
  sea:    [[0, 4], [7, 6], [12, 2]],
  board:  [[0, 0], [3, 2], [6, 4], [10, 6], [14, 4]],
  garden: [[0, 2], [6, 4], [11, 8]],
  home:   [[2, 4], [8, 2], [13, 0]],
};
const scale = [0, 2, 4, 5, 7, 9, 11];
const glass = [[1, 1, 0.85], [2, 0.26, 0.44], [3.02, 0.1, 0.22]];
function note(key, degree) {
  return key + scale[degree % 7] + 12 * Math.floor(degree / 7);
}

export function playShorePhrase(arrangement, step, when, game) {
  if (!game || game.mode !== 'play' || game.paused || game.shop.open || document.hidden) return;
  const { bar, s, sec, pb } = arrangement.where(step);
  const lane = game.deliveryRun.zone;
  const part = game.fill < 0.001 ? 'sea' : lane === 'boardwalk' ? 'board' : lane === 'shelter' ? 'garden' : 'home';
  // Leave half of the empty-handed bars open for the existing melody and surf.
  if (part === 'sea' && bar % 2) return;
  const root = (sec === 'A' ? arrangement.progA : arrangement.progB)[pb];
  const voices = arrangement.v, out = arrangement.out;
  if (part === 'garden' && s === 0 && bar % 2 === 0) {
    const chord = [0, 2, 6].map(d => note(arrangement.key, root + d));
    voices.pad(out, when, chord, arrangement.spb * arrangement.stepDur(), 0.028,
      { type: 'triangle', cutoff: 1200, attack: 0.55, release: 0.8, detune: 5 });
  }
  for (const [position, degree] of phrases[part]) {
    if (s !== Math.round(position * arrangement.spb / 16)) continue;
    const answer = bar % 4 >= 2 && position >= 8 ? 2 : 0;
    const pitch = note(arrangement.key, root + degree + answer);
    if (part === 'board') {
      voices.pluck(out, when, pitch, 0.077, { type: 'triangle', decay: 0.47, bright: 5, octaveSine: 0.16 });
    } else {
      voices.mallet(out, when, pitch + (part === 'sea' ? 12 : 0), part === 'home' ? 0.046 : 0.063, glass, 0.05);
    }
  }
}
