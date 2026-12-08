// players.js — the footballers: where they stand, how they move, and how
// the AI decides what to do. The user controls one player at a time (the
// teammate nearest the ball); everyone else is driven here.
import { FORMATION, PITCH, PLAYER, TEAMS } from './config.js';

export function makeTeam(teamIndex) {
  const team = TEAMS[teamIndex];
  const dir = team.home ? 1 : -1; // home attacks right, away attacks left
  return FORMATION.map((slot, i) => {
    const fx = team.home ? slot.x : 1 - slot.x;
    return {
      team: teamIndex,
      role: slot.role,
      number: i + 1,
      homeX: PITCH.x + fx * PITCH.width,
      homeY: PITCH.y + slot.y * PITCH.height,
      x: PITCH.x + fx * PITCH.width,
      y: PITCH.y + slot.y * PITCH.height,
      vx: 0,
      vy: 0,
      facing: dir, // -1 left, 1 right
      stamina: PLAYER.staminaMax,
      sprinting: false,
      controlled: false,
    };
  });
}

// The teammate nearest the ball: the one the user drives.
export function nearestToBall(team, ball) {
  let best = team[0];
  let bestD = Infinity;
  for (const p of team) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) return;
  const s = Math.min(speed, d / dt);
  p.vx = (dx / d) * s;
  p.vy = (dy / d) * s;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (Math.abs(p.vx) > 4) p.facing = p.vx > 0 ? 1 : -1;
}

function clampToPitch(p) {
  p.x = Math.min(Math.max(p.x, PITCH.x + PLAYER.radius), PITCH.x + PITCH.width - PLAYER.radius);
  p.y = Math.min(Math.max(p.y, PITCH.y + PLAYER.radius), PITCH.y + PITCH.height - PLAYER.radius);
}

// Drive one AI player for a step. `isChaser` means this player hunts the ball;
// otherwise it holds a support spot near its home position, shaded toward the ball.
export function stepAiPlayer(p, ball, dt, isChaser) {
  const team = TEAMS[p.team];
  const attackDir = team.home ? 1 : -1;
  const goalX = team.home ? PITCH.x : PITCH.x + PITCH.width;
  let speed = PLAYER.aiSpeed;

  if (p.role === 'GK') {
    // The keeper guards the line, slides with the ball, and rushes out when
    // the ball comes close to the box.
    const guardX = goalX + (team.home ? 26 : -26);
    const ballNear = Math.abs(ball.x - goalX) < 260;
    if (ballNear && Math.hypot(ball.x - p.x, ball.y - p.y) < 200) {
      moveToward(p, ball.x, ball.y, PLAYER.gkSpeed + 40, dt);
    } else {
      const targetY = PITCH.y + PITCH.height / 2 + (ball.y - (PITCH.y + PITCH.height / 2)) * 0.35;
      moveToward(p, guardX, targetY, PLAYER.gkSpeed, dt);
    }
  } else if (isChaser) {
    // Chase the ball, but stop a step short so the kick can connect.
    const d = Math.hypot(ball.x - p.x, ball.y - p.y);
    if (d > PLAYER.kickRange * 0.9) moveToward(p, ball.x, ball.y, speed, dt);
  } else {
    // Support spot: home position pulled a third of the way toward the ball,
    // and pushed up the pitch when our team has it.
    const hasBall = ball.lastTouch === p.team;
    const push = hasBall ? 90 * attackDir : 0;
    const tx = p.homeX + (ball.x - p.homeX) * 0.3 + push;
    const ty = p.homeY + (ball.y - p.homeY) * 0.3;
    moveToward(p, tx, ty, speed * 0.75, dt);
  }
  clampToPitch(p);
}

// The controlled player: run toward the input direction, sprinting on Shift.
export function stepControlledPlayer(p, moveX, moveY, sprint, dt) {
  const wantSprint = sprint && p.stamina > PLAYER.tiredBelow;
  p.sprinting = wantSprint;
  const speed = wantSprint ? PLAYER.sprintSpeed : PLAYER.baseSpeed;
  if (wantSprint) p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt);
  else p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);
  if (moveX !== 0 || moveY !== 0) {
    const len = Math.hypot(moveX, moveY);
    p.vx = (moveX / len) * speed;
    p.vy = (moveY / len) * speed;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.facing = p.vx !== 0 ? Math.sign(p.vx) : p.facing;
  } else {
    p.vx = 0;
    p.vy = 0;
  }
  clampToPitch(p);
}

// Soft collision: players never overlap each other. The faster player
// shoves the slower one aside, so a ball carrier running into a standing
// opponent pushes through instead of grinding to a halt against them.
export function separatePlayers(all) {
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER.radius * 2 - 2;
      if (d > 0.01 && d < min) {
        const overlap = min - d;
        const nx = dx / d;
        const ny = dy / d;
        const speedA = Math.hypot(a.vx, a.vy);
        const speedB = Math.hypot(b.vx, b.vy);
        const total = speedA + speedB;
        // Squared share: a clearly faster player barely slows at all, while
        // two players at the same pace split the shove evenly.
        const shareA = total > 1 ? (speedB / total) ** 2 / ((speedA / total) ** 2 + (speedB / total) ** 2 || 1) : 0.5;
        const shareB = 1 - shareA;
        a.x -= nx * overlap * shareA;
        a.y -= ny * overlap * shareA;
        b.x += nx * overlap * shareB;
        b.y += ny * overlap * shareB;
      }
    }
  }
}

// Dribbling: a player touching the ball carries it along in their own
// direction of travel, so running into the ball from behind pushes it
// forward with you instead of knocking it backwards.
export function dribbleContact(p, ball) {
  const d = Math.hypot(ball.x - p.x, ball.y - p.y);
  const reach = PLAYER.radius + 9 + 4;
  if (d > reach) return false;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed < 20) return false;
  const nx = p.vx / speed;
  const ny = p.vy / speed;
  const push = Math.max(speed * 1.05, 120);
  ball.vx = nx * push;
  ball.vy = ny * push;
  ball.lastTouch = p.team;
  // Keep the ball just in front of the player, never inside their shirt.
  const minGap = PLAYER.radius + 9 + 1;
  if (d < minGap) {
    ball.x = p.x + nx * minGap;
    ball.y = p.y + ny * minGap;
  }
  return true;
}
