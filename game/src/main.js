// main.js — bootstrap and the game loop. Fixed logical canvas (1280x800),
// scaled by CSS to the window; requestAnimationFrame drives the match.
import { VIEW } from './config.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { makeMatch, updateMatch } from './match.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const input = makeInput(canvas);
const audio = makeAudio();
const match = makeMatch();
const params = new URLSearchParams(window.location.search);
const shotMode = applyShot(match, params);

// Exposed for local play-testing only; the hosted game never reads it.
window.__streetSoccer = { match, input };

// In a screenshot state the match is frozen at its moment: no clock, no AI.
let last = performance.now();
let time = 0;
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  time += dt;
  if (!shotMode) updateMatch(match, input, audio, dt);
  render(ctx, match, time);
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') {
    const muted = audio.toggleMute();
    document.getElementById('status').textContent = muted ? 'Sound muted' : 'Sound on';
  }
  if (e.code === 'Enter' && match.phase === 'title') {
    input.anyKey = true;
  }
});

requestAnimationFrame(frame);
