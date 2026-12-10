interface Props {
  values: number[]; // значения шума 0..K-1
  K: number;
  width?: number;
  height?: number;
  ariaLabel: string;
  color?: string;
}

/** Распределение случайного признака: столбцы = возможные значения (до 64). */
export function NoiseHist({ values, K, width = 420, height = 150, ariaLabel, color = "#F08B68" }: Props) {
  const counts = new Array(K).fill(0);
  values.forEach((v) => counts[Math.min(K - 1, Math.max(0, Math.round(v)))]++);
  const max = Math.max(1, ...counts);
  const pad = { l: 30, r: 6, t: 8, b: 22 };
  const iw = width - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const bw = iw / K;
  const gap = K > 16 ? 0.6 : Math.min(6, bw * 0.15);
  const unique = counts.filter((c) => c > 0).length;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${ariaLabel}. Уникальных значений: ${unique}`} className="block h-auto w-full">
      {[0, 0.5, 1].map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={pad.l + iw} y1={pad.t + ih * (1 - t)} y2={pad.t + ih * (1 - t)} stroke="#34434E" opacity="0.6" />
          <text x={pad.l - 5} y={pad.t + ih * (1 - t) + 4} textAnchor="end" fill="#9BAAB5" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
            {Math.round(max * t)}
          </text>
        </g>
      ))}
      {counts.map((c, i) => (
        <rect key={`${K}-${i}`} className="anim-fade-in" x={pad.l + i * bw + gap / 2} width={Math.max(1, bw - gap)} y={pad.t + ih - (c / max) * ih} height={(c / max) * ih} fill={color} />
      ))}
      <text x={pad.l} y={height - 5} fill="#9BAAB5" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
        0
      </text>
      <text x={pad.l + iw} y={height - 5} textAnchor="end" fill="#9BAAB5" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
        {K - 1}
      </text>
      <text x={pad.l + iw / 2} y={height - 5} textAnchor="middle" fill="#9BAAB5" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
        значение признака
      </text>
    </svg>
  );
}
