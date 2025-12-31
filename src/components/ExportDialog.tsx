import { useState } from "react";
import { ExportFormat } from "../types";

interface ExportDialogProps {
  onExport: (format: ExportFormat, quality: number) => void;
  onClose: () => void;
}

function ExportDialog({ onExport, onClose }: ExportDialogProps) {
  const [format, setFormat] = useState<ExportFormat>("jpeg");
  const [quality, setQuality] = useState(90);

  const handleExport = () => {
    onExport(format, quality);
  };

  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <h2>Export Image</h2>
          <button className="btn-close" onClick={onClose}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="dialog-content">
          <div className="form-group">
            <label>Format</label>
            <div className="format-options">
              <button
                className={`format-btn ${format === "jpeg" ? "active" : ""}`}
                onClick={() => setFormat("jpeg")}
              >
                JPEG
              </button>
              <button
                className={`format-btn ${format === "png" ? "active" : ""}`}
                onClick={() => setFormat("png")}
              >
                PNG
              </button>
              <button
                className={`format-btn ${format === "webp" ? "active" : ""}`}
                onClick={() => setFormat("webp")}
              >
                WEBP
              </button>
            </div>
          </div>

          {(format === "jpeg" || format === "webp") && (
            <div className="form-group">
              <label>
                Quality: <span className="quality-value">{quality}%</span>
              </label>
              <input
                type="range"
                min={1}
                max={100}
                value={quality}
                onChange={(e) => setQuality(parseInt(e.target.value))}
                className="quality-slider"
              />
              <div className="quality-hints">
                <span>Smaller file</span>
                <span>Better quality</span>
              </div>
            </div>
          )}

          {format === "png" && (
            <div className="format-info">
              PNG format uses lossless compression. The file size will be larger but quality is preserved.
            </div>
          )}
        </div>

        <div className="dialog-actions">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleExport}>
            Export
          </button>
        </div>
      </div>
    </div>
  );
}

export default ExportDialog;
