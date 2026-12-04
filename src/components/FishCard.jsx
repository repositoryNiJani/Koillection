import { useEffect, useRef } from 'react';
import {
  STAGES, LARGE, MEALS_TO_GROW, effectiveTier, formatHatchChance, grindFoodFor, koiGlowColor, koiScore, koiScale, koiVariety, msUntilStarve, STARVE_MS,
} from '../game/fish.js';
import { fmtDuration } from '../game/time.js';
import { SPRITE_SIZE, SHEET_COLS, SHEET_ROWS, spriteRow, spriteFilter } from '../game/sprites.js';

// One stage of the koi sprite sheet, drawn with CSS so it stays crisp.
export function SpriteIcon({ stage, varietyId, scaleId, scale = 1.5, className = '' }) {
  const variety = koiVariety(varietyId);
  const size = SPRITE_SIZE * scale;
  const glow = stage > 0 ? koiGlowColor({ stage, varietyId, scaleId }) : null;
  return (
    <span
      className={`sprite ${stage > 0 && scaleId === 'gin-rin' ? 'sparkle' : ''} ${className}`}
      role="img"
      aria-label={`${STAGES[stage]} koi`}
      style={{
        width: size,
        height: size,
        backgroundSize: `${size * SHEET_COLS}px ${size * SHEET_ROWS}px`,
        backgroundPosition: `${-stage * size}px ${-spriteRow(variety) * size}px`,
        filter: [
          stage === 0 ? 'none' : spriteFilter(variety),
          glow ? `drop-shadow(0 0 6px ${glow}) drop-shadow(0 0 14px ${glow}) drop-shadow(0 0 22px ${glow})` : '',
        ].filter((filter) => filter && filter !== 'none').join(' ') || 'none',
      }}
    />
  );
}

export function KoiPattern({ varietyId }) {
  const variety = koiVariety(varietyId);
  const colors = variety.colors.map((color) => color.hex).join(', ');
  return (
    <span
      className="koi-pattern"
      role="img"
      aria-label={`${variety.colors.map((color) => color.name).join(' and ')} color pattern`}
      style={{ background: `linear-gradient(90deg, ${colors})` }}
    />
  );
}

export function moodOf(fish, now) {
  const ratio = Math.max(0, Math.min(1, msUntilStarve(fish, now) / STARVE_MS));
  const mood = ratio > 0.67 ? 'ok' : ratio > 0.34 ? 'hungry' : 'starving';
  return { ratio, mood };
}

// A compact, keyboard-friendly way to select fish in the pond.
export function Roster({ fish, selectedId, onSelect }) {
  return (
    <ul className="roster" aria-label="Fish in your pond">
      {fish.map((f) => (
        <li key={f.id}>
          <button
            className={`slot ${f.id === selectedId ? 'is-selected' : ''}`}
            aria-pressed={f.id === selectedId}
            title={`${f.name}, ${f.stage === 0 ? '???' : `${koiVariety(f.varietyId).type}, ${koiScale(f.scaleId).name}, ${effectiveTier(f).name}, score ${koiScore(f)}, ${formatHatchChance(koiVariety(f.varietyId).hatchChance)} variety hatch chance`}`}
            onClick={() => onSelect(f.id === selectedId ? null : f.id)}
          >
            <SpriteIcon stage={f.stage} varietyId={f.varietyId} scaleId={f.scaleId} scale={0.9} />
            <span className="slot-name">{f.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function FishDetail({ fish, now, food, pondFull, onClose, onFeed, onGrind, onTrophy }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    if (fish && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
  }, [fish]);

  if (!fish) return null;

  const left = msUntilStarve(fish, now);
  const { ratio, mood } = moodOf(fish, now);
  const grown = fish.stage >= LARGE;
  const growthLine = grown
    ? 'Fully grown'
    : `${fish.meals} of ${MEALS_TO_GROW[fish.stage]} meals to become ${STAGES[fish.stage + 1].toLowerCase()}`;
  const growth = grown ? 1 : fish.meals / MEALS_TO_GROW[fish.stage];
  const canRetire = grown && pondFull;
  const moodText = { ok: 'Happy', hungry: 'Getting hungry', starving: 'Starving' }[mood];
  const revealed = fish.stage > 0;
  const variety = koiVariety(fish.varietyId);
  const scale = koiScale(fish.scaleId);
  const tier = effectiveTier(fish);
  const score = koiScore(fish);
  const grindFood = grindFoodFor(fish);

  return (
    <dialog
      ref={dialogRef}
      className="fish-dialog"
      aria-labelledby="fish-detail-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) dialogRef.current.close();
      }}
    >
      <section className="tile tile-plain fish-detail-modal">
        <div className="fish-modal-head">
          <div className="detail-head">
            <div className="detail-art">
              <SpriteIcon stage={fish.stage} varietyId={fish.varietyId} scaleId={fish.scaleId} scale={2.2} />
            </div>
            <div>
              <h2 id="fish-detail-title">{fish.name}</h2>
              <p className="variety-label">
                {revealed
                  ? <>{variety.type}, {scale.name}, <span className={`tier-label tier-${tier.id}`}>{tier.name}</span>, score {score}</>
                  : '???'}
              </p>
              <p className="soft tiny variety-colors">
                {revealed
                  ? <><KoiPattern varietyId={fish.varietyId} /> {variety.colors.map((color) => color.name).join(' + ')}</>
                  : '???'}
              </p>
              {revealed && (
                <p className="soft tiny">Variety hatch chance: {formatHatchChance(variety.hatchChance)}</p>
              )}
              <p className="soft tiny">{STAGES[fish.stage]} koi · generation {fish.generation}</p>
            </div>
          </div>
          <button className="btn small" type="button" onClick={() => dialogRef.current?.close()}>
            Close
          </button>
        </div>

        <div className="fish-stats">
          <div className="fish-stat">
            <span className="soft">Food remaining</span>
            <b>{food}</b>
          </div>
          <div className="fish-stat fish-growth">
            <div className="meter-label">
              <span>Growth</span>
              <span className="soft">{growthLine}</span>
            </div>
            <div className="meter"><div className="meter-fill growth" style={{ width: `${growth * 100}%` }} /></div>
          </div>
        </div>

        <div className="meter-row fish-hunger">
          <div className="meter-label">
            <span className={`mood ${mood}`}>{moodText}</span>
            <span className="soft">{fish.stage === 0 ? 'Safe until it hatches' : `Starves in ${fmtDuration(left)}`}</span>
          </div>
          <div className="meter"><div className={`meter-fill ${mood}`} style={{ width: `${ratio * 100}%` }} /></div>
        </div>

        <button className="btn primary block" disabled={food <= 0} onClick={() => onFeed(fish.id)}>
          Feed {fish.name}
        </button>
        {food <= 0 && <p className="soft tiny">Answer a question to earn food.</p>}

        {canRetire && (
          <div className="retire">
            <p>
              Your pond is full, so {fish.name} can't split. This {tier.name.toLowerCase()} koi has a total score of {score}.
              Choose what happens next.
            </p>
            <div className="retire-grid">
              <button className="btn peach" onClick={() => onGrind(fish.id)}>
                Grind for {grindFood} food
              </button>
              <button className="btn butter" onClick={() => onTrophy(fish.id)}>
                Make a trophy
              </button>
            </div>
            <p className="soft tiny">
              Grinding gives food that spoils tonight. A trophy stays in your cold box.
            </p>
          </div>
        )}
      </section>
    </dialog>
  );
}

export function HatchReveal({ fish, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    if (fish && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
  }, [fish]);

  if (!fish) return null;

  const variety = koiVariety(fish.varietyId);
  const scale = koiScale(fish.scaleId);
  const tier = effectiveTier(fish);
  const score = koiScore(fish);

  return (
    <dialog
      ref={dialogRef}
      className="fish-dialog hatch-dialog"
      aria-labelledby="hatch-reveal-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) dialogRef.current.close();
      }}
    >
      <section className="tile tile-plain hatch-reveal-modal">
        <p className="hatch-congrats">Congratulations!</p>
        <div className="hatch-reveal-art">
          <SpriteIcon stage={1} varietyId={fish.varietyId} scaleId={fish.scaleId} scale={2.5} />
        </div>
        <h2 id="hatch-reveal-title">Your koi has hatched!</h2>
        <p className="hatch-fish-name">{fish.name}</p>
        <p className="variety-label">
          {variety.type}, {scale.name}, <span className={`tier-label tier-${tier.id}`}>{tier.name}</span>
        </p>
        <p className="soft tiny variety-colors hatch-colors">
          <KoiPattern varietyId={fish.varietyId} />
          {variety.colors.map((color) => color.name).join(' + ')}
        </p>
        <p className="soft tiny">{variety.description}</p>
        <p className="soft tiny">Score {score} · Generation {fish.generation}</p>
        <button className="btn primary block hatch-continue" type="button" onClick={() => dialogRef.current?.close()}>
          Meet {fish.name}
        </button>
      </section>
    </dialog>
  );
}
