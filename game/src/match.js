// match.js — the match itself: phases, the clock, the score, restarts, and
// who kicks the ball. Physics lives in ball.js, movement in players.js;
// this file decides what the game means.
import { BALL, MATCH, PITCH, PLAYER, TEAMS } from './config.js';
import { makeBall, placeBall, kickBall, stepBall } from './ball.js';
import {
  makeTeam, nearestToBall, stepAiPlayer, stepControlledPlayer,
  separatePlayers, dribbleContact,
} from './players.js';

export function makeMatch() {
  const match = {
    phase: 'title', // title | play | goal | deadball | fulltime
    phaseTime: 0,
    clock: MATCH.durationSeconds,
    score: [0, 0],
    teams: [makeTeam(0), makeTeam(1)],
    ball: makeBall(),
    active: null, // the Foxes player the user drives
    banner: '',
    bannerSub: '',
    restart: null, // { label, team } while a dead ball waits
    goalTeam: -1,
    confetti: [], // { x, y, vx, vy, color, size, rot }
    possession: [0, 0], // seconds each team last touched the ball
    shots: [0, 0],
    grace: 0, // seconds after a kick-off during which nobody chases the ball
  };
  resetPositions(match);
  match.active = nearestToBall(match.teams[0], match.ball);
  return match;
}

function resetPositions(match) {
  for (const team of match.teams) {
    for (const p of team) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0;
      p.vy = 0;
      p.stamina = PLAYER.staminaMax;
      p.cool = 0;
    }
  }
  placeBall(match.ball, PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2);
  match.ball.lastTouch = 0;
}

function kickoff(match, teamIndex) {
  resetPositions(match);
  match.ball.lastTouch = teamIndex;
  // The kick-off taker stands on the ball; a teammate waits just behind.
  const taker = match.teams[teamIndex][4]; // the forward
  taker.x = match.ball.x - (TEAMS[teamIndex].home ? 24 : -24);
  taker.y = match.ball.y;
  match.phase = 'play';
  match.phaseTime = 0;
  match.banner = '';
  match.restart = null;
  match.grace = 0.9; // a beat to take the kick-off before anyone chases
}

function spawnConfetti(match, x, y) {
  const colors = ['#ffd23e', '#ff5533', '#ffffff', '#2e7dff', '#7ee7ff', '#ff66aa'];
  for (let i = 0; i < 160; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 120 + Math.random() * 340;
    match.confetti.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 180,
      color: colors[i % colors.length],
      size: 4 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 12,
    });
  }
}

function stepConfetti(match, dt) {
  for (const c of match.confetti) {
    c.vy += 520 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += c.vr * dt;
  }
  match.confetti = match.confetti.filter((c) => c.y < 820 && c.x > -20 && c.x < 1300);
}

// Where a dead ball restarts, and who takes it.
function planRestart(match, event) {
  const outTeam = event.team; // who touched it last
  const other = 1 - outTeam;
  const cx = PITCH.x + PITCH.width / 2;
  const cy = PITCH.y + PITCH.height / 2;
  const mouthTop = PITCH.y + (PITCH.height - PITCH.goalMouth) / 2;
  const mouthBottom = mouthTop + PITCH.goalMouth;

  if (event.edge === 'top' || event.edge === 'bottom') {
    // Throw-in for the team that did not touch it last.
    const y = event.edge === 'top' ? PITCH.y + 14 : PITCH.y + PITCH.height - 14;
    return {
      label: 'THROW-IN',
      team: other,
      x: Math.min(Math.max(match.ball.x, PITCH.x + 40), PITCH.x + PITCH.width - 40),
      y,
    };
  }
  // Goal line, outside the mouth: corner if the attacker touched it last,
  // goal kick if the defender did. Team 1 attacks the left goal, team 0 the right.
  const leftGoal = event.edge === 'left';
  const attackingTeam = leftGoal ? 1 : 0;
  if (outTeam === attackingTeam) {
    // Goal kick: the keeper takes it from the edge of the six-yard box.
    const gx = leftGoal ? PITCH.x + 90 : PITCH.x + PITCH.width - 90;
    return { label: 'GOAL KICK', team: 1 - attackingTeam, x: gx, y: cy, keeper: true };
  }
  // Corner: the attacking team takes it from the corner arc.
  const cornerX = leftGoal ? PITCH.x + 14 : PITCH.x + PITCH.width - 14;
  const cornerY = match.ball.y < cy ? PITCH.y + 14 : PITCH.y + PITCH.height - 14;
  return { label: 'CORNER', team: attackingTeam, x: cornerX, y: cornerY };
}

function applyRestart(match, plan) {
  placeBall(match.ball, plan.x, plan.y);
  match.ball.lastTouch = plan.team;
  const taker = plan.keeper
    ? match.teams[plan.team][0]
    : nearestToBall(match.teams[plan.team], match.ball);
  const dir = TEAMS[plan.team].home ? 1 : -1;
  taker.x = plan.x - dir * 26;
  taker.y = Math.min(Math.max(plan.y, PITCH.y + 30), PITCH.y + PITCH.height - 30);
  taker.vx = 0;
  taker.vy = 0;
}

// An AI player with the ball at its feet: shoot if close to goal, else pass
// upfield to a teammate, else clear it down the wing.
function aiKick(match, p) {
  const ball = match.ball;
  const team = TEAMS[p.team];
  const goalX = team.home ? PITCH.x + PITCH.width : PITCH.x;
  const goalY = PITCH.y + PITCH.height / 2;
  const distGoal = Math.hypot(goalX - ball.x, goalY - ball.y);
  const mates = match.teams[p.team].filter((m) => m !== p);

  if (distGoal < 330) {
    const aimY = goalY + (Math.random() - 0.5) * 110;
    kickBall(ball, goalX - ball.x, aimY - ball.y, BALL.shootPower, p.team);
    match.shots[p.team]++;
    return 'shoot';
  }
  // Pass to the teammate furthest upfield who is reasonably open.
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const upfield = (m.x - ball.x) * (team.home ? 1 : -1);
    const d = Math.hypot(m.x - ball.x, m.y - ball.y);
    const score = upfield - d * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  if (best) {
    kickBall(ball, best.x - ball.x, best.y - ball.y, BALL.passPower, p.team);
    return 'pass';
  }
  kickBall(ball, team.home ? 1 : -1, (Math.random() - 0.5) * 0.6, BALL.shootPower * 0.8, p.team);
  return 'clear';
}

function userKick(match, input, audio) {
  const p = match.active;
  const ball = match.ball;
  if (!p) return;
  const d = Math.hypot(ball.x - p.x, ball.y - p.y);
  if (d > PLAYER.kickRange + 14) return; // too far from the ball to kick
  const team = TEAMS[p.team];
  const goalX = team.home ? PITCH.x + PITCH.width : PITCH.x;
  const goalY = PITCH.y + PITCH.height / 2;

  if (input.shootPressed) {
    // Shoot: toward the cursor when the shot came from a click, else at goal.
    let tx = goalX;
    let ty = goalY + (Math.random() - 0.5) * 100;
    if (input.shootFromMouse) {
      tx = input.mouseX;
      ty = input.mouseY;
    }
    kickBall(ball, tx - ball.x, ty - ball.y, BALL.shootPower, p.team);
    match.shots[p.team]++;
    audio.kick();
  } else if (input.passPressed) {
    // Pass to the teammate best aligned with where the player faces / aims.
    const aimX = input.mouseSeen ? input.mouseX : p.x + p.facing * 100;
    const aimY = input.mouseSeen ? input.mouseY : p.y;
    let best = null;
    let bestScore = -Infinity;
    for (const m of match.teams[p.team]) {
      if (m === p) continue;
      const dx = m.x - ball.x;
      const dy = m.y - ball.y;
      const d2 = Math.hypot(dx, dy);
      if (d2 < 30) continue;
      const align = (dx * (aimX - ball.x) + dy * (aimY - ball.y)) / (d2 * (Math.hypot(aimX - ball.x, aimY - ball.y) || 1));
      const score = align * 2 - d2 / 400;
      if (score > bestScore) {
        bestScore = score;
        best = m;
      }
    }
    if (best) {
      kickBall(ball, best.x - ball.x, best.y - ball.y, BALL.passPower, p.team);
      audio.pass();
    }
  }
}

export function updateMatch(match, input, audio, dt) {
  dt = Math.min(dt, 0.05);
  match.phaseTime += dt;
  stepConfetti(match, dt);

  if (match.phase === 'title') {
    if (input.anyKey) {
      audio.unlock();
      audio.whistle(false);
      kickoff(match, 0);
      input.shootPressed = false;
      input.passPressed = false;
      input.anyKey = false;
    }
    return;
  }

  if (match.phase === 'fulltime') {
    if (input.anyKey && match.phaseTime > 1) {
      match.score = [0, 0];
      match.shots = [0, 0];
      match.possession = [0, 0];
      match.clock = MATCH.durationSeconds;
      match.confetti = [];
      kickoff(match, 0);
      input.shootPressed = false;
      input.passPressed = false;
      input.anyKey = false;
    }
    return;
  }

  if (match.phase === 'goal') {
    if (match.phaseTime >= MATCH.goalPauseSeconds) {
      kickoff(match, 1 - match.goalTeam);
    }
    return;
  }

  if (match.phase === 'deadball') {
    if (match.phaseTime >= MATCH.restartPauseSeconds) {
      match.phase = 'play';
      match.phaseTime = 0;
      match.banner = '';
      match.restart = null;
    }
    return;
  }

  // ---- phase: play ----
  match.clock -= dt;
  match.grace = Math.max(0, match.grace - dt);
  match.possession[match.ball.lastTouch] += dt;
  if (match.clock <= 0) {
    match.clock = 0;
    match.phase = 'fulltime';
    match.phaseTime = 0;
    audio.whistle(true);
    return;
  }

  const [foxes, sharks] = match.teams;
  const ball = match.ball;

  // The user drives the Fox nearest the ball.
  match.active = nearestToBall(foxes, ball);
  for (const p of foxes) p.controlled = p === match.active;
  const mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  stepControlledPlayer(match.active, mx, my, input.sprint, dt);
  userKick(match, input, audio);

  // Everyone else is AI. The nearest outfield player on each team chases;
  // the user's player never chases for them. Right after a kick-off nobody
  // chases yet, so the taker gets a beat to play the ball.
  const all = [...foxes, ...sharks];
  for (const team of match.teams) {
    const candidates = team.filter((p) => p.role !== 'GK' && p !== match.active);
    const chaser = match.grace > 0 ? null : nearestToBall(candidates, ball);
    for (const p of team) {
      if (p.controlled) continue;
      p.cool = Math.max(0, (p.cool || 0) - dt);
      const isChaser = p === chaser;
      stepAiPlayer(p, ball, dt, isChaser);
      // An AI player reaching the ball kicks it after a short touch.
      const d = Math.hypot(ball.x - p.x, ball.y - p.y);
      if (d < PLAYER.kickRange && p.cool <= 0) {
        const kind = aiKick(match, p);
        if (kind === 'shoot') audio.kick();
        else audio.pass();
        p.cool = 0.9;
      }
    }
  }

  // Dribbling: whoever touches the ball pushes it along.
  for (const p of all) dribbleContact(p, ball);
  separatePlayers(all);

  const event = stepBall(ball, dt);
  if (event) {
    if (event.kind === 'goal') {
      match.score[event.team]++;
      match.goalTeam = event.team;
      match.phase = 'goal';
      match.phaseTime = 0;
      match.banner = 'GOAL!';
      match.bannerSub = `${TEAMS[event.team].name} SCORE — ${match.score[0]} : ${match.score[1]}`;
      spawnConfetti(match, ball.x, ball.y);
      audio.goal();
      audio.whistle(false);
    } else {
      const plan = planRestart(match, event);
      applyRestart(match, plan);
      match.phase = 'deadball';
      match.phaseTime = 0;
      match.banner = plan.label;
      match.bannerSub = `${TEAMS[plan.team].name} TO RESTART`;
      match.restart = plan;
    }
  }

  input.shootPressed = false;
  input.passPressed = false;
  input.anyKey = false;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
