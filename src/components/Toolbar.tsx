import { useState } from "react";
import ExportDialog from "./ExportDialog";

interface ToolbarProps {
  onOpen: () => void;
  onExport: (format: "jpeg" | "png" | "webp", quality: number) => void;
  hasImage: boolean;
  isLoading: boolean;
}

function Toolbar({ onOpen, onExport, hasImage, isLoading }: ToolbarProps) {
  const [showExportDialog, setShowExportDialog] = useState(false);

  const handleExport = (format: "jpeg" | "png" | "webp", quality: number) => {
    setShowExportDialog(false);
    onExport(format, quality);
  };

  return (
    <>
      <header className="toolbar">
        <div className="toolbar-left">
          <h1 className="app-title">RAWr Editor</h1>
        </div>

        <div className="toolbar-center">
          <button
            className="btn btn-primary"
            onClick={onOpen}
            disabled={isLoading}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Open Image
          </button>
        </div>

        <div className="toolbar-right">
          <button
            className="btn btn-secondary"
            onClick={() => setShowExportDialog(true)}
            disabled={!hasImage || isLoading}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Export
          </button>
        </div>
      </header>

      {showExportDialog && (
        <ExportDialog
          onExport={handleExport}
          onClose={() => setShowExportDialog(false)}
        />
      )}
    </>
  );
}

export default Toolbar;
