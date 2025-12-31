import { Adjustments, HistogramData } from "../types";

/**
 * Analyze histogram data and calculate recommended adjustments
 */
export function calculateAutoAdjustments(histogram: HistogramData): Adjustments {
  const totalPixels = histogram.luminance.reduce((sum, count) => sum + count, 0);

  if (totalPixels === 0) {
    return getDefaultAdjustments();
  }

  // Calculate luminance statistics
  const lumStats = calculateChannelStats(histogram.luminance, totalPixels);
  const redStats = calculateChannelStats(histogram.red, totalPixels);
  const greenStats = calculateChannelStats(histogram.green, totalPixels);
  const blueStats = calculateChannelStats(histogram.blue, totalPixels);

  // Check for blown highlights (significant pixels at 255)
  const highlightPixels = histogram.luminance[255] + histogram.luminance[254] + histogram.luminance[253];
  const highlightRatio = highlightPixels / totalPixels;
  const hasBlownHighlights = highlightRatio > 0.01; // More than 1% blown

  // Use median for exposure to be less affected by blown highlights
  const targetMedian = 120; // Slightly below middle for natural look
  const medianDiff = targetMedian - lumStats.median;

  // If highlights are blown, be more conservative with exposure
  // Use brightness instead to lift midtones without pushing highlights further
  let exposure = 0;
  let brightness = 0;

  if (hasBlownHighlights) {
    // Be very conservative - highlights are already blown
    // Only lift if image is genuinely dark (median < 80)
    if (lumStats.median < 80) {
      brightness = Math.min(12, Math.max(0, (80 - lumStats.median) * 0.2));
    }
    // Avoid adding exposure when highlights are blown
    exposure = 0;
  } else {
    // No blown highlights - can use exposure more freely
    exposure = (medianDiff / 128) * 1.0;
    brightness = lumStats.percentile10 < 10 ? Math.min(10, (10 - lumStats.percentile10) * 0.5) : 0;
  }

  // Calculate contrast based on histogram spread
  // Use percentile range for more robust measure
  const dynamicRange = lumStats.percentile90 - lumStats.percentile10;
  // Always add some contrast for a more vibrant look, more if dynamic range is compressed
  let contrast = 10; // Base contrast for vibrancy
  if (dynamicRange < 180) {
    contrast += Math.min(15, (180 - dynamicRange) * 0.12);
  }

  // Calculate temperature based on red vs blue channel balance
  // Compare medians for more robust color balance detection
  const colorBalance = redStats.median - blueStats.median;
  // Stronger correction factor - images often need more warming
  const temperature = -colorBalance * 0.5;

  // Calculate tint based on green channel vs red/blue average
  const rgAverage = (redStats.median + blueStats.median) / 2;
  const greenDiff = greenStats.median - rgAverage;
  const tint = -greenDiff * 0.3;

  // Calculate saturation based on channel separation
  // Always add some saturation for vibrancy, more if colors are muted
  const channelSeparation = Math.abs(redStats.median - greenStats.median) +
                            Math.abs(greenStats.median - blueStats.median) +
                            Math.abs(redStats.median - blueStats.median);
  const avgSeparation = channelSeparation / 3;
  let saturation = 8; // Base saturation boost
  if (avgSeparation < 30) {
    saturation += Math.min(15, (30 - avgSeparation) * 0.5);
  }

  return {
    red: 0,
    green: 0,
    blue: 0,
    exposure: clamp(Number(exposure.toFixed(1)), -2, 2),
    contrast: clamp(Math.round(contrast), -50, 50),
    brightness: clamp(Math.round(brightness), -50, 50),
    saturation: clamp(Math.round(saturation), -50, 50),
    temperature: clamp(Math.round(temperature), -50, 50),
    tint: clamp(Math.round(tint), -50, 50),
    blacks: 0,
    shadows: 0,
    highlights: 0,
    whites: 0,
  };
}

interface ChannelStats {
  mean: number;
  median: number;
  stdDev: number;
  percentile10: number;
  percentile90: number;
}

function calculateChannelStats(channel: number[], totalPixels: number): ChannelStats {
  // Calculate mean
  let sum = 0;
  for (let i = 0; i < 256; i++) {
    sum += i * channel[i];
  }
  const mean = sum / totalPixels;

  // Calculate standard deviation
  let varianceSum = 0;
  for (let i = 0; i < 256; i++) {
    varianceSum += channel[i] * Math.pow(i - mean, 2);
  }
  const stdDev = Math.sqrt(varianceSum / totalPixels);

  // Calculate percentiles and median
  const threshold10 = totalPixels * 0.1;
  const threshold50 = totalPixels * 0.5;
  const threshold90 = totalPixels * 0.9;
  let cumulative = 0;
  let percentile10 = 0;
  let median = 128;
  let percentile90 = 255;
  let found10 = false;
  let found50 = false;

  for (let i = 0; i < 256; i++) {
    cumulative += channel[i];
    if (!found10 && cumulative >= threshold10) {
      percentile10 = i;
      found10 = true;
    }
    if (!found50 && cumulative >= threshold50) {
      median = i;
      found50 = true;
    }
    if (cumulative >= threshold90) {
      percentile90 = i;
      break;
    }
  }

  return { mean, median, stdDev, percentile10, percentile90 };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getDefaultAdjustments(): Adjustments {
  return {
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
}
