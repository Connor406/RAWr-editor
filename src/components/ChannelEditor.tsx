import { Adjustments, ViewTransform } from "../types";
import ToneCurve from "./ToneCurve";

interface ChannelEditorProps {
  adjustments: Adjustments;
  onAdjustmentChange: <K extends keyof Adjustments>(key: K, value: Adjustments[K]) => void;
  disabled: boolean;
  viewTransform: ViewTransform;
  onViewTransformChange: (key: keyof ViewTransform, value: number) => void;
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  disabled: boolean;
  color?: string;
}

function Slider({ label, value, min, max, step = 1, onChange, disabled, color }: SliderProps) {
  return (
    <div className="slider-control">
      <div className="slider-header">
        <label>{label}</label>
        <span className="slider-value">{value.toFixed(step < 1 ? 1 : 0)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        disabled={disabled}
        className={color ? `slider-${color}` : ""}
      />
    </div>
  );
}

function ChannelEditor({
  adjustments,
  onAdjustmentChange,
  disabled,
  viewTransform,
  onViewTransformChange,
}: ChannelEditorProps) {
  const rotationOptions = [0, 90, 180, 270];

  return (
    <div className="channel-editor">
      {/* View Controls (Zoom/Rotation) */}
      <div className="panel">
        <h3 className="panel-title">View</h3>
        <Slider
          label="Zoom"
          value={Math.round(viewTransform.zoom * 100)}
          min={25}
          max={400}
          step={25}
          onChange={(v) => onViewTransformChange("zoom", v / 100)}
          disabled={false}
        />
        <div className="slider-control">
          <div className="slider-header">
            <label>Rotation</label>
            <span className="slider-value">{viewTransform.rotation}°</span>
          </div>
          <div className="rotation-buttons">
            {rotationOptions.map((angle) => (
              <button
                key={angle}
                className={`rotation-btn ${viewTransform.rotation === angle ? "active" : ""}`}
                onClick={() => onViewTransformChange("rotation", angle)}
              >
                {angle}°
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Basic Adjustments */}
      <div className="panel">
        <h3 className="panel-title">Basic</h3>
        <Slider
          label="Exposure"
          value={adjustments.exposure}
          min={-5}
          max={5}
          step={0.1}
          onChange={(v) => onAdjustmentChange("exposure", v)}
          disabled={disabled}
        />
        <Slider
          label="Brightness"
          value={adjustments.brightness}
          min={-100}
          max={100}
          onChange={(v) => onAdjustmentChange("brightness", v)}
          disabled={disabled}
        />
        <Slider
          label="Contrast"
          value={adjustments.contrast}
          min={-100}
          max={100}
          onChange={(v) => onAdjustmentChange("contrast", v)}
          disabled={disabled}
        />
        <Slider
          label="Saturation"
          value={adjustments.saturation}
          min={-100}
          max={100}
          onChange={(v) => onAdjustmentChange("saturation", v)}
          disabled={disabled}
        />
      </div>

      {/* Tone Adjustments */}
      <div className="panel">
        <h3 className="panel-title">Tone</h3>
        <ToneCurve
          blacks={adjustments.blacks}
          shadows={adjustments.shadows}
          highlights={adjustments.highlights}
          whites={adjustments.whites}
        />
        <Slider
          label="Whites"
          value={adjustments.whites}
          min={-100}
          max={100}
          onChange={(v) => onAdjustmentChange("whites", v)}
          disabled={disabled}
        />
        <Slider
          label="Highlights"
          value={adjustments.highlights}
          min={-100}
          max={100}
          onChange={(v) => onAdjustmentChange("highlights", v)}
          disabled={disabled}
        />
        <Slider
          label="Shadows"
          value={adjustments.shadows}
          min={-100}
          max={100}
          onChange={(v) => onAdjustmentChange("shadows", v)}
          disabled={disabled}
        />
        <Slider
          label="Blacks"
          value={adjustments.blacks}
          min={-100}
          max={100}
          onChange={(v) => onAdjustmentChange("blacks", v)}
          disabled={disabled}
        />
      </div>

      {/* White Balance */}
      <div className="panel">
        <h3 className="panel-title">White Balance</h3>
        <Slider
          label="Temperature"
          value={adjustments.temperature}
          min={-100}
          max={100}
          onChange={(v) => onAdjustmentChange("temperature", v)}
          disabled={disabled}
        />
        <Slider
          label="Tint"
          value={adjustments.tint}
          min={-100}
          max={100}
          onChange={(v) => onAdjustmentChange("tint", v)}
          disabled={disabled}
        />
      </div>

      {/* Color Channels */}
      <div className="panel">
        <h3 className="panel-title">Color Channels</h3>
        <Slider
          label="Red"
          value={adjustments.red}
          min={-100}
          max={100}
          onChange={(v) => onAdjustmentChange("red", v)}
          disabled={disabled}
          color="red"
        />
        <Slider
          label="Green"
          value={adjustments.green}
          min={-100}
          max={100}
          onChange={(v) => onAdjustmentChange("green", v)}
          disabled={disabled}
          color="green"
        />
        <Slider
          label="Blue"
          value={adjustments.blue}
          min={-100}
          max={100}
          onChange={(v) => onAdjustmentChange("blue", v)}
          disabled={disabled}
          color="blue"
        />
      </div>
    </div>
  );
}

export default ChannelEditor;
