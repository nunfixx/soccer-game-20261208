// shots.js — screenshot states for the maker's own captures: a query such
// as ?shot=goal&seed=1 puts the game into a fixed, photogenic moment with
// no input needed. The normal game never reads these parameters.
import { PITCH, TEAMS } from './config.js';
import { nearestToBall } from './players.js';

function setScore(match, a, b) {
  match.score = [a, b];
}

function refreshActive(match) {
  match.active = nearestToBall(match.teams[0], match.ball);
}

function placeTeam(match, teamIndex, spots) {
  const team = match.teams[teamIndex];
  spots.forEach(([x, y], i) => {
    if (!team[i]) return;
    team[i].x = PITCH.x + x * PITCH.width;
    team[i].y = PITCH.y + y * PITCH.height;
  });
}

function placeBallAt(match, fx, fy) {
  match.ball.x = PITCH.x + fx * PITCH.width;
  match.ball.y = PITCH.y + fy * PITCH.height;
  match.ball.vx = 0;
  match.ball.vy = 0;
}

export function applyShot(match, params) {
  const shot = params.get('shot');
  if (!shot) return false;

  if (shot === 'kickoff') {
    match.phase = 'play';
    match.phaseTime = 0;
    match.clock = 180;
    setScore(match, 0, 0);
    match.banner = 'KICK OFF';
    match.bannerSub = 'EMBER FOXES vs AZURE SHARKS';
    refreshActive(match);
    return true;
  }

  if (shot === 'attack') {
    // Foxes pressing the Sharks' box, ball at the forward's feet.
    match.phase = 'play';
    match.phaseTime = 0;
    match.clock = 72; // 01:12 left
    setScore(match, 1, 0);
    match.banner = '';
    placeTeam(match, 0, [[0.06, 0.5], [0.3, 0.22], [0.3, 0.78], [0.58, 0.5], [0.78, 0.44]]);
    placeTeam(match, 1, [[0.94, 0.5], [0.76, 0.3], [0.74, 0.72], [0.6, 0.62], [0.52, 0.4]]);
    placeBallAt(match, 0.8, 0.46);
    match.ball.lastTouch = 0;
    match.ball.vx = 120;
    match.ball.vy = 40;
    refreshActive(match);
    return true;
  }

  if (shot === 'goal') {
    // The moment just after a Foxes goal: banner, confetti, celebrating crowd.
    match.phase = 'goal';
    match.phaseTime = 1.1;
    match.clock = 47;
    setScore(match, 2, 0);
    match.goalTeam = 0;
    match.banner = 'GOAL!';
    match.bannerSub = 'EMBER FOXES SCORE — 2 : 0';
    placeTeam(match, 0, [[0.06, 0.5], [0.32, 0.25], [0.34, 0.75], [0.62, 0.45], [0.86, 0.5]]);
    placeTeam(match, 1, [[0.94, 0.5], [0.78, 0.3], [0.76, 0.7], [0.62, 0.6], [0.55, 0.38]]);
    placeBallAt(match, 0.97, 0.5);
    const colors = ['#ffd23e', '#ff5533', '#ffffff', '#2e7dff', '#7ee7ff'];
    for (let i = 0; i < 90; i++) {
      match.confetti.push({
        x: PITCH.x + PITCH.width * (0.82 + Math.random() * 0.16),
        y: PITCH.y + PITCH.height * (0.15 + Math.random() * 0.5),
        vx: (Math.random() - 0.5) * 160,
        vy: 40 + Math.random() * 160,
        color: colors[i % colors.length],
        size: 4 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 8,
      });
    }
    refreshActive(match);
    return true;
  }

  if (shot === 'fulltime') {
    match.phase = 'fulltime';
    match.phaseTime = 2;
    match.clock = 0;
    setScore(match, 2, 1);
    match.shots = [9, 6];
    match.possession = [104, 76];
    match.banner = '';
    placeTeam(match, 0, [[0.06, 0.5], [0.3, 0.25], [0.32, 0.75], [0.55, 0.5], [0.72, 0.45]]);
    placeTeam(match, 1, [[0.94, 0.5], [0.72, 0.3], [0.74, 0.7], [0.58, 0.55], [0.5, 0.4]]);
    placeBallAt(match, 0.5, 0.5);
    refreshActive(match);
    return true;
  }

  return false;
}
