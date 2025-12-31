import { useMemo } from "react";

interface ToneCurveProps {
  blacks: number;
  shadows: number;
  highlights: number;
  whites: number;
}

function ToneCurve({ blacks, shadows, highlights, whites }: ToneCurveProps) {
  // Generate the curve path based on adjustments
  const curvePath = useMemo(() => {
    const width = 200;
    const height = 150;
    const points: { x: number; y: number }[] = [];

    // Sample points along the curve
    for (let i = 0; i <= 100; i++) {
      const x = i / 100; // 0 to 1 (input luminance)
      const inputLum = x * 255;

      // Calculate adjustment at this luminance level
      let adjustment = 0;

      // Blacks: affects darkest tones (0-64), smooth falloff
      const blacksWeight = Math.pow(Math.max(0, 1 - inputLum / 64), 2);
      adjustment += (blacks * 2.55) * blacksWeight;

      // Shadows: bell curve centered around 25% luminance
      const shadowsWeight = Math.exp(-Math.pow((x - 0.25) * 4, 2)) * 0.8;
      adjustment += (shadows * 2.55) * shadowsWeight;

      // Highlights: bell curve centered around 75% luminance
      const highlightsWeight = Math.exp(-Math.pow((x - 0.75) * 4, 2)) * 0.8;
      adjustment += (highlights * 2.55) * highlightsWeight;

      // Whites: affects brightest tones (192-255), smooth ramp up
      const whitesWeight = Math.pow(Math.min(1, Math.max(0, (inputLum - 192) / 63)), 2);
      adjustment += (whites * 2.55) * whitesWeight;

      // Calculate output luminance
      const outputLum = Math.max(0, Math.min(255, inputLum + adjustment));
      const y = outputLum / 255; // 0 to 1 (output luminance)

      // Convert to canvas coordinates (y is inverted)
      points.push({
        x: x * width,
        y: height - y * height,
      });
    }

    // Create smooth path
    if (points.length < 2) return "";

    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      path += ` L ${points[i].x} ${points[i].y}`;
    }

    return path;
  }, [blacks, shadows, highlights, whites]);

  // Generate zone indicator positions
  const zoneIndicators = useMemo(() => {
    return [
      { label: "B", x: 16, color: blacks !== 0 ? "var(--accent-primary)" : "var(--text-muted)" },
      { label: "S", x: 50, color: shadows !== 0 ? "var(--accent-primary)" : "var(--text-muted)" },
      { label: "H", x: 150, color: highlights !== 0 ? "var(--accent-primary)" : "var(--text-muted)" },
      { label: "W", x: 184, color: whites !== 0 ? "var(--accent-primary)" : "var(--text-muted)" },
    ];
  }, [blacks, shadows, highlights, whites]);

  return (
    <div className="tone-curve">
      <svg width="200" height="150" viewBox="0 0 200 150">
        {/* Background */}
        <rect x="0" y="0" width="200" height="150" fill="var(--bg-primary)" rx="4" />

        {/* Grid lines */}
        <g stroke="var(--border-color)" strokeWidth="0.5" opacity="0.5">
          {/* Vertical lines */}
          <line x1="50" y1="0" x2="50" y2="150" />
          <line x1="100" y1="0" x2="100" y2="150" />
          <line x1="150" y1="0" x2="150" y2="150" />
          {/* Horizontal lines */}
          <line x1="0" y1="37.5" x2="200" y2="37.5" />
          <line x1="0" y1="75" x2="200" y2="75" />
          <line x1="0" y1="112.5" x2="200" y2="112.5" />
        </g>

        {/* Diagonal reference line (no adjustment) */}
        <line
          x1="0"
          y1="150"
          x2="200"
          y2="0"
          stroke="var(--text-muted)"
          strokeWidth="1"
          strokeDasharray="4 4"
          opacity="0.5"
        />

        {/* The actual curve */}
        <path
          d={curvePath}
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Zone indicators at bottom */}
        {zoneIndicators.map((zone) => (
          <g key={zone.label}>
            <text
              x={zone.x}
              y="145"
              fill={zone.color}
              fontSize="10"
              fontWeight="500"
              textAnchor="middle"
            >
              {zone.label}
            </text>
          </g>
        ))}
      </svg>

      {/* Labels */}
      <div className="tone-curve-labels">
        <span className="label-dark">Dark</span>
        <span className="label-light">Light</span>
      </div>
    </div>
  );
}

export default ToneCurve;
