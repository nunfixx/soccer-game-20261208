// ball.js — the ball: position, velocity, friction, and what happens when it
// leaves the pitch. It never decides the rules; it reports events and the
// match module applies them.
import { BALL, PITCH } from './config.js';

export function makeBall() {
  return {
    x: PITCH.x + PITCH.width / 2,
    y: PITCH.y + PITCH.height / 2,
    vx: 0,
    vy: 0,
    spin: 0, // visual rotation of the pentagon marks
    lastTouch: 0, // team index that last touched it (0 or 1)
  };
}

export function placeBall(ball, x, y) {
  ball.x = x;
  ball.y = y;
  ball.vx = 0;
  ball.vy = 0;
}

export function kickBall(ball, dirX, dirY, power, teamIndex) {
  const len = Math.hypot(dirX, dirY) || 1;
  ball.vx = (dirX / len) * power;
  ball.vy = (dirY / len) * power;
  ball.lastTouch = teamIndex;
}

// One physics step. Returns null while the ball is in play, otherwise an
// event: { kind: 'goal', team } or { kind: 'out', edge, team } where edge is
// 'top' | 'bottom' | 'left' | 'right' and team is the side the ball left on.
export function stepBall(ball, dt) {
  const r = BALL.radius;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const damp = Math.pow(BALL.friction, dt);
  ball.vx *= damp;
  ball.vy *= damp;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    ball.vx = (ball.vx / speed) * BALL.maxSpeed;
    ball.vy = (ball.vy / speed) * BALL.maxSpeed;
  }
  ball.spin += speed * dt * 0.02;

  const top = PITCH.y;
  const bottom = PITCH.y + PITCH.height;
  const left = PITCH.x;
  const right = PITCH.x + PITCH.width;
  const mouthTop = PITCH.y + (PITCH.height - PITCH.goalMouth) / 2;
  const mouthBottom = mouthTop + PITCH.goalMouth;

  // Sidelines: the ball goes out for a throw-in.
  if (ball.y - r < top) return { kind: 'out', edge: 'top', team: ball.lastTouch };
  if (ball.y + r > bottom) return { kind: 'out', edge: 'bottom', team: ball.lastTouch };

  // Goal lines: inside the mouth it is a goal, outside it a goal kick/corner.
  if (ball.x - r < left) {
    if (ball.y > mouthTop && ball.y < mouthBottom) {
      return { kind: 'goal', team: 1 }; // into the left goal: Sharks' goal, Foxes score
    }
    return { kind: 'out', edge: 'left', team: ball.lastTouch };
  }
  if (ball.x + r > right) {
    if (ball.y > mouthTop && ball.y < mouthBottom) {
      return { kind: 'goal', team: 0 }; // into the right goal: Foxes' goal, Sharks score
    }
    return { kind: 'out', edge: 'right', team: ball.lastTouch };
  }
  return null;
}

// Keep the ball inside the pitch after a bounce off a post: used by the
// match when a restart places it and play resumes.
export function clampBallToPitch(ball) {
  const r = BALL.radius;
  ball.x = Math.min(Math.max(ball.x, PITCH.x + r), PITCH.x + PITCH.width - r);
  ball.y = Math.min(Math.max(ball.y, PITCH.y + r), PITCH.y + PITCH.height - r);
}
