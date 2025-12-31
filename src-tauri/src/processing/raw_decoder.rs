use rawloader::RawLoader;
use rayon::prelude::*;
use std::path::Path;

/// Decode a RAW file and return RGBA pixels with dimensions
pub fn decode_raw(path: &str) -> Result<(Vec<u8>, u32, u32), Box<dyn std::error::Error>> {
    let file_path = Path::new(path);

    // Load the raw image
    let raw_loader = RawLoader::new();
    let raw_image = raw_loader.decode_file(file_path)?;

    let width = raw_image.width;
    let height = raw_image.height;

    // Get white balance multipliers from camera
    // These correct the color channels to produce neutral colors
    let wb = &raw_image.wb_coeffs;
    // Normalize WB coefficients (typically green is the reference)
    let wb_min = wb[0].min(wb[1]).min(wb[2]).max(0.001);
    let wb_r = wb[0] / wb_min;
    let wb_g = wb[1] / wb_min;
    let wb_b = wb[2] / wb_min;

    // Get black and white levels per channel if available
    let black_levels = &raw_image.blacklevels;
    let white_levels = &raw_image.whitelevels;

    // Get CFA pattern from the raw image
    let cfa = &raw_image.cfa;

    // Get the raw data as f32 for better precision during processing
    // Apply per-channel black level subtraction and white balance
    let raw_data: Vec<f32> = match &raw_image.data {
        rawloader::RawImageData::Integer(data) => {
            data.iter()
                .enumerate()
                .map(|(i, &v)| {
                    let x = i % width;
                    let y = i / width;
                    let color = cfa.color_at(y, x);

                    // Get per-channel black and white levels
                    let black = black_levels[color.min(3)] as f32;
                    let white = white_levels[color.min(3)] as f32;

                    // Normalize to 0-1 range
                    let normalized = ((v as f32 - black) / (white - black)).clamp(0.0, 1.0);

                    // Apply white balance based on channel
                    let wb_mult = match color {
                        0 => wb_r,
                        1 | 3 => wb_g,
                        2 => wb_b,
                        _ => 1.0,
                    };

                    (normalized * wb_mult).clamp(0.0, 1.0)
                })
                .collect()
        }
        rawloader::RawImageData::Float(data) => {
            data.iter()
                .enumerate()
                .map(|(i, &v)| {
                    let x = i % width;
                    let y = i / width;
                    let color = cfa.color_at(y, x);

                    let wb_mult = match color {
                        0 => wb_r,
                        1 | 3 => wb_g,
                        2 => wb_b,
                        _ => 1.0,
                    };

                    (v * wb_mult).clamp(0.0, 1.0)
                })
                .collect()
        }
    };

    // Perform bilinear demosaicing using the actual CFA pattern (parallelized)
    let mut rgb_pixels = vec![0u8; width * height * 3];
    let row_size = width * 3;

    // Process rows in parallel
    rgb_pixels
        .par_chunks_mut(row_size)
        .enumerate()
        .for_each(|(y, row)| {
            let yi = y as isize;
            let width_i = width as isize;
            let height_i = height as isize;

            // Helper to safely get pixel value
            let get_pixel = |x: isize, y: isize| -> f32 {
                if x < 0 || y < 0 || x >= width_i || y >= height_i {
                    return 0.0;
                }
                raw_data.get((y as usize) * width + (x as usize)).copied().unwrap_or(0.0)
            };

            for x in 0..width {
                let xi = x as isize;

                // Get the color at this position from the CFA pattern
                let color = cfa.color_at(y, x);
                let current_val = get_pixel(xi, yi);

                // Neighbor coordinates
                let adjacent = [(xi-1, yi), (xi+1, yi), (xi, yi-1), (xi, yi+1)];
                let diagonal = [(xi-1, yi-1), (xi+1, yi-1), (xi-1, yi+1), (xi+1, yi+1)];
                let horizontal = [(xi-1, yi), (xi+1, yi)];
                let vertical = [(xi, yi-1), (xi, yi+1)];

                // Count and sum helpers
                let count_and_sum = |coords: &[(isize, isize)]| -> (f32, f32) {
                    let mut count = 0.0;
                    let mut sum = 0.0;
                    for &(cx, cy) in coords {
                        if cx >= 0 && cy >= 0 && cx < width_i && cy < height_i {
                            count += 1.0;
                            sum += get_pixel(cx, cy);
                        }
                    }
                    (count, sum)
                };

                let (r, g, b) = match color {
                    0 => {
                        let r = current_val;
                        let (g_count, g_sum) = count_and_sum(&adjacent);
                        let g = if g_count > 0.0 { g_sum / g_count } else { 0.0 };
                        let (b_count, b_sum) = count_and_sum(&diagonal);
                        let b = if b_count > 0.0 { b_sum / b_count } else { 0.0 };
                        (r, g, b)
                    }
                    1 | 3 => {
                        let g = current_val;
                        let left_color = if x > 0 { cfa.color_at(y, x - 1) } else { 1 };

                        if left_color == 0 || left_color == 2 {
                            let (h_count, h_sum) = count_and_sum(&horizontal);
                            let (v_count, v_sum) = count_and_sum(&vertical);
                            let r = if left_color == 0 {
                                if h_count > 0.0 { h_sum / h_count } else { 0.0 }
                            } else {
                                if v_count > 0.0 { v_sum / v_count } else { 0.0 }
                            };
                            let b = if left_color == 2 {
                                if h_count > 0.0 { h_sum / h_count } else { 0.0 }
                            } else {
                                if v_count > 0.0 { v_sum / v_count } else { 0.0 }
                            };
                            (r, g, b)
                        } else {
                            let top_color = if y > 0 { cfa.color_at(y - 1, x) } else { 1 };
                            let (h_count, h_sum) = count_and_sum(&horizontal);
                            let (v_count, v_sum) = count_and_sum(&vertical);
                            let r = if top_color == 0 {
                                if v_count > 0.0 { v_sum / v_count } else { 0.0 }
                            } else {
                                if h_count > 0.0 { h_sum / h_count } else { 0.0 }
                            };
                            let b = if top_color == 2 {
                                if v_count > 0.0 { v_sum / v_count } else { 0.0 }
                            } else {
                                if h_count > 0.0 { h_sum / h_count } else { 0.0 }
                            };
                            (r, g, b)
                        }
                    }
                    2 => {
                        let b = current_val;
                        let (g_count, g_sum) = count_and_sum(&adjacent);
                        let g = if g_count > 0.0 { g_sum / g_count } else { 0.0 };
                        let (r_count, r_sum) = count_and_sum(&diagonal);
                        let r = if r_count > 0.0 { r_sum / r_count } else { 0.0 };
                        (r, g, b)
                    }
                    _ => (current_val, current_val, current_val)
                };

                // Apply exposure boost
                let exposure_boost = 2.0;
                let r = (r * exposure_boost).clamp(0.0, 1.0);
                let g = (g * exposure_boost).clamp(0.0, 1.0);
                let b = (b * exposure_boost).clamp(0.0, 1.0);

                // Apply S-curve for contrast
                let s_curve = |x: f32| -> f32 {
                    (((x - 0.5) * std::f32::consts::PI).sin() + 1.0) / 2.0
                };
                let r = s_curve(r);
                let g = s_curve(g);
                let b = s_curve(b);

                // Apply saturation boost
                let saturation_boost = 1.5;
                let luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
                let r = luminance + (r - luminance) * saturation_boost;
                let g = luminance + (g - luminance) * saturation_boost;
                let b = luminance + (b - luminance) * saturation_boost;

                // Apply gamma correction and convert to 8-bit
                let gamma = 2.2;
                let rgb_idx = x * 3;
                row[rgb_idx] = (r.clamp(0.0, 1.0).powf(1.0 / gamma) * 255.0) as u8;
                row[rgb_idx + 1] = (g.clamp(0.0, 1.0).powf(1.0 / gamma) * 255.0) as u8;
                row[rgb_idx + 2] = (b.clamp(0.0, 1.0).powf(1.0 / gamma) * 255.0) as u8;
            }
        });

    // Convert RGB to RGBA
    let mut rgba_pixels = Vec::with_capacity(width * height * 4);
    for chunk in rgb_pixels.chunks(3) {
        if chunk.len() >= 3 {
            rgba_pixels.push(chunk[0]);
            rgba_pixels.push(chunk[1]);
            rgba_pixels.push(chunk[2]);
            rgba_pixels.push(255);
        }
    }

    Ok((rgba_pixels, width as u32, height as u32))
}

/// Get supported RAW format extensions
pub fn supported_extensions() -> Vec<&'static str> {
    vec![
        "cr2",  // Canon
        "cr3",  // Canon
        "nef",  // Nikon
        "arw",  // Sony
        "orf",  // Olympus
        "rw2",  // Panasonic
        "dng",  // Adobe DNG
        "raf",  // Fujifilm
        "pef",  // Pentax
        "srw",  // Samsung
        "3fr",  // Hasselblad
        "fff",  // Hasselblad
        "iiq",  // Phase One
        "mrw",  // Minolta
        "nrw",  // Nikon
        "rwl",  // Leica
        "x3f",  // Sigma
    ]
}
