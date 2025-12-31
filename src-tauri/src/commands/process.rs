use crate::processing::adjustments;
use crate::state::{Adjustments, AppState, HistogramData};
use base64::{engine::general_purpose::STANDARD, Engine};
use std::sync::Mutex;
use tauri::State;

/// Apply adjustments to the image and return the processed result as base64
#[tauri::command]
pub async fn apply_adjustments(
    adjustments_input: Adjustments,
    state: State<'_, Mutex<AppState>>,
) -> Result<String, String> {
    let mut app_state = state.lock().map_err(|_| "Failed to lock state")?;

    let original = app_state
        .original_pixels
        .as_ref()
        .ok_or("No image loaded")?
        .clone();

    let image_data = app_state.image_data.as_ref().ok_or("No image data")?.clone();

    // Apply adjustments
    let processed = adjustments::apply_all(&original, &adjustments_input);

    // Store the adjustments and processed pixels
    app_state.adjustments = adjustments_input;
    app_state.processed_pixels = Some(processed.clone());

    // Create image - convert RGBA to RGB for JPEG
    let rgb_pixels: Vec<u8> = processed
        .chunks(4)
        .flat_map(|chunk| [chunk[0], chunk[1], chunk[2]])
        .collect();

    let img = image::RgbImage::from_raw(image_data.width, image_data.height, rgb_pixels)
        .ok_or("Failed to create image buffer")?;

    // Encode as JPEG (much faster than PNG for large images)
    let mut buffer = Vec::new();
    let mut cursor = std::io::Cursor::new(&mut buffer);
    let mut encoder = image::codecs::jpeg::JpegEncoder::new_with_quality(&mut cursor, 85);
    encoder
        .encode_image(&img)
        .map_err(|e| format!("Failed to encode image: {}", e))?;

    Ok(format!("data:image/jpeg;base64,{}", STANDARD.encode(&buffer)))
}

/// Reset all adjustments to defaults
#[tauri::command]
pub async fn reset_adjustments(state: State<'_, Mutex<AppState>>) -> Result<String, String> {
    let mut app_state = state.lock().map_err(|_| "Failed to lock state")?;

    let original = app_state
        .original_pixels
        .as_ref()
        .ok_or("No image loaded")?
        .clone();

    let image_data = app_state.image_data.as_ref().ok_or("No image data")?.clone();

    // Reset adjustments
    app_state.reset_adjustments();
    app_state.processed_pixels = Some(original.clone());

    // Create image - convert RGBA to RGB for JPEG
    let rgb_pixels: Vec<u8> = original
        .chunks(4)
        .flat_map(|chunk| [chunk[0], chunk[1], chunk[2]])
        .collect();

    let img = image::RgbImage::from_raw(image_data.width, image_data.height, rgb_pixels)
        .ok_or("Failed to create image buffer")?;

    // Encode as JPEG (much faster than PNG for large images)
    let mut buffer = Vec::new();
    let mut cursor = std::io::Cursor::new(&mut buffer);
    let mut encoder = image::codecs::jpeg::JpegEncoder::new_with_quality(&mut cursor, 85);
    encoder
        .encode_image(&img)
        .map_err(|e| format!("Failed to encode image: {}", e))?;

    Ok(format!("data:image/jpeg;base64,{}", STANDARD.encode(&buffer)))
}

/// Calculate histogram data for the current processed image
#[tauri::command]
pub async fn get_histogram(state: State<'_, Mutex<AppState>>) -> Result<HistogramData, String> {
    let app_state = state.lock().map_err(|_| "Failed to lock state")?;

    let pixels = app_state
        .processed_pixels
        .as_ref()
        .ok_or("No image loaded")?;

    let mut histogram = HistogramData {
        red: vec![0u32; 256],
        green: vec![0u32; 256],
        blue: vec![0u32; 256],
        luminance: vec![0u32; 256],
    };

    // Calculate histogram
    for chunk in pixels.chunks(4) {
        if chunk.len() >= 3 {
            let r = chunk[0] as usize;
            let g = chunk[1] as usize;
            let b = chunk[2] as usize;

            histogram.red[r] += 1;
            histogram.green[g] += 1;
            histogram.blue[b] += 1;

            // Calculate luminance (ITU-R BT.601)
            let lum = (0.299 * chunk[0] as f32 + 0.587 * chunk[1] as f32 + 0.114 * chunk[2] as f32)
                as usize;
            let lum = lum.min(255);
            histogram.luminance[lum] += 1;
        }
    }

    Ok(histogram)
}
