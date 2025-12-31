use crate::processing::raw_decoder;
use crate::state::{AppState, ImageData};
use base64::{engine::general_purpose::STANDARD, Engine};
use image::GenericImageView;
use std::path::Path;
use std::sync::Mutex;
use tauri::State;

/// Supported RAW file extensions
const RAW_EXTENSIONS: &[&str] = &[
    "cr2", "cr3", "nef", "arw", "orf", "rw2", "dng", "raf", "pef", "srw",
];

/// Check if a file is a RAW format
fn is_raw_file(path: &Path) -> bool {
    path.extension()
        .and_then(|ext| ext.to_str())
        .map(|ext| RAW_EXTENSIONS.contains(&ext.to_lowercase().as_str()))
        .unwrap_or(false)
}

/// Open an image file and load it into state
#[tauri::command]
pub async fn open_image(
    path: String,
    state: State<'_, Mutex<AppState>>,
) -> Result<ImageData, String> {
    let file_path = Path::new(&path);

    if !file_path.exists() {
        return Err("File does not exist".to_string());
    }

    let file_name = file_path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("unknown")
        .to_string();

    let is_raw = is_raw_file(file_path);

    // Load the image
    let (pixels, width, height) = if is_raw {
        raw_decoder::decode_raw(&path).map_err(|e| format!("Failed to decode RAW: {}", e))?
    } else {
        // Load standard image formats
        let img = image::open(&path).map_err(|e| format!("Failed to open image: {}", e))?;
        let (w, h) = img.dimensions();
        let rgba = img.to_rgba8();
        (rgba.into_raw(), w, h)
    };

    let image_data = ImageData {
        width,
        height,
        file_path: path.clone(),
        file_name,
        is_raw,
    };

    // Update state
    let mut app_state = state.lock().map_err(|_| "Failed to lock state")?;
    app_state.original_pixels = Some(pixels.clone());
    app_state.processed_pixels = Some(pixels);
    app_state.image_data = Some(image_data.clone());
    app_state.adjustments = Default::default();

    Ok(image_data)
}

/// Get the current processed image as base64-encoded PNG
#[tauri::command]
pub async fn get_current_image(state: State<'_, Mutex<AppState>>) -> Result<String, String> {
    let app_state = state.lock().map_err(|_| "Failed to lock state")?;

    let pixels = app_state
        .processed_pixels
        .as_ref()
        .ok_or("No image loaded")?;

    let image_data = app_state.image_data.as_ref().ok_or("No image data")?;

    // Create image buffer
    let img = image::RgbaImage::from_raw(image_data.width, image_data.height, pixels.clone())
        .ok_or("Failed to create image buffer")?;

    // Encode as PNG using image crate's save functionality
    let mut buffer = Vec::new();
    let mut cursor = std::io::Cursor::new(&mut buffer);
    img.write_to(&mut cursor, image::ImageFormat::Png)
        .map_err(|e| format!("Failed to encode image: {}", e))?;

    // Return as base64
    Ok(format!("data:image/png;base64,{}", STANDARD.encode(&buffer)))
}
