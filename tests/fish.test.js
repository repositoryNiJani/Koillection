import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chooseKoiScale, chooseKoiVariety, effectiveTier, ensureKoiScales, ensureKoiVarieties, expectedGrindFood,
  feed, grind, grindFoodFor, hatchEgg, koiGlowColor, koiScore, koiVariety, makeFish, makeTrophy, tick, tierForScore,
  COLOR_POINTS, GRIND_FOOD_BY_TIER, GROUPS, GROUP_POINTS, KOI_GLOW_COLORS, KOI_RARITY_TIERS, KOI_SCALES, KOI_TIER_ODDS,
  KOI_VARIETIES, MAX_FISH, MEALS_TO_GROW, RARITY_STEP, STARVE_MS, LARGE, TIER_MIN_SCORE,
} from '../src/game/fish.js';
import { DAY_MS } from '../src/game/time.js';
import { STARTING_FOOD, createInitialState } from '../src/game/state.js';

const T0 = new Date('2026-11-25T08:00:00').getTime();

function freshState() {
  const state = {
    food: 0, grindFood: 0, grindFoodDay: '2026-11-25',
    fish: [], trophies: [], graveyard: [], stats: { splits: 0, ground: 0 }, nextFishId: 1,
  };
  state.fish.push(makeFish(state, T0, 0));
  return state;
}

function giveFood(state, n) {
  return { ...state, food: state.food + n };
}

function feedN(state, id, n, now = T0) {
  let s = state;
  for (let i = 0; i < n; i++) s = feed(s, id, now).state;
  return s;
}

test('new games start with 1000 food', () => {
  const state = createInitialState(T0);
  assert.equal(STARTING_FOOD, 1000);
  assert.equal(state.food, 1000);
  assert.equal(state.starterFoodGranted, true);
});

test('variety rarity scores combine group, highest color, and bonus points', () => {
  assert.equal(GROUPS.length, 12);
  assert.equal(GROUP_POINTS.Kohaku, 0);
  assert.equal(GROUP_POINTS['Taisho Sanshoku'], 1);
  assert.deepEqual(COLOR_POINTS, {
    White: 0, Red: 0, Black: 0, Charcoal: 0, 'Tea brown': 0, Yellow: 0,
    Blue: 1, Gray: 1, Silver: 2, Gold: 2, Platinum: 3,
  });
  assert.equal(KOI_VARIETIES.find((variety) => variety.id === 'kujaku').colorPoints, 2);
  assert.equal(KOI_VARIETIES.find((variety) => variety.id === 'platinum-ogon').colorPoints, 3);
  assert.equal(KOI_VARIETIES.find((variety) => variety.id === 'kohaku').colorPoints, 0);

  const scores = {
    kohaku: 0,
    'taisho-sanshoku': 1,
    asagi: 2,
    shusui: 3,
    koromo: 4,
    kumonryu: 4,
  };
  for (const [id, score] of Object.entries(scores)) {
    const variety = KOI_VARIETIES.find((item) => item.id === id);
    assert.equal(variety.score, score, `${variety.type} variety score`);
    assert.equal(variety.score, variety.groupPoints + variety.colorPoints + variety.bonus);
  }
  assert.ok(KOI_VARIETIES.every((variety) => GROUPS.includes(variety.group)));
  assert.ok(KOI_VARIETIES.every((variety) => variety.tierId === tierForScore(variety.score).id));
  assert.equal(KOI_VARIETIES.find((variety) => variety.id === 'kumonryu').bonus, 3);
  assert.equal(KOI_VARIETIES.find((variety) => variety.id === 'karasugoi').bonus, 2);
});

test('variety hatch chances halve at each added variety score point', () => {
  assert.equal(RARITY_STEP, 0.5);
  const totalChance = KOI_VARIETIES.reduce((sum, variety) => sum + variety.hatchChance, 0);
  assert.ok(Math.abs(totalChance - 100) < 1e-8);
  const kohaku = KOI_VARIETIES.find((variety) => variety.id === 'kohaku');
  const taisho = KOI_VARIETIES.find((variety) => variety.id === 'taisho-sanshoku');
  assert.equal(taisho.hatchChance / kohaku.hatchChance, RARITY_STEP);
  assert.equal(chooseKoiVariety(() => 0).id, 'kohaku');
  assert.equal(chooseKoiVariety(() => 0.99999995).id, KOI_VARIETIES[KOI_VARIETIES.length - 1].id);

  const fish = freshState().fish[0];
  assert.ok(KOI_VARIETIES.some((variety) => variety.id === fish.varietyId));
});

test('tierForScore uses the configured rarity thresholds', () => {
  assert.deepEqual(TIER_MIN_SCORE, { common: 0, rare: 2, epic: 3, legendary: 4, mythic: 5, divine: 6 });
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5, 6, 7].map((score) => tierForScore(score).id),
    ['common', 'common', 'rare', 'epic', 'legendary', 'mythic', 'divine', 'divine'],
  );
});

test('scale points change rarity without changing saved variety or scale IDs', () => {
  assert.deepEqual(KOI_SCALES.map(({ id, chance, points }) => [id, chance, points]), [
    ['normal', 78, 0], ['leather', 10, 1], ['mirror', 8, 1], ['gin-rin', 4, 3],
  ]);
  assert.equal(KOI_SCALES.find((scale) => scale.id === 'gin-rin').name, 'Kin Gin Rin');
  assert.equal(koiScore({ varietyId: 'kohaku', scaleId: 'gin-rin' }), 3);
  assert.equal(effectiveTier({ varietyId: 'kohaku', scaleId: 'gin-rin' }).id, 'epic');
  assert.equal(effectiveTier({ varietyId: 'platinum-ogon', scaleId: 'gin-rin' }).id, 'divine');
  assert.equal(effectiveTier({ varietyId: 'kin-showa', scaleId: 'normal' }).id, 'legendary');
});

test('epic, legendary, mythic, and divine koi get rarity-colored glows after hatching', () => {
  assert.deepEqual(KOI_GLOW_COLORS, {
    epic: '#bd8cff',
    legendary: '#ff9a3d',
    mythic: '#ff5b61',
    divine: '#ffdf55',
  });
  assert.equal(koiGlowColor({ stage: 1, varietyId: 'kohaku', scaleId: 'gin-rin' }), KOI_GLOW_COLORS.epic);
  assert.equal(koiGlowColor({ stage: 1, varietyId: 'koromo', scaleId: 'normal' }), KOI_GLOW_COLORS.legendary);
  assert.equal(koiGlowColor({ stage: 1, varietyId: 'koromo', scaleId: 'leather' }), KOI_GLOW_COLORS.mythic);
  assert.equal(koiGlowColor({ stage: 1, varietyId: 'platinum-ogon', scaleId: 'gin-rin' }), KOI_GLOW_COLORS.divine);
  assert.equal(koiGlowColor({ stage: 0, varietyId: 'platinum-ogon', scaleId: 'normal' }), null);
  assert.equal(koiGlowColor({ stage: 1, varietyId: 'asagi', scaleId: 'normal' }), null);
});

test('existing fish, trophies, and graveyard entries keep their koi IDs', () => {
  const oldState = {
    version: 1,
    userId: 'old-save',
    fish: [{ id: 1, name: 'Mango', bornAt: T0, varietyId: 'kumonryu', scaleId: 'gin-rin' }],
    trophies: [{ id: 2, name: 'Nori', retiredAt: T0, varietyId: 'platinum-ogon', scaleId: 'mirror' }],
    graveyard: [{ id: 3, name: 'Sakura', diedAt: T0, varietyId: 'utsuri', scaleId: 'leather' }],
  };
  const upgraded = ensureKoiScales(ensureKoiVarieties(oldState));
  assert.deepEqual(
    [...upgraded.fish, ...upgraded.trophies, ...upgraded.graveyard].map(({ varietyId, scaleId }) => [varietyId, scaleId]),
    [['kumonryu', 'gin-rin'], ['platinum-ogon', 'mirror'], ['utsuri', 'leather']],
  );
  assert.equal(upgraded.version, 1);
  assert.equal(koiVariety('utsuri').id, 'utsuri');
});

test('tier hatch odds combine all varieties and scales', () => {
  const expected = {
    common: 62.59,
    rare: 19.62,
    epic: 11.46,
    legendary: 4.65,
    mythic: 1.24,
    divine: 0.43,
  };
  assert.ok(Math.abs(Object.values(KOI_TIER_ODDS).reduce((sum, odds) => sum + odds, 0) - 100) < 1e-8);
  for (const tier of KOI_RARITY_TIERS) {
    assert.ok(Math.abs(KOI_TIER_ODDS[tier.id] - expected[tier.id]) < 0.01, `${tier.name} odds`);
  }
});

test('koi scales hatch at their displayed percentage chances', () => {
  assert.equal(KOI_SCALES.reduce((sum, scale) => sum + scale.chance, 0), 100);
  assert.equal(chooseKoiScale(() => 0).id, KOI_SCALES[0].id);
  assert.equal(chooseKoiScale(() => 0.999999).id, KOI_SCALES[KOI_SCALES.length - 1].id);
});

test('old fish, trophies, and graveyard entries get stable scales without mutation', () => {
  const oldState = {
    userId: 'old-save',
    fish: [{ id: 1, name: 'Mango', bornAt: T0 }],
    trophies: [{ id: 2, name: 'Nori', retiredAt: T0 }],
    graveyard: [{ id: 3, name: 'Sakura', diedAt: T0 }],
  };
  const before = structuredClone(oldState);
  const upgraded = ensureKoiScales(oldState);
  const scales = [...upgraded.fish, ...upgraded.trophies, ...upgraded.graveyard].map((item) => item.scaleId);

  assert.ok(scales.every((id) => KOI_SCALES.some((scale) => scale.id === id)));
  assert.deepEqual(
    [...ensureKoiScales(oldState).fish, ...ensureKoiScales(oldState).trophies, ...ensureKoiScales(oldState).graveyard]
      .map((item) => item.scaleId),
    scales,
  );
  assert.deepEqual(oldState, before);
});

test('feeding grows a fish stage by stage', () => {
  let s = giveFood(freshState(), 20);
  const id = s.fish[0].id;
  let r = feed(s, id, T0);
  assert.equal(r.state.fish[0].stage, 1, 'egg hatches after 1 meal');
  assert.equal(r.event.type, 'grew');
  assert.equal(r.state.food, 19);
  assert.equal(r.state.fish[0].movementStartedAt, T0, 'swimming starts when the egg hatches');

  s = feedN(r.state, id, 2);
  assert.equal(s.fish[0].stage, 2, 'baby -> medium after 2 meals');
});

test('no food means no feeding', () => {
  const s = freshState();
  const r = feed(s, s.fish[0].id, T0);
  assert.equal(r.event.type, 'error');
  assert.equal(r.state, s);
});

test('a fish that reaches Large lays an egg and stays Large', () => {
  let s = giveFood(freshState(), 50);
  const id = s.fish[0].id;
  const mealsToLarge = MEALS_TO_GROW.reduce((a, b) => a + b, 0);
  s = feedN(s, id, mealsToLarge - 1);
  assert.equal(s.fish[0].stage, LARGE - 1);
  const r = feed(s, id, T0);
  assert.equal(r.event.type, 'split');
  assert.equal(r.state.fish.length, 2);
  const parent = r.state.fish.find((f) => f.id === id);
  const child = r.state.fish.find((f) => f.id !== id);
  assert.equal(parent.stage, LARGE, 'parent stays Large');
  assert.equal(parent.generation, 1);
  assert.equal(parent.bornAt, T0);
  assert.equal(parent.reachedLargeAt, T0);
  assert.equal(child.stage, 0, 'child starts as an egg');
});

function fullPondWithLarge() {
  let s = giveFood(freshState(), 0);
  s.fish = [];
  for (let i = 0; i < MAX_FISH; i++) s.fish.push(makeFish(s, T0, 2));
  s.fish[0].stage = LARGE;
  s.fish[0].varietyId = 'kohaku';
  s.fish[0].scaleId = 'normal';
  s.fish[0].reachedLargeAt = T0 + 5 * DAY_MS;
  return s;
}

test('in a full pond a Large fish stays Large (no split)', () => {
  let s = giveFood(fullPondWithLarge(), 3);
  const id = s.fish[0].id;
  const r = feed(s, id, T0);
  assert.equal(r.state.fish.length, MAX_FISH);
  assert.equal(r.state.fish.find((f) => f.id === id).stage, LARGE);
  assert.equal(r.event.type, 'fed');
});

test('grinding gives rarity-based food and only works in a full pond', () => {
  const s = fullPondWithLarge();
  const id = s.fish[0].id;

  // not Large -> refused
  assert.equal(grind(s, s.fish[1].id, T0).event.type, 'error');

  const r = grind(s, id, T0);
  assert.equal(r.event.type, 'ground');
  assert.equal(r.state.fish.length, MAX_FISH - 1);
  assert.equal(r.state.grindFood, GRIND_FOOD_BY_TIER.common);
  assert.equal(r.state.food, 0, 'grind food is separate from earned food');
  assert.equal(r.state.stats.ground, 1);
  assert.equal(r.event.message, `${s.fish[0].name} was ground into 5 food. It spoils at the end of today, and it is not committed to GitHub.`);

  const divine = fullPondWithLarge();
  divine.fish[0].varietyId = 'platinum-ogon';
  divine.fish[0].scaleId = 'gin-rin';
  const divineGrind = grind(divine, divine.fish[0].id, T0);
  assert.equal(grindFoodFor(divine.fish[0]), GRIND_FOOD_BY_TIER.divine);
  assert.equal(divineGrind.state.grindFood, 30);

  // pond no longer full -> can't grind again
  const another = r.state.fish[0];
  another.stage = LARGE;
  assert.equal(grind(r.state, another.id, T0).event.type, 'error');
});

test('a slot freed by grinding lets another Large fish split when fed with grind food', () => {
  let s = fullPondWithLarge();
  s.fish[1].stage = LARGE;
  const [a, b] = [s.fish[0].id, s.fish[1].id];
  s = grind(s, a, T0).state; // 5 fish now, 5 grind food
  assert.equal(s.grindFood, GRIND_FOOD_BY_TIER.common);
  const r = feed(s, b, T0);
  assert.equal(r.event.type, 'split');
  assert.equal(r.state.fish.length, MAX_FISH);
  assert.equal(r.state.grindFood, GRIND_FOOD_BY_TIER.common - 1);
});

test('trophy removes the fish into the cold box and gives no food', () => {
  const s = fullPondWithLarge();
  const id = s.fish[0].id;
  s.fish[0].scaleId = 'gin-rin';
  const r = makeTrophy(s, id, T0 + 6 * DAY_MS);
  assert.equal(r.event.type, 'trophy');
  assert.equal(r.state.fish.length, MAX_FISH - 1);
  assert.equal(r.state.trophies.length, 1);
  assert.equal(r.state.trophies[0].name, s.fish[0].name);
  assert.equal(r.state.trophies[0].varietyId, s.fish[0].varietyId);
  assert.equal(r.state.trophies[0].scaleId, 'gin-rin');
  assert.equal(r.state.food + r.state.grindFood, 0);
  assert.equal(makeTrophy(s, s.fish[1].id, T0).event.type, 'error');
});

test('a fish dies after 3 days without food, feeding resets the timer', () => {
  let s = giveFood(freshState(), 5);
  const id = s.fish[0].id;
  s.fish[0].scaleId = 'mirror';

  let t = tick(s, T0 + STARVE_MS - 1000);
  assert.equal(t.state.fish.length, 1, 'still alive just before 3 days');

  s = feed(s, id, T0 + 2 * DAY_MS).state;
  t = tick(s, T0 + STARVE_MS + 1000);
  assert.equal(t.state.fish.length, 1, 'feeding restarted the 3-day clock');

  t = tick(s, T0 + 2 * DAY_MS + STARVE_MS + 1000);
  assert.equal(t.state.fish.length, 0);
  assert.equal(t.state.graveyard.length, 1);
  assert.equal(t.state.graveyard[0].scaleId, 'mirror');
  assert.equal(t.events[0].type, 'died');

  const hatched = hatchEgg(t.state, T0 + 6 * DAY_MS);
  assert.equal(hatched.state.fish.length, 1);
  assert.equal(hatchEgg(hatched.state, T0).event.type, 'error');
});

test('an egg does not starve before hatching, then its starvation timer starts', () => {
  const state = giveFood(freshState(), 1);
  const eggId = state.fish[0].id;
  const late = T0 + STARVE_MS * 2;
  const unhatched = tick(state, late);

  assert.equal(unhatched.state.fish.length, 1);
  assert.equal(unhatched.state.graveyard.length, 0);

  const hatched = feed(unhatched.state, eggId, late).state;
  assert.equal(hatched.fish[0].stage, 1);
  assert.equal(tick(hatched, late + STARVE_MS - 1).state.fish.length, 1);
  assert.equal(tick(hatched, late + STARVE_MS).state.fish.length, 0);
});

test('leftover grind food spoils the next day and is used before earned food', () => {
  let s = fullPondWithLarge();
  s = grind(s, s.fish[0].id, T0).state;
  s.food = 1;
  const eaten = feed(s, s.fish[1].id, T0).state;
  assert.equal(eaten.grindFood, GRIND_FOOD_BY_TIER.common - 1);
  assert.equal(eaten.food, 1, 'earned food untouched while grind food remains');

  const nextDay = tick({ ...s, grindFoodDay: '2026-11-25' }, T0 + DAY_MS + 3600000);
  assert.equal(nextDay.state.grindFood, 0);
  assert.equal(nextDay.state.food, 1, 'earned food does not spoil');
});

test('expected grind food is less than the meals needed to reach Large', () => {
  const expected = expectedGrindFood();
  assert.ok(Math.abs(expected - 7.22) < 0.01);
  assert.ok(expected < MEALS_TO_GROW.reduce((sum, meals) => sum + meals, 0));
});
