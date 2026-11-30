import { useEffect, useRef } from 'react';
import { koiVariety, msUntilStarve, STARVE_MS } from '../game/fish.js';
import { SPRITE_SIZE, spriteRow, spriteFilter } from '../game/sprites.js';

// The pond is a 400x225 pixel scene (16:9). CSS stretches it to the screen.
export const POND_W = 400;
export const POND_H = 225;
export const SPRITE_W = SPRITE_SIZE; // kept for components that still import these
export const SPRITE_H = SPRITE_SIZE;
const HALF = SPRITE_SIZE / 2;
// the water area inside the stone rim (fish centers stay in here)
const SWIM = { x0: 46, x1: 354, y0: 42, y1: 184 };

// cheap stable pseudo-random number in [0,1) from an id
const rand = (n, salt) => {
  const x = Math.imul((n + 1) * 374761393 + salt * 668265263, 2246822507) >>> 0;
  return x / 4294967296;
};

const SEGMENT_SECONDS = 7;
const smoothStep = (value) => value * value * (3 - 2 * value);

function randomPoint(fishId, segment, salt) {
  return {
    x: SWIM.x0 + rand(fishId, segment * 31 + salt) * (SWIM.x1 - SWIM.x0),
    y: SWIM.y0 + rand(fishId, segment * 31 + salt + 1) * (SWIM.y1 - SWIM.y0),
  };
}

// Where is this fish at time t (seconds), and which way is it heading?
// Each fish follows deterministic, independent waypoint segments seeded by its id.
export function fishPose(fish, t) {
  if (fish.stage === 0) {
    // eggs drift gently near the bottom of the pond
    return {
      x: SWIM.x0 + 20 + rand(fish.id, 1) * (SWIM.x1 - SWIM.x0 - 40),
      y: SWIM.y1 - 12 + Math.sin(t * 1.3 + fish.id) * 1.2,
      angle: 0,
    };
  }

  const offset = rand(fish.id, 17) * SEGMENT_SECONDS;
  const progress = (t + offset) / SEGMENT_SECONDS;
  const segment = Math.floor(progress);
  const localProgress = progress - segment;
  const eased = smoothStep(localProgress);
  const from = randomPoint(fish.id, segment, 2);
  const to = randomPoint(fish.id, segment + 1, 2);

  const x = from.x + (to.x - from.x) * eased;
  const y = from.y + (to.y - from.y) * eased;
  const derivative = 6 * localProgress * (1 - localProgress) / SEGMENT_SECONDS;
  const vx = (to.x - from.x) * derivative;
  const vy = (to.y - from.y) * derivative;

  return {
    x,
    y,
    // sprites face UP, so add a quarter turn to the travel direction
    angle: Math.atan2(vy, vx) + Math.PI / 2,
  };
}

export default function Pond({ fish, selectedId, onSelect }) {
  const canvasRef = useRef(null);
  const live = useRef({ fish, selectedId });
  const boxes = useRef([]);

  live.current = { fish, selectedId };

  useEffect(() => {
    const bg = new Image();
    bg.src = '/pond_full.png';
    const sprites = new Image();
    sprites.src = '/koi_top_sheet.png';

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    let raf;

    // people who asked their system for less motion get a still pond
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const frame = (ms) => {
      const t = reduceMotion ? 0 : ms / 1000;
      const now = Date.now();
      const { fish: list, selectedId: sel } = live.current;
      ctx.clearRect(0, 0, POND_W, POND_H);
      if (bg.complete && bg.naturalWidth) ctx.drawImage(bg, 0, 0);

      const nextBoxes = [];
      for (const f of list) {
        const { x, y, angle } = fishPose(f, t);
        const variety = koiVariety(f.varietyId);
        const row = spriteRow(variety);

        // hungry fish fade to grey
        const left = msUntilStarve(f, now) / STARVE_MS; // 1 = just fed, 0 = about to die
        const grey = left < 0.34 ? 0.85 : left < 0.67 ? 0.35 : 0;
        ctx.save();
        ctx.translate(Math.round(x), Math.round(y));
        ctx.rotate(angle);
        if ('filter' in ctx) {
          const tint = f.stage === 0 ? 'none' : spriteFilter(variety);
          ctx.filter = `${tint === 'none' ? '' : tint} ${grey > 0 ? `grayscale(${grey})` : ''}`.trim() || 'none';
        }
        if (sprites.complete && sprites.naturalWidth) {
          ctx.drawImage(
            sprites, f.stage * SPRITE_SIZE, row * SPRITE_SIZE, SPRITE_SIZE, SPRITE_SIZE,
            -HALF, -HALF, SPRITE_SIZE, SPRITE_SIZE,
          );
        }
        if (f.stage > 0 && f.scaleId === 'gin-rin') {
          ctx.filter = 'none';
          const sparkles = [[-3, -8], [2, -2], [-2, 6], [3, 11]];
          for (let i = 0; i < sparkles.length; i++) {
            ctx.globalAlpha = reduceMotion ? 1 : 0.35 + (Math.sin(t * 5 + f.id + i * 1.7) + 1) * 0.325;
            ctx.fillStyle = '#fff';
            ctx.fillRect(sparkles[i][0], sparkles[i][1], 1, 1);
          }
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        if (f.id === sel) {
          // little gold arrow above the selected fish (never rotated)
          ctx.fillStyle = '#ffd24a';
          const ax = Math.round(x);
          const ay = Math.round(y) - HALF - 6;
          ctx.fillRect(ax - 2, ay, 5, 1);
          ctx.fillRect(ax - 1, ay + 1, 3, 1);
          ctx.fillRect(ax, ay + 2, 1, 1);
        }
        nextBoxes.push({ id: f.id, x, y, r: f.stage === 0 ? 6 : f.stage * 3 + 8 });
      }
      boxes.current = nextBoxes;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleClick = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const px = ((e.clientX - rect.left) * POND_W) / rect.width;
    const py = ((e.clientY - rect.top) * POND_H) / rect.height;
    // later fish are drawn on top, so check them first
    for (let i = boxes.current.length - 1; i >= 0; i--) {
      const b = boxes.current[i];
      if (Math.hypot(px - b.x, py - b.y) <= b.r) {
        onSelect(b.id);
        return;
      }
    }
    onSelect(null);
  };

  return (
    <canvas
      ref={canvasRef}
      className="pond"
      width={POND_W}
      height={POND_H}
      onClick={handleClick}
      aria-label="Your pond of koi. Click a fish to select it."
    />
  );
}
