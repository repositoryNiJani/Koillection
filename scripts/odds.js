import {
  expectedGrindFood, GRIND_FOOD_BY_TIER, KOI_RARITY_TIERS, KOI_TIER_ODDS,
} from '../src/game/fish.js';

for (const tier of KOI_RARITY_TIERS) {
  const chance = KOI_TIER_ODDS[tier.id];
  const oneIn = 100 / chance;
  console.log(
    `${tier.name.padEnd(10)} ${chance.toFixed(4)}%  1 in ${oneIn.toFixed(1)} hatches  ${GRIND_FOOD_BY_TIER[tier.id]} grind food`,
  );
}

console.log(`Expected grind food per fish: ${expectedGrindFood().toFixed(2)}`);
