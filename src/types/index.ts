/** Image adjustment parameters */
export interface Adjustments {
  /** Red channel multiplier (-100 to 100) */
  red: number;
  /** Green channel multiplier (-100 to 100) */
  green: number;
  /** Blue channel multiplier (-100 to 100) */
  blue: number;
  /** Exposure compensation (-5.0 to 5.0 EV) */
  exposure: number;
  /** Contrast adjustment (-100 to 100) */
  contrast: number;
  /** Brightness adjustment (-100 to 100) */
  brightness: number;
  /** Saturation adjustment (-100 to 100) */
  saturation: number;
  /** Temperature adjustment (warm/cool, -100 to 100) */
  temperature: number;
  /** Tint adjustment (green/magenta, -100 to 100) */
  tint: number;
  /** Blacks adjustment - darkest tones (-100 to 100) */
  blacks: number;
  /** Shadows adjustment - dark midtones (-100 to 100) */
  shadows: number;
  /** Highlights adjustment - bright midtones (-100 to 100) */
  highlights: number;
  /** Whites adjustment - brightest tones (-100 to 100) */
  whites: number;
}

/** Default adjustment values */
export const DEFAULT_ADJUSTMENTS: Adjustments = {
  red: 0,
  green: 0,
  blue: 0,
  exposure: 0,
  contrast: 0,
  brightness: 0,
  saturation: 0,
  temperature: 0,
  tint: 0,
  blacks: 0,
  shadows: 0,
  highlights: 0,
  whites: 0,
};

/** Image metadata */
export interface ImageData {
  /** Original image width */
  width: number;
  /** Original image height */
  height: number;
  /** File path of the loaded image */
  file_path: string;
  /** File name */
  file_name: string;
  /** Whether it's a RAW file */
  is_raw: boolean;
}

/** Histogram data for display */
export interface HistogramData {
  red: number[];
  green: number[];
  blue: number[];
  luminance: number[];
}

/** View transform for preview (not applied to export) */
export interface ViewTransform {
  /** Zoom level (0.25 to 4) */
  zoom: number;
  /** Rotation in degrees (0, 90, 180, 270) */
  rotation: number;
}

/** Default view transform values */
export const DEFAULT_VIEW_TRANSFORM: ViewTransform = {
  zoom: 1,
  rotation: 0,
};

/** Export format options */
export type ExportFormat = "jpeg" | "png" | "webp";

/** Export options */
export interface ExportOptions {
  /** Output file path */
  path: string;
  /** Export format */
  format: ExportFormat;
  /** Quality (1-100, for JPEG and WEBP) */
  quality: number;
  /** Optional resize width */
  width?: number;
  /** Optional resize height */
  height?: number;
}

/** Application state */
export interface AppState {
  /** Current image metadata */
  imageData: ImageData | null;
  /** Current image as base64 data URL */
  imageUrl: string | null;
  /** Current adjustments */
  adjustments: Adjustments;
  /** Histogram data */
  histogram: HistogramData | null;
  /** Loading state */
  isLoading: boolean;
  /** Error message */
  error: string | null;
}
