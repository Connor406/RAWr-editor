import { useEffect, useRef } from "react";
import { HistogramData } from "../types";

interface HistogramProps {
  data: HistogramData | null;
}

function Histogram({ data }: HistogramProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.fillStyle = "#1a1a1a";
    ctx.fillRect(0, 0, width, height);

    // Find max value for scaling
    const maxValue = Math.max(
      ...data.red,
      ...data.green,
      ...data.blue,
      ...data.luminance
    );

    if (maxValue === 0) return;

    const barWidth = width / 256;

    // Draw each channel
    const drawChannel = (values: number[], color: string, alpha: number) => {
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;

      for (let i = 0; i < 256; i++) {
        const barHeight = (values[i] / maxValue) * height;
        ctx.fillRect(i * barWidth, height - barHeight, barWidth, barHeight);
      }
    };

    // Draw luminance first (background)
    drawChannel(data.luminance, "#888888", 0.3);

    // Draw RGB channels with blending
    ctx.globalCompositeOperation = "lighter";
    drawChannel(data.red, "#ff0000", 0.5);
    drawChannel(data.green, "#00ff00", 0.5);
    drawChannel(data.blue, "#0000ff", 0.5);

    // Reset composite operation
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }, [data]);

  return (
    <div className="histogram">
      <h3 className="panel-title">Histogram</h3>
      <div className="histogram-container">
        <canvas ref={canvasRef} width={256} height={100} className="histogram-canvas" />
        {!data && <div className="histogram-placeholder">No image loaded</div>}
      </div>
    </div>
  );
}

export default Histogram;
