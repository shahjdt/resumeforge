import type { Dimension, Finding } from "@/lib/types";

export function scoreColor(v: number): string {
  if (v >= 85) return "#067647";
  if (v >= 70) return "#0e7c5a";
  if (v >= 55) return "#b45309";
  return "#b42318";
}

export function ScoreRing({
  value,
  size = 108,
  stroke = 9,
  caption,
}: {
  value: number;
  size?: number;
  stroke?: number;
  caption?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  const color = scoreColor(pct);
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EDEAE2" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(c * pct) / 100} ${c}`}
        />
      </svg>
      <div className="ring-label">
        <div className="n" style={{ color }}>
          {Math.round(pct)}
        </div>
        <div className="u">{caption ?? "of 100"}</div>
      </div>
    </div>
  );
}

export function DimensionBars({ dimensions }: { dimensions: Dimension[] }) {
  return (
    <div>
      {dimensions.map((d) => (
        <div className="dim-row" key={d.key}>
          <span className="muted" style={{ fontSize: 12.5 }}>{d.label}</span>
          <span className="meter">
            <i style={{ width: `${d.score}%`, background: scoreColor(d.score) }} />
          </span>
          <span style={{ textAlign: "right", fontWeight: 550, fontSize: 12.5 }}>{Math.round(d.score)}</span>
        </div>
      ))}
    </div>
  );
}

export function FindingList({ findings }: { findings: Finding[] }) {
  if (!findings.length) {
    return (
      <p className="small muted" style={{ padding: "12px 0" }}>
        No blocking issues found. Nice work — export it and start applying.
      </p>
    );
  }
  return (
    <div>
      {findings.map((f) => (
        <div className="finding" key={f.id}>
          <span className={`sev ${f.severity}`} />
          <div>
            <h4>
              {f.title}
              <span className="badge" style={{ marginLeft: 8, fontSize: 10, padding: "1px 7px" }}>
                {f.category}
              </span>
            </h4>
            <p>{f.detail}</p>
            <div className="fix">{f.fix}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
