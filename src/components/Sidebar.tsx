import { Adjustments, HistogramData } from "../types";
import ChannelEditor from "./ChannelEditor";
import Histogram from "./Histogram";

interface SidebarProps {
  adjustments: Adjustments;
  histogram: HistogramData | null;
  onAdjustmentChange: <K extends keyof Adjustments>(key: K, value: Adjustments[K]) => void;
  onReset: () => void;
  onAuto: () => void;
  disabled: boolean;
}

function Sidebar({
  adjustments,
  histogram,
  onAdjustmentChange,
  onReset,
  onAuto,
  disabled,
}: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2>Adjustments</h2>
        <div className="sidebar-actions">
          <button
            className="btn-auto"
            onClick={onAuto}
            disabled={disabled}
            title="Apply recommended adjustments"
          >
            Auto
          </button>
          <button
            className="btn-reset"
            onClick={onReset}
            disabled={disabled}
            title="Reset all adjustments"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="sidebar-content">
        <Histogram data={histogram} />
        <ChannelEditor
          adjustments={adjustments}
          onAdjustmentChange={onAdjustmentChange}
          disabled={disabled}
        />
      </div>
    </aside>
  );
}

export default Sidebar;
