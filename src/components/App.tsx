import { useCallback, useEffect, useRef, useState } from "react";
import { useImageState } from "../hooks/useImageState";
import { useTauriCommands } from "../hooks/useTauriCommands";
import { calculateAutoAdjustments } from "../utils/autoAdjust";
import { Adjustments, ViewTransform, DEFAULT_VIEW_TRANSFORM } from "../types";
import ImageCanvas from "./ImageCanvas";
import Sidebar from "./Sidebar";
import Toolbar from "./Toolbar";
import "../App.css";

function App() {
  const {
    state,
    setLoading,
    setError,
    setImageData,
    setImageUrl,
    setAdjustments,
    updateAdjustment,
    resetAdjustments,
    setHistogram,
  } = useImageState();

  const { openImage, applyAdjustments, resetAdjustments: resetCmd, getHistogram, exportImage } =
    useTauriCommands();

  // Debounce timer ref for adjustments
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Track when adjustments are being processed
  const [isProcessing, setIsProcessing] = useState(false);

  // View transform state (zoom/rotation - preview only)
  const [viewTransform, setViewTransform] = useState<ViewTransform>(DEFAULT_VIEW_TRANSFORM);

  // Handle opening an image
  const handleOpenImage = useCallback(async () => {
    try {
      setLoading(true);
      const result = await openImage();
      if (result) {
        setImageData(result.imageData, result.imageUrl);
        // Get initial histogram
        const histogram = await getHistogram();
        setHistogram(histogram);
      } else {
        setLoading(false);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to open image");
    }
  }, [openImage, setLoading, setImageData, setError, getHistogram, setHistogram]);

  // Handle adjustment changes with debounce
  const handleAdjustmentChange = useCallback(
    <K extends keyof Adjustments>(key: K, value: Adjustments[K]) => {
      updateAdjustment(key, value);
    },
    [updateAdjustment]
  );

  // Apply adjustments when they change (debounced)
  useEffect(() => {
    if (!state.imageData) return;

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Use adaptive debounce based on image size
    // Large images need more time to avoid overwhelming the backend
    const pixelCount = state.imageData.width * state.imageData.height;
    const debounceMs = pixelCount > 4000000 ? 250 : pixelCount > 1000000 ? 150 : 100;

    debounceRef.current = setTimeout(async () => {
      try {
        setIsProcessing(true);
        const imageUrl = await applyAdjustments(state.adjustments);
        setImageUrl(imageUrl);
        const histogram = await getHistogram();
        setHistogram(histogram);
      } catch (error) {
        console.error("Failed to apply adjustments:", error);
      } finally {
        setIsProcessing(false);
      }
    }, debounceMs);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [state.adjustments, state.imageData, applyAdjustments, setImageUrl, getHistogram, setHistogram]);

  // Handle reset adjustments
  const handleResetAdjustments = useCallback(async () => {
    try {
      resetAdjustments();
      const imageUrl = await resetCmd();
      setImageUrl(imageUrl);
      const histogram = await getHistogram();
      setHistogram(histogram);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to reset adjustments");
    }
  }, [resetAdjustments, resetCmd, setImageUrl, getHistogram, setHistogram, setError]);

  // Handle auto adjustments - analyze histogram and apply recommended settings
  const handleAutoAdjustments = useCallback(() => {
    if (!state.histogram) return;

    const autoAdjustments = calculateAutoAdjustments(state.histogram);
    setAdjustments(autoAdjustments);
  }, [state.histogram, setAdjustments]);

  // Handle view transform changes (zoom/rotation)
  const handleViewTransformChange = useCallback(
    (key: keyof ViewTransform, value: number) => {
      setViewTransform((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  // Reset view transform when opening a new image
  const handleResetViewTransform = useCallback(() => {
    setViewTransform(DEFAULT_VIEW_TRANSFORM);
  }, []);

  // Handle export
  const handleExport = useCallback(
    async (format: "jpeg" | "png" | "webp", quality: number) => {
      try {
        setLoading(true);
        const result = await exportImage(format, quality);
        if (result) {
          console.log("Exported to:", result);
        }
        setLoading(false);
      } catch (error) {
        setError(error instanceof Error ? error.message : "Failed to export image");
      }
    },
    [exportImage, setLoading, setError]
  );

  return (
    <div className="app">
      <Toolbar
        onOpen={handleOpenImage}
        onExport={handleExport}
        hasImage={!!state.imageData}
        isLoading={state.isLoading}
      />
      <div className="main-content">
        <ImageCanvas
          imageUrl={state.imageUrl}
          imageData={state.imageData}
          isLoading={state.isLoading}
          isProcessing={isProcessing}
          error={state.error}
          viewTransform={viewTransform}
        />
        <Sidebar
          adjustments={state.adjustments}
          histogram={state.histogram}
          onAdjustmentChange={handleAdjustmentChange}
          onReset={handleResetAdjustments}
          onAuto={handleAutoAdjustments}
          disabled={!state.imageData}
          viewTransform={viewTransform}
          onViewTransformChange={handleViewTransformChange}
        />
      </div>
    </div>
  );
}

export default App;
