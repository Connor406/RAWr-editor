use crate::state::AppState;
use image::ImageFormat;
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::State;

/// Export format options
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ExportFormat {
    Jpeg,
    Png,
    Webp,
}

/// Export options
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExportOptions {
    /// Output file path
    pub path: String,
    /// Export format
    pub format: ExportFormat,
    /// Quality (1-100, for JPEG and WEBP)
    pub quality: u8,
    /// Optional resize width (maintains aspect ratio if only one dimension specified)
    pub width: Option<u32>,
    /// Optional resize height
    pub height: Option<u32>,
}

/// Export the current processed image
#[tauri::command]
pub async fn export_image(
    options: ExportOptions,
    state: State<'_, Mutex<AppState>>,
) -> Result<String, String> {
    let app_state = state.lock().map_err(|_| "Failed to lock state")?;

    let pixels = app_state
        .processed_pixels
        .as_ref()
        .ok_or("No image loaded")?;

    let image_data = app_state.image_data.as_ref().ok_or("No image data")?;

    // Create image from pixels
    let img = image::RgbaImage::from_raw(image_data.width, image_data.height, pixels.clone())
        .ok_or("Failed to create image buffer")?;

    let mut final_img = image::DynamicImage::ImageRgba8(img);

    // Handle resizing if requested
    if let Some(target_width) = options.width {
        let target_height = options.height.unwrap_or_else(|| {
            let aspect = image_data.height as f32 / image_data.width as f32;
            (target_width as f32 * aspect) as u32
        });
        final_img = final_img.resize_exact(
            target_width,
            target_height,
            image::imageops::FilterType::Lanczos3,
        );
    } else if let Some(target_height) = options.height {
        let aspect = image_data.width as f32 / image_data.height as f32;
        let target_width = (target_height as f32 * aspect) as u32;
        final_img = final_img.resize_exact(
            target_width,
            target_height,
            image::imageops::FilterType::Lanczos3,
        );
    }

    // Determine the output format
    let format = match options.format {
        ExportFormat::Jpeg => ImageFormat::Jpeg,
        ExportFormat::Png => ImageFormat::Png,
        ExportFormat::Webp => ImageFormat::WebP,
    };

    // Save the image
    final_img
        .save_with_format(&options.path, format)
        .map_err(|e| format!("Failed to save image: {}", e))?;

    Ok(options.path)
}
