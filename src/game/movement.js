const SWIM = { x0: 46, x1: 354, y0: 42, y1: 184 };

const ROUTES = [
  [[64, 174], [76, 130], [112, 90], [155, 110], [128, 160]],
  [[96, 177], [136, 168], [182, 140], [171, 95], [124, 64]],
  [[128, 171], [82, 151], [58, 112], [99, 74], [157, 96]],
  [[160, 179], [204, 165], [245, 130], [222, 89], [174, 79]],
  [[192, 173], [159, 140], [182, 98], [237, 70], [278, 106]],
  [[224, 178], [269, 166], [310, 126], [280, 82], [234, 65]],
  [[256, 172], [221, 141], [235, 100], [293, 73], [332, 107]],
  [[288, 179], [323, 152], [340, 110], [302, 78], [260, 105]],
  [[320, 174], [281, 156], [266, 112], [309, 83], [345, 67]],
  [[348, 178], [333, 140], [295, 115], [317, 75], [350, 92]],
];

const SEGMENT_SECONDS = ROUTES.map((_, index) => 4.8 + index * 0.35);

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (
    2 * p1
    + (-p0 + p2) * t
    + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2
    + (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

function catmullRomDerivative(p0, p1, p2, p3, t) {
  const t2 = t * t;
  return 0.5 * (
    (-p0 + p2)
    + 2 * (2 * p0 - 5 * p1 + 4 * p2 - p3) * t
    + 3 * (-p0 + 3 * p1 - 3 * p2 + p3) * t2
  );
}

function routeFor(fishId) {
  return ((fishId - 1) % ROUTES.length + ROUTES.length) % ROUTES.length;
}

export function fishPose(fish, now = Date.now()) {
  const routeIndex = routeFor(fish.id);
  const route = ROUTES[routeIndex];
  const [spawnX, spawnY] = route[0];

  if (fish.stage === 0) {
    return { x: spawnX, y: spawnY, angle: 0 };
  }

  const startedAt = fish.movementStartedAt ?? fish.bornAt ?? now;
  const elapsed = Math.max(0, (now - startedAt) / 1000);
  const progress = (elapsed / SEGMENT_SECONDS[routeIndex]) % route.length;
  const segment = Math.floor(progress);
  const local = progress - segment;
  const p0 = route[(segment - 1 + route.length) % route.length];
  const p1 = route[segment];
  const p2 = route[(segment + 1) % route.length];
  const p3 = route[(segment + 2) % route.length];

  const x = catmullRom(p0[0], p1[0], p2[0], p3[0], local);
  const y = catmullRom(p0[1], p1[1], p2[1], p3[1], local);
  const vx = catmullRomDerivative(p0[0], p1[0], p2[0], p3[0], local);
  const vy = catmullRomDerivative(p0[1], p1[1], p2[1], p3[1], local);

  return {
    x: Math.max(SWIM.x0, Math.min(SWIM.x1, x)),
    y: Math.max(SWIM.y0, Math.min(SWIM.y1, y)),
    angle: Math.atan2(vy, vx) + Math.PI / 2,
  };
}
