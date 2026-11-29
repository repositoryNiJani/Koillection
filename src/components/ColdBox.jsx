import { useEffect, useRef, useState } from 'react';
import { KoiPattern, SpriteIcon } from './FishCard.jsx';
import {
  COLOR_POINTS, comboChance, effectiveTier, formatHatchChance, GRIND_FOOD_BY_TIER, GROUPS, GROUP_POINTS,
  koiScore, koiScale, koiVariety, KOI_RARITY_TIERS, KOI_SCALES, KOI_TIER_ODDS, KOI_VARIETIES, LARGE, RARITY_STEP,
} from '../game/fish.js';

const fmtDate = (ts) => new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

function varietiesForTier(tier) {
  return KOI_VARIETIES.filter((variety) => KOI_SCALES.some((scale) => (
    effectiveTier({ varietyId: variety.id, scaleId: scale.id }).id === tier.id
  )));
}

function sampleKoi(tier) {
  const candidates = KOI_VARIETIES.flatMap((variety) => (
    KOI_SCALES.map((scale) => ({ variety, scale }))
  ))
    .filter((sample) => effectiveTier({ varietyId: sample.variety.id, scaleId: sample.scale.id }).id === tier.id);
  const samples = [];

  for (const candidate of candidates) {
    if (!samples.some((sample) => sample.variety.id === candidate.variety.id)) {
      samples.push(candidate);
      if (samples.length === 3) break;
    }
  }
  for (const candidate of candidates) {
    if (samples.length === 3) break;
    if (!samples.some((sample) => sample.variety.id === candidate.variety.id && sample.scale.id === candidate.scale.id)) {
      samples.push(candidate);
    }
  }

  return samples
    .map((sample) => ({
      ...sample,
      tier: effectiveTier({ varietyId: sample.variety.id, scaleId: sample.scale.id }),
      score: koiScore({ varietyId: sample.variety.id, scaleId: sample.scale.id }),
      chance: comboChance({ varietyId: sample.variety.id, scaleId: sample.scale.id }),
    }));
}

function KoiSamplesDialog({ tier, varieties, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (tier && dialog && !dialog.open) dialog.showModal();
  }, [tier]);

  if (!tier) return null;

  const samples = sampleKoi(tier);

  return (
    <dialog
      ref={dialogRef}
      className="rarity-dialog"
      aria-labelledby="rarity-dialog-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) dialogRef.current.close();
      }}
    >
      <section className={`tile tile-plain rarity-samples tier-${tier.id}`}>
        <div className="rarity-dialog-head">
          <div>
            <h2 id="rarity-dialog-title">{tier.name} koi examples</h2>
            <p className="soft tiny">Examples of koi that reach this score tier.</p>
          </div>
          <button className="btn small" type="button" onClick={() => dialogRef.current?.close()}>
            Close
          </button>
        </div>

        <ul className="rarity-sample-grid" aria-label={`${tier.name} koi examples`}>
          {samples.map(({ variety, scale, tier: sampleTier, score, chance }) => (
            <li className="rarity-sample" key={`${variety.id}-${scale.id}`}>
              <div className="rarity-sample-art">
                <SpriteIcon stage={LARGE} varietyId={variety.id} scaleId={scale.id} scale={4} />
              </div>
              <h3>{variety.type}</h3>
              <p className="soft tiny variety-colors">
                <KoiPattern varietyId={variety.id} />
                {variety.colors.map((color) => color.name).join(' + ')}
              </p>
              <p className="soft tiny">{variety.description}</p>
              <p className="soft tiny">Group: {variety.group}</p>
              <p className="soft tiny">Scales: {scale.name}</p>
              <p className="soft tiny">
                Score: {score} ({variety.score} variety + {scale.points} scale)
              </p>
              <p className="soft tiny">
                Effective rarity: <span className={`tier-label tier-${sampleTier.id}`}>{sampleTier.name}</span>
              </p>
              <p className="soft tiny">Variety hatch chance: {formatHatchChance(variety.hatchChance)}</p>
              <p className="soft tiny">This koi's hatch chance: {formatHatchChance(chance)}</p>
            </li>
          ))}
        </ul>

        <details className="rarity-available rarity-all-varieties">
          <summary>All {varieties.length} varieties that can reach this tier</summary>
          <ul>
            {varieties.map((variety) => (
              <li key={variety.id}>
                {variety.type} — score {variety.score} — {formatHatchChance(variety.hatchChance)} hatch chance
              </li>
            ))}
          </ul>
        </details>
      </section>
    </dialog>
  );
}

export default function ColdBox({ trophies, graveyard }) {
  const [selectedTier, setSelectedTier] = useState(null);

  return (
    <div className="page-stack">
      <section className="tile tile-plain">
        <h2>Cold box</h2>
        {trophies.length === 0 ? (
          <p className="soft">
            No trophies yet. When your pond is full and a fish is fully grown, you can keep it here as an achievement.
          </p>
        ) : (
          <ul className="trophy-grid">
            {trophies.map((t) => {
              const variety = koiVariety(t.varietyId);
              const tier = effectiveTier(t);
              return (
                <li key={t.id} className="trophy">
                  <span className="trophy-art"><SpriteIcon stage={LARGE} varietyId={t.varietyId} scaleId={t.scaleId} scale={4} /></span>
                  <b className="variety-label">
                    {variety.type}, {koiScale(t.scaleId).name}, <span className={`tier-label tier-${tier.id}`}>{tier.name}</span> - {t.name}
                  </b>
                  <span className="soft tiny variety-colors">
                    <KoiPattern varietyId={t.varietyId} />
                    {variety.colors.map((color) => color.name).join(' + ')}
                  </span>
                  <span className="soft tiny">Score {koiScore(t)} · variety hatch chance {formatHatchChance(variety.hatchChance)}</span>
                  <span className="soft tiny">This koi's hatch chance {formatHatchChance(comboChance(t))}</span>
                  <span className="soft tiny">Generation {t.generation}</span>
                  <span className="soft tiny">{t.totalMeals} meals, grew in {t.daysToGrow} days</span>
                  <span className="soft tiny">Retired {fmtDate(t.retiredAt)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="tile tile-water rarity-guide">
        <h2>Koi rarity guide</h2>
        <p className="soft rarity-guide-intro">
          A variety's group, highest color points, and any bonus set its hatch chance. Each extra variety point
          multiplies that chance by {RARITY_STEP}. Scale points are added to find its final rarity and grind food.
        </p>
        <div className="rarity-scoring">
          <h3>How score works</h3>
          <p><b>Group points:</b> {GROUPS.map((group) => `${group} ${GROUP_POINTS[group]}`).join(' · ')}</p>
          <p><b>Color points:</b> {Object.entries(COLOR_POINTS).map(([color, points]) => `${color} ${points}`).join(' · ')}. Use the highest value among the variety's colors.</p>
          <p><b>Scale points:</b> {KOI_SCALES.map((scale) => `${scale.name} ${scale.points}`).join(' · ')}</p>
          <p className="rarity-score-example">Kohaku + Gin Rin = 0 + 0 + 3 = Epic</p>
        </div>
        <div className="rarity-table-wrap">
          <table className="rarity-table">
            <thead>
              <tr><th scope="col">Tier</th><th scope="col">Hatch chance</th><th scope="col">Grind food</th></tr>
            </thead>
            <tbody>
              {KOI_RARITY_TIERS.map((tier) => {
                const varieties = varietiesForTier(tier);
                const odds = KOI_TIER_ODDS[tier.id];
                return (
                  <tr key={tier.id}>
                    <th scope="row">
                      <button
                        type="button"
                        className="rarity-table-link"
                        onClick={() => setSelectedTier(tier)}
                        aria-haspopup="dialog"
                        disabled={varieties.length === 0}
                      >
                        {tier.name} · examples
                      </button>
                      <small>{tier.range}</small>
                      <small>{tier.combinations}</small>
                    </th>
                    <td>{formatHatchChance(odds)}<small>1 in {(100 / odds).toFixed(1)} hatches</small></td>
                    <td>{GRIND_FOOD_BY_TIER[tier.id]} food</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <h3 className="scales-heading">Scales</h3>
        <ul className="rarity-grid">
          {KOI_SCALES.map((scale) => (
            <li key={scale.id} className="rarity-tier">
              <div className="rarity-tier-head">
                <b>{scale.name}</b>
                <span>{scale.chance}% chance</span>
              </div>
              <p>{scale.description}</p>
              <p className="rarity-available">
                Rarity points: {scale.points}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <KoiSamplesDialog
        tier={selectedTier}
        varieties={selectedTier ? varietiesForTier(selectedTier) : []}
        onClose={() => setSelectedTier(null)}
      />

      <section className="tile tile-plain">
        <h2>Graveyard</h2>
        {graveyard.length === 0 ? (
          <p className="soft">Nobody has starved. Keep feeding them!</p>
        ) : (
          <ul className="grave-list">
            {graveyard.slice().reverse().map((g, i) => (
              <li key={i}>
                <b>{g.name}</b> <span className="soft">starved on {fmtDate(g.diedAt)} (generation {g.generation})</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
