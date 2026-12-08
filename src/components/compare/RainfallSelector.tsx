import { useId } from 'react';
import type { RainLevel } from '../RainIntensity';
import './RainfallSelector.css';

/** One cloud for every level. Only the number, spacing and length of the drops change. */
const CLOUD = 'M9.5 18.5a5.5 5.5 0 0 1 .6-11 7 7 0 0 1 13.1 2.1 4.5 4.5 0 0 1-.7 8.9z';
const LEVELS: { level: RainLevel; label: string; length: number; drops: number[] }[] = [
  { level: 0, label: 'Light', length: 2.5, drops: [11.5, 20.5] },
  { level: 1, label: 'Moderate', length: 4.5, drops: [8.5, 13.5, 18.5, 23.5] },
  { level: 2, label: 'Heavy', length: 7, drops: [6.7, 9.9, 13.1, 16.3, 19.5, 22.7, 25.9] },
];

/** Three weather buttons, one choice. Native radios bring the arrow keys and screen reader support. */
export function RainfallSelector({ value, onSelect }: {
  value: RainLevel;
  /** also called when the current level is pressed again */
  onSelect: (level: RainLevel) => void;
}) {
  const name = useId();
  return (
    <fieldset className="tw:m-0 tw:flex tw:min-w-0 tw:gap-1.5 tw:border-0 tw:p-0">
      <legend className="tw:sr-only">Rainfall intensity</legend>
      {LEVELS.map(({ level, label, length, drops }) => (
        <label
          key={level}
          className="tw:group tw:relative tw:flex tw:w-[78px] tw:cursor-pointer tw:flex-col tw:items-center tw:gap-0.5 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-2 tw:pt-1.5 tw:pb-1 tw:text-[12px] tw:leading-4 tw:text-[var(--rain-muted,#94a3b8)] tw:transition-colors tw:duration-300 tw:hover:border-[var(--line)] tw:has-checked:border-[color-mix(in_srgb,var(--rain-accent,#22D3EE)_45%,transparent)] tw:has-checked:bg-[color-mix(in_srgb,var(--rain-accent,#22D3EE)_11%,transparent)] tw:has-checked:text-[var(--rain-accent,#22D3EE)] tw:has-focus-visible:outline-2 tw:has-focus-visible:outline-offset-2 tw:has-focus-visible:outline-[var(--rain-accent,#22D3EE)] tw:motion-reduce:transition-none"
        >
          <input
            type="radio"
            name={name}
            className="tw:absolute tw:inset-0 tw:m-0 tw:cursor-pointer tw:opacity-0"
            aria-label={`${label} rain`}
            checked={value === level}
            onChange={() => onSelect(level)}
            onClick={() => value === level && onSelect(level)}
          />
          <svg viewBox="0 0 32 34" width="32" height="34" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={CLOUD} />
            {drops.map((x, i) => (
              <path
                key={x}
                d={`M${x} ${22 + (i % 2) * 2}l${-length * 0.2} ${length}`}
                style={{ animationDelay: `${-((i * 0.41) % 1.1)}s` }}
                className="tw:group-hover:animate-raindrop tw:group-has-checked:animate-raindrop tw:motion-reduce:animate-none!"
              />
            ))}
          </svg>
          <span aria-hidden="true">{label}</span>
        </label>
      ))}
    </fieldset>
  );
}
