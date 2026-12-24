import React from 'react';

export const ROLE_PALETTE = {
  meaning: '#69dbc1',
  sound: '#94caff',
  both: '#7be0de',
  visual: '#d7b6ff',
  structural: '#d7b6ff',
  unknown: '#d7b6ff',
};

export const ROLE_LABELS = {
  meaning: 'Meaning',
  sound: 'Sound',
  both: 'Meaning & Sound',
  visual: 'Shape',
  structural: 'Shape',
  unknown: 'Shape',
};

/**
 * Renders KanjiVG stroke paths directly from data with optional part highlighting and stroke-order progress.
 */
export default function KanjiInk({
  entry,
  focus = -1,
  size = 90,
  progress,
  className = '',
}) {
  if (!entry) return null;
  const strokes = entry.strokes || [];
  const total = strokes.length;
  const activeProgress = progress === undefined ? total : progress;
  const focusedPart = focus >= 0 ? entry.parts?.[focus] : null;
  const ariaLabel = `${entry.literal}, ${total} ${total === 1 ? 'stroke' : 'strokes'}${
    focusedPart ? `, highlighted ${focusedPart.glyph} ${focusedPart.position || ''}`.trimEnd() : ''
  }`;

  return (
    <svg
      viewBox="0 0 109 109"
      width={size}
      height={size}
      role="img"
      aria-label={ariaLabel}
      fill="none"
      strokeWidth="3.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 text-white/85 select-none ${className}`}
    >
      {strokes.map(([group, d], i) => {
        const part = group >= 0 ? entry.parts?.[group] : null;
        const strokeColor = part ? (ROLE_PALETTE[part.role] || 'currentColor') : 'currentColor';
        const showGhost = activeProgress < i + 1;
        const strokeProgress = Math.max(0, Math.min(1, activeProgress - i));
        const opacity = focus < 0 || group === focus ? 1 : 0.4;

        return (
          <React.Fragment key={i}>
            {showGhost && (
              <path
                d={d}
                stroke="currentColor"
                opacity={0.12}
              />
            )}
            {strokeProgress > 0 && (
              <path
                d={d}
                pathLength="1"
                stroke={strokeColor}
                opacity={opacity}
                strokeDasharray={strokeProgress < 1 ? '1' : undefined}
                strokeDashoffset={strokeProgress < 1 ? 1 - strokeProgress : undefined}
              />
            )}
          </React.Fragment>
        );
      })}
    </svg>
  );
}
