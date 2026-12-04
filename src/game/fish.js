// All the fish rules live here as plain functions, so they are easy to
// change and easy to test. Every function takes the current state and returns
// { state, event } without touching the old state.
// `event` is { type, message } - the UI shows the message as a toast.

import { DAY_MS, dayKey } from './time.js';

// ---- Tweak the game here -------------------------------------------------
export const MAX_FISH = 6; // pond capacity
export const STARVE_MS = 3 * DAY_MS; // a fish dies if it isn't fed for 3 days
export const STAGES = ['Egg', 'Baby', 'Medium', 'Kid', 'Large'];
export const LARGE = 4; // index of the last stage
export const MEALS_TO_GROW = [1, 2, 3, 4]; // meals needed to leave Egg, Baby, Medium, Kid
export const SPLIT_CHILD_STAGE = 0; // the new fish starts as an Egg
// --------------------------------------------------------------------------

export const KOI_RARITY_TIERS = [
  { id: 'common', name: 'Common', range: 'Score 0–1', combinations: 'Group, color, bonus, and scale points total 0 or 1.' },
  { id: 'rare', name: 'Rare', range: 'Score 2', combinations: 'Group, color, bonus, and scale points total 2.' },
  { id: 'epic', name: 'Epic', range: 'Score 3', combinations: 'Group, color, bonus, and scale points total 3.' },
  { id: 'legendary', name: 'Legendary', range: 'Score 4', combinations: 'Group, color, bonus, and scale points total 4.' },
  { id: 'mythic', name: 'Mythic', range: 'Score 5', combinations: 'Group, color, bonus, and scale points total 5.' },
  { id: 'divine', name: 'Divine', range: 'Score 6+', combinations: 'Group, color, bonus, and scale points total 6 or more.' },
];

export const GROUPS = [
  'Kohaku', 'Chagoi', 'Ogon', 'Taisho Sanshoku', 'Bekko', 'Asagi',
  'Utsuri', 'Showa Sanshoku', 'Shusui', 'Tancho', 'Koromo', 'Goshiki',
];

export const GROUP_POINTS = {
  Kohaku: 0,
  Chagoi: 0,
  Ogon: 0,
  'Taisho Sanshoku': 1,
  Bekko: 1,
  Asagi: 1,
  Utsuri: 1,
  'Showa Sanshoku': 2,
  Shusui: 2,
  Tancho: 2,
  Koromo: 3,
  Goshiki: 3,
};

export const COLOR_POINTS = {
  White: 0,
  Red: 0,
  Black: 0,
  Charcoal: 0,
  'Tea brown': 0,
  Yellow: 0,
  Blue: 1,
  Gray: 1,
  Silver: 2,
  Gold: 2,
  Platinum: 3,
};

export const RARITY_STEP = 0.5;

export const TIER_MIN_SCORE = {
  common: 0,
  rare: 2,
  epic: 3,
  legendary: 4,
  mythic: 5,
  divine: 6,
};

export const KOI_GLOW_COLORS = {
  epic: '#bd8cff',
  legendary: '#ff9a3d',
  mythic: '#ff5b61',
  divine: '#ffdf55',
};

export const GRIND_FOOD_BY_TIER = {
  common: 5,
  rare: 8,
  epic: 12,
  legendary: 16,
  mythic: 22,
  divine: 30,
};

export const KOI_SCALES = [
  { id: 'normal', name: 'Normal', chance: 78, points: 0, description: 'Smooth, standard scales.' },
  { id: 'leather', name: 'Leather', chance: 10, points: 1, description: 'Soft-looking, leather-like scales.' },
  { id: 'mirror', name: 'Mirror', chance: 8, points: 1, description: 'Large, reflective scales.' },
  { id: 'gin-rin', name: 'Kin Gin Rin', chance: 4, points: 3, description: 'Glittering scales that shine in the light.' },
];

const KOI_VARIETY_DEFINITIONS = [
  { id: 'kohaku', type: 'Kohaku', group: 'Kohaku', bonus: 0, description: 'White koi with red patches.', colors: [{ name: 'White', hex: '#fffaf0' }, { name: 'Red', hex: '#dc443d' }], filter: 'hue-rotate(-15deg) saturate(1.2)' },
  { id: 'taisho-sanshoku', type: 'Taisho Sanshoku', group: 'Taisho Sanshoku', bonus: 0, description: 'White koi with red patches and small black spots.', colors: [{ name: 'White', hex: '#fffaf0' }, { name: 'Red', hex: '#dc443d' }, { name: 'Black', hex: '#26323d' }], filter: 'hue-rotate(-15deg) saturate(1.2)' },
  { id: 'showa-sanshoku', type: 'Showa Sanshoku', group: 'Showa Sanshoku', bonus: 0, description: 'Black koi with red and white patches.', colors: [{ name: 'Black', hex: '#26323d' }, { name: 'Red', hex: '#dc443d' }, { name: 'White', hex: '#fffaf0' }], filter: 'hue-rotate(-15deg) saturate(1.2) contrast(1.08)' },
  { id: 'tancho', type: 'Tancho', group: 'Tancho', bonus: 0, description: 'White koi with one red dot on its head.', colors: [{ name: 'White', hex: '#fffaf0' }, { name: 'Red', hex: '#dc443d' }], filter: 'hue-rotate(-15deg) saturate(1.2)' },
  { id: 'shiro-utsuri', type: 'Shiro Utsuri', group: 'Utsuri', bonus: 0, description: 'Black koi with white markings.', colors: [{ name: 'Black', hex: '#26323d' }, { name: 'White', hex: '#fffaf0' }], filter: 'grayscale(1) contrast(1.2)' },
  { id: 'bekko', type: 'Bekko', group: 'Bekko', bonus: 0, description: 'White, red, or yellow koi with black spots.', colors: [{ name: 'White', hex: '#fffaf0' }, { name: 'Black', hex: '#26323d' }], filter: 'grayscale(1)' },
  { id: 'aka-matsuba', type: 'Aka Matsuba', group: 'Asagi', bonus: 0, description: 'Red koi with dark scale markings.', colors: [{ name: 'Red', hex: '#bc3d32' }, { name: 'Charcoal', hex: '#3e3434' }], filter: 'hue-rotate(-18deg) saturate(1.2)' },
  { id: 'asagi', type: 'Asagi', group: 'Asagi', bonus: 0, description: 'Blue-grey net-pattern scales with a red belly.', colors: [{ name: 'Blue', hex: '#5594bd' }, { name: 'Red', hex: '#dc443d' }, { name: 'White', hex: '#fffaf0' }], filter: 'hue-rotate(175deg) saturate(1.15)' },
  { id: 'shusui', type: 'Shusui', group: 'Shusui', bonus: 0, description: 'Blue back with red sides and very few scales.', colors: [{ name: 'Blue', hex: '#5594bd' }, { name: 'White', hex: '#fffaf0' }, { name: 'Red', hex: '#dc443d' }], filter: 'hue-rotate(175deg) saturate(1.2)' },
  { id: 'koromo', type: 'Koromo', group: 'Koromo', bonus: 0, description: 'Red patches covered by blue-edged scales.', colors: [{ name: 'White', hex: '#fffaf0' }, { name: 'Red', hex: '#dc443d' }, { name: 'Blue', hex: '#5594bd' }], filter: 'hue-rotate(150deg) saturate(1.1)' },
  { id: 'goshiki', type: 'Goshiki', group: 'Goshiki', bonus: 0, description: 'Five colors in a dark net pattern.', colors: [{ name: 'Gray', hex: '#89919a' }, { name: 'Red', hex: '#dc443d' }, { name: 'Black', hex: '#26323d' }], filter: 'grayscale(0.35) saturate(1.15)' },
  { id: 'kujaku', type: 'Kujaku', group: 'Ogon', bonus: 0, description: 'Metallic koi with red and gold markings.', colors: [{ name: 'Silver', hex: '#c4cbd0' }, { name: 'Red', hex: '#dc443d' }, { name: 'Gold', hex: '#d9a83b' }], filter: 'saturate(1.25)' },
  { id: 'gin-matsuba', type: 'Gin Matsuba', group: 'Ogon', bonus: 0, description: 'Silver koi with charcoal markings.', colors: [{ name: 'Silver', hex: '#c4cbd0' }, { name: 'Charcoal', hex: '#3e3434' }], filter: 'grayscale(1) brightness(1.2)' },
  { id: 'ogon', type: 'Ogon', group: 'Ogon', bonus: 0, description: 'One solid metallic color, such as gold or platinum.', colors: [{ name: 'Gold', hex: '#d9a83b' }], filter: 'sepia(0.8) saturate(2.2) hue-rotate(350deg)' },
  { id: 'platinum-ogon', type: 'Platinum Ogon', group: 'Ogon', bonus: 0, description: 'One solid platinum-colored metallic koi.', colors: [{ name: 'Platinum', hex: '#d9e0e5' }], filter: 'grayscale(1) brightness(1.45)' },
  { id: 'hariwake', type: 'Hariwake', group: 'Ogon', bonus: 0, description: 'Platinum koi with gold markings.', colors: [{ name: 'Platinum', hex: '#d9e0e5' }, { name: 'Gold', hex: '#d9a83b' }], filter: 'hue-rotate(18deg) saturate(1.25)' },
  { id: 'yamato-nishiki', type: 'Yamato Nishiki', group: 'Taisho Sanshoku', bonus: 0, description: 'Metallic white koi with red and black patches.', colors: [{ name: 'Silver', hex: '#c4cbd0' }, { name: 'Red', hex: '#dc443d' }, { name: 'Black', hex: '#26323d' }], filter: 'saturate(1.15)' },
  { id: 'kin-showa', type: 'Kin Showa', group: 'Showa Sanshoku', bonus: 0, description: 'Metallic black koi with gold and red markings.', colors: [{ name: 'Gold', hex: '#d9a83b' }, { name: 'Black', hex: '#26323d' }, { name: 'Red', hex: '#dc443d' }], filter: 'sepia(0.45) saturate(1.6)' },
  { id: 'kin-ki-utsuri', type: 'Kin Ki Utsuri', group: 'Utsuri', bonus: 0, description: 'Black koi with metallic gold markings.', colors: [{ name: 'Gold', hex: '#d9a83b' }, { name: 'Black', hex: '#26323d' }], filter: 'sepia(0.65) saturate(1.8)' },
  { id: 'kikusui', type: 'Kikusui', group: 'Ogon', bonus: 0, description: 'Platinum koi with red markings.', colors: [{ name: 'Platinum', hex: '#d9e0e5' }, { name: 'Red', hex: '#dc443d' }], filter: 'hue-rotate(-5deg) saturate(1.15)' },
  { id: 'chagoi', type: 'Chagoi', group: 'Chagoi', bonus: 0, description: 'Solid tea-brown koi.', colors: [{ name: 'Tea brown', hex: '#9a6b45' }], filter: 'sepia(0.7) saturate(0.9) brightness(0.85)' },
  { id: 'ochiba-shigure', type: 'Ochiba Shigure', group: 'Chagoi', bonus: 0, description: 'Gray and tea-brown koi.', colors: [{ name: 'Gray', hex: '#89919a' }, { name: 'Tea brown', hex: '#9a6b45' }], filter: 'sepia(0.3) saturate(0.75)' },
  { id: 'benigoi', type: 'Benigoi', group: 'Chagoi', bonus: 0, description: 'Solid red koi.', colors: [{ name: 'Red', hex: '#dc443d' }], filter: 'hue-rotate(-15deg) saturate(1.3)' },
  { id: 'kigoi', type: 'Kigoi', group: 'Chagoi', bonus: 0, description: 'Solid yellow koi.', colors: [{ name: 'Yellow', hex: '#e8c948' }], filter: 'hue-rotate(22deg) saturate(1.35)' },
  { id: 'karasugoi', type: 'Karasugoi', group: 'Chagoi', bonus: 2, description: 'Solid black koi.', colors: [{ name: 'Black', hex: '#26323d' }], filter: 'grayscale(1) brightness(0.45)' },
  { id: 'kumonryu', type: 'Kumonryu', group: 'Utsuri', bonus: 3, description: 'Black and white koi with a changing pattern.', colors: [{ name: 'Black', hex: '#26323d' }, { name: 'White', hex: '#fffaf0' }], filter: 'grayscale(1) contrast(1.35)' },
];

export function tierForScore(score) {
  let tier = KOI_RARITY_TIERS[0];
  for (const candidate of KOI_RARITY_TIERS) {
    if (score >= TIER_MIN_SCORE[candidate.id]) tier = candidate;
  }
  return tier;
}

const SCORED_KOI_VARIETIES = KOI_VARIETY_DEFINITIONS.map((variety) => {
  const groupPoints = GROUP_POINTS[variety.group];
  const colorPoints = Math.max(...variety.colors.map((color) => COLOR_POINTS[color.name] ?? 0));
  const score = groupPoints + colorPoints + variety.bonus;
  return { ...variety, groupPoints, colorPoints, score, tierId: tierForScore(score).id };
});

const KOI_TOTAL_WEIGHT = SCORED_KOI_VARIETIES.reduce((sum, variety) => (
  sum + RARITY_STEP ** variety.score
), 0);

export const KOI_VARIETIES = SCORED_KOI_VARIETIES.map((variety) => ({
  ...variety,
  hatchChance: (RARITY_STEP ** variety.score / KOI_TOTAL_WEIGHT) * 100,
}));

export const KOI_TIER_ODDS = Object.fromEntries(KOI_RARITY_TIERS.map((tier) => [tier.id, 0]));
for (const variety of KOI_VARIETIES) {
  for (const scale of KOI_SCALES) {
    const tier = tierForScore(variety.score + scale.points);
    KOI_TIER_ODDS[tier.id] += variety.hatchChance * scale.chance / 100;
  }
}

export function expectedGrindFood() {
  return KOI_RARITY_TIERS.reduce((total, tier) => (
    total + KOI_TIER_ODDS[tier.id] / 100 * GRIND_FOOD_BY_TIER[tier.id]
  ), 0);
}

const KOI_BY_ID = new Map(KOI_VARIETIES.map((variety) => [variety.id, variety]));
const utsuriAlias = KOI_VARIETIES.find((variety) => variety.id === 'shiro-utsuri');
if (utsuriAlias) {
  KOI_BY_ID.set('utsuri', { ...utsuriAlias, id: 'utsuri', type: 'Utsuri' });
}

const KOI_SCALE_BY_ID = new Map(KOI_SCALES.map((scale) => [scale.id, scale]));
const KOI_SCALE_WEIGHT = KOI_SCALES.reduce((sum, scale) => sum + scale.chance, 0);

export function formatHatchChance(chance) {
  const digits = chance >= 1 ? 2 : chance >= 0.1 ? 3 : chance >= 0.01 ? 4 : 5;
  return `${Number(chance.toFixed(digits))}%`;
}

export function chooseKoiVariety(random = Math.random) {
  let choice = random() * 100;
  for (const variety of KOI_VARIETIES) {
    choice -= variety.hatchChance;
    if (choice < 0) return variety;
  }
  return KOI_VARIETIES[KOI_VARIETIES.length - 1];
}

export function koiVariety(id) {
  return KOI_BY_ID.get(id) || KOI_VARIETIES[0];
}

export function chooseKoiScale(random = Math.random) {
  let choice = random() * KOI_SCALE_WEIGHT;
  for (const scale of KOI_SCALES) {
    choice -= scale.chance;
    if (choice < 0) return scale;
  }
  return KOI_SCALES[KOI_SCALES.length - 1];
}

export function koiScale(id) {
  return KOI_SCALE_BY_ID.get(id) || KOI_SCALES[0];
}

export function effectiveTier(fish) {
  return tierForScore(koiScore(fish));
}

export function koiGlowColor(fish) {
  if (fish.stage === 0) return null;
  return KOI_GLOW_COLORS[effectiveTier(fish).id] || null;
}

export function koiScore(fish) {
  return koiVariety(fish.varietyId).score + koiScale(fish.scaleId).points;
}

export function comboChance(fish) {
  return koiVariety(fish.varietyId).hatchChance * koiScale(fish.scaleId).chance / 100;
}

export function grindFoodFor(fish) {
  return GRIND_FOOD_BY_TIER[effectiveTier(fish).id];
}

function stableRandom(seed) {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

export function ensureKoiVarieties(state) {
  const fillMissing = (items = []) => items.map((item) => (
    koiVariety(item.varietyId).id === item.varietyId
      ? item
      : { ...item, varietyId: chooseKoiVariety(() => stableRandom(`${state.userId || ''}:${item.id}:${item.name}:${item.bornAt || item.retiredAt || item.diedAt || 0}`)).id }
  ));
  return {
    ...state,
    fish: fillMissing(state.fish),
    trophies: fillMissing(state.trophies),
    graveyard: fillMissing(state.graveyard),
  };
}

export function ensureKoiScales(state) {
  const fillMissing = (items = []) => items.map((item) => (
    KOI_SCALE_BY_ID.has(item.scaleId)
      ? item
      : {
        ...item,
        scaleId: chooseKoiScale(() => stableRandom(`${state.userId || ''}:${item.id}:${item.name}:${item.bornAt || item.retiredAt || item.diedAt || 0}:scale`)).id,
      }
  ));
  return {
    ...state,
    fish: fillMissing(state.fish),
    trophies: fillMissing(state.trophies),
    graveyard: fillMissing(state.graveyard),
  };
}

const NAMES = [
  'Mochi', 'Nori', 'Sakura', 'Kohaku', 'Ume', 'Tama', 'Pandesal', 'Mango', 'Lumpia', 'Bangus',
  'Kiko', 'Bubbles', 'Ginger', 'Biscuit', 'Peach', 'Taro', 'Suki', 'Pepper', 'Dumpling', 'Koko',
];

const clone = (s) => structuredClone(s);
const fail = (state, message) => ({ state, event: { type: 'error', message } });

function pickName(state) {
  const used = new Set(state.fish.map((f) => f.name));
  const free = NAMES.filter((n) => !used.has(n));
  if (free.length) return free[(state.nextFishId * 7) % free.length];
  return `Koi ${state.nextFishId}`;
}

export function makeFish(state, now, stage = 0) {
  const fish = {
    id: state.nextFishId,
    name: pickName(state),
    stage,
    meals: 0, // meals eaten in the current stage
    totalMeals: 0,
    generation: 1,
    bornAt: now,
    movementStartedAt: stage === 0 ? null : now,
    lastFed: now, // the 3-day countdown starts here
    reachedLargeAt: null,
    varietyId: chooseKoiVariety().id,
    scaleId: chooseKoiScale().id,
  };
  state.nextFishId += 1;
  return fish;
}

export function canRetire(state, fish) {
  return fish.stage === LARGE && state.fish.length >= MAX_FISH;
}

export function foodAvailable(state) {
  return state.food + state.grindFood;
}

export function msUntilStarve(fish, now) {
  if (fish.stage === 0) return Infinity;
  return STARVE_MS - (now - fish.lastFed);
}

// Removes fish that went 3 days without food, and expires leftover grind food.
export function tick(state, now) {
  const s = clone(state);
  const events = [];

  s.fish = s.fish.filter((f) => {
    if (f.stage > 0 && now - f.lastFed >= STARVE_MS) {
      s.graveyard.push({
        name: f.name,
        stage: f.stage,
        generation: f.generation,
        diedAt: f.lastFed + STARVE_MS,
        varietyId: f.varietyId,
        scaleId: f.scaleId,
      });
      events.push({ type: 'died', message: `${f.name} starved. It wasn't fed for 3 days.` });
      return false;
    }
    return true;
  });

  const today = dayKey(now);
  if (s.grindFoodDay !== today) {
    if (s.grindFood > 0) {
      events.push({ type: 'spoiled', message: 'The leftover grind food spoiled overnight.' });
    }
    s.grindFood = 0;
    s.grindFoodDay = today;
  }

  return { state: s, events };
}

// Give one food to one fish. Eating can make it grow, and a Large fish lays an
// egg if there is room in the pond.
export function feed(state, fishId, now) {
  const s = clone(state);
  const fish = s.fish.find((f) => f.id === fishId);
  if (!fish) return fail(state, 'That fish is not in the pond anymore.');
  if (foodAvailable(s) <= 0) return fail(state, 'No food left. Solve a question to earn some!');

  // Grind food spoils at the end of the day, so use it first.
  if (s.grindFood > 0) s.grindFood -= 1;
  else s.food -= 1;

  fish.lastFed = now;
  fish.totalMeals += 1;
  let event = { type: 'fed', message: `${fish.name} ate happily.` };

  if (fish.stage < LARGE) {
    fish.meals += 1;
    if (fish.meals >= MEALS_TO_GROW[fish.stage]) {
      fish.stage += 1;
      fish.meals = 0;
      if (fish.stage === 1) fish.movementStartedAt = now;
      event = { type: 'grew', message: `${fish.name} grew into a ${STAGES[fish.stage]}!` };
      if (fish.stage === LARGE) fish.reachedLargeAt = now;
    }
  }

  if (fish.stage === LARGE && s.fish.length < MAX_FISH) {
    const child = makeFish(s, now, SPLIT_CHILD_STAGE);
    s.fish.push(child);
    s.stats.splits += 1;
    event = {
      type: 'split',
      message: `${fish.name} laid an egg! Say hi to ${child.name}, a new ${STAGES[SPLIT_CHILD_STAGE].toLowerCase()}.`,
    };
  }

  return { state: s, event };
}

// Pond full + Large fish -> turn it into food (not committed to GitHub).
export function grind(state, fishId, now) {
  const s = clone(state);
  const fish = s.fish.find((f) => f.id === fishId);
  if (!fish) return fail(state, 'That fish is not in the pond anymore.');
  if (!canRetire(s, fish)) return fail(state, 'Only a Large fish in a full pond can be ground.');

  s.fish = s.fish.filter((f) => f.id !== fishId);
  const food = grindFoodFor(fish);
  s.grindFood += food;
  s.grindFoodDay = dayKey(now);
  s.stats.ground += 1;
  return {
    state: s,
    event: {
      type: 'ground',
      message: `${fish.name} was ground into ${food} food. It spoils at the end of today, and it is not committed to GitHub.`,
    },
  };
}

// Pond full + Large fish -> move it to the cold box as a pure achievement.
export function makeTrophy(state, fishId, now) {
  const s = clone(state);
  const fish = s.fish.find((f) => f.id === fishId);
  if (!fish) return fail(state, 'That fish is not in the pond anymore.');
  if (!canRetire(s, fish)) return fail(state, 'Only a Large fish in a full pond can become a trophy.');

  s.fish = s.fish.filter((f) => f.id !== fishId);
  s.trophies.push({
    id: fish.id,
    name: fish.name,
    varietyId: fish.varietyId,
    scaleId: fish.scaleId,
    generation: fish.generation,
    totalMeals: fish.totalMeals,
    daysToGrow: Math.max(
      0,
      Math.round(((fish.reachedLargeAt ?? now) - fish.bornAt) / DAY_MS),
    ),
    retiredAt: now,
  });
  return {
    state: s,
    event: { type: 'trophy', message: `${fish.name} is now a trophy in your cold box.` },
  };
}

// If every fish is gone, start over with a fresh egg.
export function hatchEgg(state, now) {
  const s = clone(state);
  if (s.fish.length > 0) return fail(state, 'Your pond still has fish.');
  s.fish.push(makeFish(s, now, 0));
  return { state: s, event: { type: 'hatch', message: 'A new egg appeared in the pond.' } };
}
