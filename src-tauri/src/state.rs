use serde::{Deserialize, Serialize};

/// Image adjustment parameters
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct Adjustments {
    /// Red channel multiplier (-100 to 100)
    pub red: f32,
    /// Green channel multiplier (-100 to 100)
    pub green: f32,
    /// Blue channel multiplier (-100 to 100)
    pub blue: f32,
    /// Exposure compensation (-5.0 to 5.0 EV)
    pub exposure: f32,
    /// Contrast adjustment (-100 to 100)
    pub contrast: f32,
    /// Brightness adjustment (-100 to 100)
    pub brightness: f32,
    /// Saturation adjustment (-100 to 100)
    pub saturation: f32,
    /// Temperature adjustment (warm/cool, -100 to 100)
    pub temperature: f32,
    /// Tint adjustment (green/magenta, -100 to 100)
    pub tint: f32,
    /// Blacks adjustment - darkest tones (-100 to 100)
    #[serde(default)]
    pub blacks: f32,
    /// Shadows adjustment - dark midtones (-100 to 100)
    #[serde(default)]
    pub shadows: f32,
    /// Highlights adjustment - bright midtones (-100 to 100)
    #[serde(default)]
    pub highlights: f32,
    /// Whites adjustment - brightest tones (-100 to 100)
    #[serde(default)]
    pub whites: f32,
}

/// Histogram data for display
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct HistogramData {
    pub red: Vec<u32>,
    pub green: Vec<u32>,
    pub blue: Vec<u32>,
    pub luminance: Vec<u32>,
}

/// Current image state
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ImageData {
    /// Original image width
    pub width: u32,
    /// Original image height
    pub height: u32,
    /// File path of the loaded image
    pub file_path: String,
    /// File name
    pub file_name: String,
    /// Whether it's a RAW file
    pub is_raw: bool,
}

/// Application state
#[derive(Debug, Default)]
pub struct AppState {
    /// Raw pixel data of the original image (RGBA)
    pub original_pixels: Option<Vec<u8>>,
    /// Processed pixel data after adjustments (RGBA)
    pub processed_pixels: Option<Vec<u8>>,
    /// Current image metadata
    pub image_data: Option<ImageData>,
    /// Current adjustment settings
    pub adjustments: Adjustments,
}

impl AppState {
    pub fn reset(&mut self) {
        self.original_pixels = None;
        self.processed_pixels = None;
        self.image_data = None;
        self.adjustments = Adjustments::default();
    }

    pub fn reset_adjustments(&mut self) {
        self.adjustments = Adjustments::default();
    }
}
