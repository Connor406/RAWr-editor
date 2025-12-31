use crate::state::Adjustments;
use rayon::prelude::*;

/// Apply all adjustments to the image pixels using parallel processing
pub fn apply_all(pixels: &[u8], adj: &Adjustments) -> Vec<u8> {
    let mut result = pixels.to_vec();

    // Pre-calculate adjustment factors to avoid repeated computation
    let exposure_factor = if adj.exposure != 0.0 {
        Some(2.0_f32.powf(adj.exposure))
    } else {
        None
    };

    let brightness_offset = if adj.brightness != 0.0 {
        Some(adj.brightness * 2.55)
    } else {
        None
    };

    let contrast_factor = if adj.contrast != 0.0 {
        Some((259.0 * (adj.contrast + 255.0)) / (255.0 * (259.0 - adj.contrast)))
    } else {
        None
    };

    let red_factor = if adj.red != 0.0 {
        Some(1.0 + (adj.red / 100.0))
    } else {
        None
    };

    let green_factor = if adj.green != 0.0 {
        Some(1.0 + (adj.green / 100.0))
    } else {
        None
    };

    let blue_factor = if adj.blue != 0.0 {
        Some(1.0 + (adj.blue / 100.0))
    } else {
        None
    };

    let temp_factor = if adj.temperature != 0.0 {
        Some(adj.temperature / 100.0)
    } else {
        None
    };

    let tint_factor = if adj.tint != 0.0 {
        Some(adj.tint / 100.0)
    } else {
        None
    };

    let sat_factor = if adj.saturation != 0.0 {
        Some(1.0 + (adj.saturation / 100.0))
    } else {
        None
    };

    // Tonal range adjustments
    let blacks_adj = if adj.blacks != 0.0 {
        Some(adj.blacks * 2.55) // Scale to 0-255 range
    } else {
        None
    };

    let shadows_adj = if adj.shadows != 0.0 {
        Some(adj.shadows * 2.55)
    } else {
        None
    };

    let highlights_adj = if adj.highlights != 0.0 {
        Some(adj.highlights * 2.55)
    } else {
        None
    };

    let whites_adj = if adj.whites != 0.0 {
        Some(adj.whites * 2.55)
    } else {
        None
    };

    // Process pixels in parallel using rayon
    result.par_chunks_mut(4).for_each(|chunk| {
        if chunk.len() < 4 {
            return;
        }

        let mut r = chunk[0] as f32;
        let mut g = chunk[1] as f32;
        let mut b = chunk[2] as f32;

        // Apply exposure
        if let Some(factor) = exposure_factor {
            r *= factor;
            g *= factor;
            b *= factor;
        }

        // Apply brightness
        if let Some(offset) = brightness_offset {
            r += offset;
            g += offset;
            b += offset;
        }

        // Apply contrast
        if let Some(factor) = contrast_factor {
            r = factor * (r - 128.0) + 128.0;
            g = factor * (g - 128.0) + 128.0;
            b = factor * (b - 128.0) + 128.0;
        }

        // Apply color channel adjustments
        if let Some(factor) = red_factor {
            r *= factor;
        }
        if let Some(factor) = green_factor {
            g *= factor;
        }
        if let Some(factor) = blue_factor {
            b *= factor;
        }

        // Apply temperature
        if let Some(tf) = temp_factor {
            if tf > 0.0 {
                r *= 1.0 + tf * 0.3;
                b *= 1.0 - tf * 0.3;
            } else {
                r *= 1.0 + tf * 0.3;
                b *= 1.0 - tf * 0.3;
            }
        }

        // Apply tint
        if let Some(tf) = tint_factor {
            if tf > 0.0 {
                g *= 1.0 + tf * 0.2;
            } else {
                r *= 1.0 - tf * 0.15;
                b *= 1.0 - tf * 0.15;
            }
        }

        // Apply saturation
        if let Some(sf) = sat_factor {
            let luminance = 0.299 * r + 0.587 * g + 0.114 * b;
            r = luminance + sf * (r - luminance);
            g = luminance + sf * (g - luminance);
            b = luminance + sf * (b - luminance);
        }

        // Apply tonal range adjustments
        // Calculate luminance for tonal targeting
        let lum = (0.299 * r + 0.587 * g + 0.114 * b).clamp(0.0, 255.0);

        // Blacks: affects darkest tones (0-64), smooth falloff
        if let Some(adj) = blacks_adj {
            let weight = (1.0 - lum / 64.0).max(0.0).powi(2);
            r += adj * weight;
            g += adj * weight;
            b += adj * weight;
        }

        // Shadows: affects dark midtones (0-128), bell curve centered around 64
        if let Some(adj) = shadows_adj {
            let normalized = lum / 255.0;
            let weight = (-((normalized - 0.25) * 4.0).powi(2)).exp() * 0.8;
            r += adj * weight;
            g += adj * weight;
            b += adj * weight;
        }

        // Highlights: affects bright midtones (128-255), bell curve centered around 192
        if let Some(adj) = highlights_adj {
            let normalized = lum / 255.0;
            let weight = (-((normalized - 0.75) * 4.0).powi(2)).exp() * 0.8;
            r += adj * weight;
            g += adj * weight;
            b += adj * weight;
        }

        // Whites: affects brightest tones (192-255), smooth ramp up
        if let Some(adj) = whites_adj {
            let weight = ((lum - 192.0) / 63.0).max(0.0).min(1.0).powi(2);
            r += adj * weight;
            g += adj * weight;
            b += adj * weight;
        }

        // Clamp values to valid range
        chunk[0] = r.clamp(0.0, 255.0) as u8;
        chunk[1] = g.clamp(0.0, 255.0) as u8;
        chunk[2] = b.clamp(0.0, 255.0) as u8;
    });

    result
}

/// Apply only exposure adjustment
pub fn apply_exposure(pixels: &[u8], exposure: f32) -> Vec<u8> {
    let mut result = pixels.to_vec();
    let factor = 2.0_f32.powf(exposure);

    for chunk in result.chunks_mut(4) {
        if chunk.len() >= 3 {
            chunk[0] = ((chunk[0] as f32 * factor).clamp(0.0, 255.0)) as u8;
            chunk[1] = ((chunk[1] as f32 * factor).clamp(0.0, 255.0)) as u8;
            chunk[2] = ((chunk[2] as f32 * factor).clamp(0.0, 255.0)) as u8;
        }
    }

    result
}

/// Convert to grayscale (for testing/preview)
pub fn to_grayscale(pixels: &[u8]) -> Vec<u8> {
    let mut result = pixels.to_vec();

    for chunk in result.chunks_mut(4) {
        if chunk.len() >= 3 {
            let gray =
                (0.299 * chunk[0] as f32 + 0.587 * chunk[1] as f32 + 0.114 * chunk[2] as f32) as u8;
            chunk[0] = gray;
            chunk[1] = gray;
            chunk[2] = gray;
        }
    }

    result
}
