// render.js — everything the eye sees: the stadium, the pitch, the players,
// the ball, the scoreboard and the overlays. All drawing is plain canvas 2D.
import { BALL, CROWD_COLORS, PITCH, PLAYER, TEAMS, VIEW } from './config.js';
import { formatClock } from './match.js';
import { intBetween, mulberry32 } from './random.js';

// Spectator dots for the two stands, placed once with a fixed seed so the
// crowd looks the same every load.
const rng = mulberry32(20261208);
const crowd = [];
for (let row = 0; row < 3; row++) {
  for (let i = 0; i < 150; i++) {
    crowd.push({
      x: 40 + rng() * (VIEW.width - 80),
      y: 14 + row * 16 + rng() * 8,
      color: CROWD_COLORS[intBetween(rng, 0, CROWD_COLORS.length - 1)],
      phase: rng() * Math.PI * 2,
      size: 3 + rng() * 2.5,
    });
  }
  for (let i = 0; i < 150; i++) {
    crowd.push({
      x: 40 + rng() * (VIEW.width - 80),
      y: VIEW.height - 34 + row * 16 + rng() * 8,
      color: CROWD_COLORS[intBetween(rng, 0, CROWD_COLORS.length - 1)],
      phase: rng() * Math.PI * 2,
      size: 3 + rng() * 2.5,
    });
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStands(ctx, match, time) {
  // Night stadium: dark surround, floodlight glow in the corners.
  ctx.fillStyle = '#0d1f16';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const glow = ctx.createRadialGradient(90, 60, 10, 90, 60, 420);
  glow.addColorStop(0, 'rgba(255, 244, 200, 0.20)');
  glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 500, 300);
  const glow2 = ctx.createRadialGradient(VIEW.width - 90, 60, 10, VIEW.width - 90, 60, 420);
  glow2.addColorStop(0, 'rgba(255, 244, 200, 0.20)');
  glow2.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(VIEW.width - 500, 0, 500, 300);

  // The crowd bounces hardest while a goal is celebrated.
  const excitement = match.phase === 'goal' ? 7 : 1.2;
  for (const s of crowd) {
    const jump = Math.abs(Math.sin(time * 2.2 + s.phase)) * excitement;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y - jump, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stand rails.
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 66);
  ctx.lineTo(VIEW.width, 66);
  ctx.moveTo(0, VIEW.height - 66);
  ctx.lineTo(VIEW.width, VIEW.height - 66);
  ctx.stroke();
}

function drawPitch(ctx) {
  const { x, y, width: w, height: h } = PITCH;
  // Mowing stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8f3d';
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
  }
  // Edge shadow so the pitch sits in the stadium.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 6;
  ctx.strokeRect(x, y, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  // Boundary, halfway line, centre circle and spot.
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes, arcs and spots, both ends.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * 150), y + 118, 150, h - 236);
    ctx.strokeRect(Math.min(gx, gx + dir * 62), y + 208, 62, h - 416);
    ctx.beginPath();
    ctx.arc(gx + dir * 108, y + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(gx + dir * 150, y + h / 2, 62, side === 0 ? -Math.PI / 3 : Math.PI - Math.PI / 3, side === 0 ? Math.PI / 3 : Math.PI + Math.PI / 3);
    ctx.stroke();
    // Corner arcs.
    for (const cy of [y, y + h]) {
      ctx.beginPath();
      ctx.arc(gx, cy, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  const { x, y, width: w, height: h, goalDepth, goalMouth } = PITCH;
  const mouthTop = y + (h - goalMouth) / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? x - goalDepth : x + w;
    // Net: light mesh inside the frame.
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(gx, mouthTop, goalDepth, goalMouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, mouthTop + (goalMouth / 6) * i);
      ctx.lineTo(gx + goalDepth, mouthTop + (goalMouth / 6) * i);
      ctx.stroke();
    }
    for (let i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (goalDepth / 3) * i, mouthTop);
      ctx.lineTo(gx + (goalDepth / 3) * i, mouthTop + goalMouth);
      ctx.stroke();
    }
    // Frame posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx + (side === 0 ? goalDepth : 0), mouthTop);
    ctx.lineTo(gx, mouthTop);
    ctx.lineTo(gx, mouthTop + goalMouth);
    ctx.lineTo(gx + (side === 0 ? goalDepth : 0), mouthTop + goalMouth);
    ctx.stroke();
  }
}

function drawPlayer(ctx, p, isActive, time) {
  const team = TEAMS[p.team];
  const r = PLAYER.radius;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + r * 0.85, r * 0.95, r * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  // Active-player ring, gently pulsing.
  if (isActive) {
    const pulse = 3 + Math.sin(time * 6) * 1.5;
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 6 + pulse * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    // Little marker above the controlled player.
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - r - 14);
    ctx.lineTo(p.x - 7, p.y - r - 24);
    ctx.lineTo(p.x + 7, p.y - r - 24);
    ctx.closePath();
    ctx.fill();
  }
  // Shirt: keepers wear the trim colour so they read apart from outfielders.
  ctx.fillStyle = p.role === 'GK' ? team.trim : team.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.role === 'GK' ? team.kitDark : team.kitDark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Facing tick: a short dash just outside the shirt, so the number stays clean.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x + p.facing * (r + 2), p.y);
  ctx.lineTo(p.x + p.facing * (r + 8), p.y);
  ctx.stroke();
  // Shirt number.
  ctx.fillStyle = p.role === 'GK' ? '#20242a' : '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 0.5);
  // Stamina bar under the controlled player.
  if (isActive) {
    const bw = 44;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, p.x - bw / 2, p.y + r + 8, bw, 6, 3);
    ctx.fill();
    ctx.fillStyle = p.stamina > 30 ? '#7dff6a' : '#ffcf3e';
    roundRect(ctx, p.x - bw / 2, p.y + r + 8, bw * (p.stamina / 100), 6, 3);
    ctx.fill();
  }
}

function drawBall(ctx, ball) {
  const r = BALL.radius;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 4, ball.y + r + 3, r * 1.1, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#20242a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Pentagon marks, rotating with the ball's spin so motion reads.
  ctx.fillStyle = '#20242a';
  const cx = ball.x + Math.cos(ball.spin) * 3.5;
  const cy = ball.y + Math.sin(ball.spin) * 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const a = ball.spin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 6.5, ball.y + Math.sin(a) * 6.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, match) {
  const bw = 460;
  const bh = 56;
  const bx = (VIEW.width - bw) / 2;
  const by = 12;
  ctx.fillStyle = 'rgba(8, 12, 18, 0.92)';
  roundRect(ctx, bx, by, bw, bh, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, bx, by, bw, bh, 10);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Team chips with their short names beside them, in white.
  ctx.fillStyle = TEAMS[0].kit;
  roundRect(ctx, bx + 14, by + 14, 26, 26, 5);
  ctx.fill();
  ctx.fillStyle = TEAMS[1].kit;
  roundRect(ctx, bx + bw - 40, by + 14, 26, 26, 5);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(TEAMS[0].short, bx + 48, by + 28);
  ctx.textAlign = 'right';
  ctx.fillText(TEAMS[1].short, bx + bw - 48, by + 28);
  ctx.textAlign = 'center';
  // Score, big enough to read when shrunk.
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${match.score[0]}  –  ${match.score[1]}`, VIEW.width / 2, by + 27);
  // Clock under the score, with the phase beside it.
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23e';
  const label = match.phase === 'fulltime' ? 'FULL TIME'
    : match.phase === 'goal' ? 'GOAL!'
    : match.phase === 'deadball' ? match.banner
    : formatClock(match.clock);
  ctx.fillText(label, VIEW.width / 2, by + bh + 16);
}

function drawBanner(ctx, match) {
  if (!match.banner) return;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cy = VIEW.height / 2 - 40;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText(match.banner, VIEW.width / 2, cy);
  ctx.fillStyle = match.phase === 'goal' ? '#ffd23e' : '#ffffff';
  ctx.fillText(match.banner, VIEW.width / 2, cy);
  if (match.bannerSub) {
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(match.bannerSub, VIEW.width / 2, cy + 52);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(match.bannerSub, VIEW.width / 2, cy + 52);
  }
}

function drawConfetti(ctx, match) {
  for (const c of match.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
}

function drawTitle(ctx, match, time) {
  ctx.fillStyle = 'rgba(6, 10, 14, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText('STREET SOCCER', VIEW.width / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('EMBER FOXES  vs  AZURE SHARKS', VIEW.width / 2, 330);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('3-minute match  ·  most goals when the whistle blows wins the night', VIEW.width / 2, 380);
  const blink = Math.sin(time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('Press ENTER or click to kick off', VIEW.width / 2, 470);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('WASD / Arrows — move     Shift — sprint     Space — shoot     X — pass', VIEW.width / 2, 540);
  ctx.fillText('Click — shoot at the cursor     M — mute', VIEW.width / 2, 572);
}

function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(6, 10, 14, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW.width / 2, 240);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText(`${TEAMS[0].short}  ${match.score[0]} – ${match.score[1]}  ${TEAMS[1].short}`, VIEW.width / 2, 330);
  const winner = match.score[0] === match.score[1]
    ? 'A draw under the lights — honours even.'
    : `${TEAMS[match.score[0] > match.score[1] ? 0 : 1].name} take the night!`;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText(winner, VIEW.width / 2, 400);
  const total = Math.max(1, match.possession[0] + match.possession[1]);
  const poss0 = Math.round((match.possession[0] / total) * 100);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillText(
    `Possession  ${poss0}% – ${100 - poss0}%    ·    Shots  ${match.shots[0]} – ${match.shots[1]}`,
    VIEW.width / 2, 452,
  );
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Press any key to play again', VIEW.width / 2, 530);
}

function drawHint(ctx) {
  const text = 'WASD / Arrows move  ·  Shift sprint  ·  Space shoot  ·  X pass  ·  Click shoot at cursor  ·  M mute';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '15px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 28;
  ctx.fillStyle = 'rgba(6, 10, 14, 0.92)';
  roundRect(ctx, (VIEW.width - w) / 2, VIEW.height - 26, w, 22, 11);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(text, VIEW.width / 2, VIEW.height - 14);
}

export function render(ctx, match, time) {
  drawStands(ctx, match, time);
  drawPitch(ctx);
  drawGoals(ctx);
  for (const team of match.teams) {
    for (const p of team) drawPlayer(ctx, p, p === match.active && match.phase === 'play', time);
  }
  drawBall(ctx, match.ball);
  drawConfetti(ctx, match);
  drawScoreboard(ctx, match);
  drawBanner(ctx, match);
  if (match.phase === 'title') drawTitle(ctx, match, time);
  else if (match.phase === 'fulltime') drawFullTime(ctx, match);
  else drawHint(ctx);
}
