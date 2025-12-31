import { useState, useCallback } from "react";
import {
  AppState,
  Adjustments,
  DEFAULT_ADJUSTMENTS,
  ImageData,
  HistogramData,
} from "../types";

const initialState: AppState = {
  imageData: null,
  imageUrl: null,
  adjustments: DEFAULT_ADJUSTMENTS,
  histogram: null,
  isLoading: false,
  error: null,
};

export function useImageState() {
  const [state, setState] = useState<AppState>(initialState);

  const setLoading = useCallback((isLoading: boolean) => {
    setState((prev) => ({ ...prev, isLoading, error: null }));
  }, []);

  const setError = useCallback((error: string) => {
    setState((prev) => ({ ...prev, error, isLoading: false }));
  }, []);

  const setImageData = useCallback((imageData: ImageData, imageUrl: string) => {
    setState((prev) => ({
      ...prev,
      imageData,
      imageUrl,
      adjustments: DEFAULT_ADJUSTMENTS,
      isLoading: false,
      error: null,
    }));
  }, []);

  const setImageUrl = useCallback((imageUrl: string) => {
    setState((prev) => ({ ...prev, imageUrl, isLoading: false }));
  }, []);

  const setAdjustments = useCallback((adjustments: Adjustments) => {
    setState((prev) => ({ ...prev, adjustments }));
  }, []);

  const updateAdjustment = useCallback(
    <K extends keyof Adjustments>(key: K, value: Adjustments[K]) => {
      setState((prev) => ({
        ...prev,
        adjustments: { ...prev.adjustments, [key]: value },
      }));
    },
    []
  );

  const resetAdjustments = useCallback(() => {
    setState((prev) => ({ ...prev, adjustments: DEFAULT_ADJUSTMENTS }));
  }, []);

  const setHistogram = useCallback((histogram: HistogramData) => {
    setState((prev) => ({ ...prev, histogram }));
  }, []);

  const reset = useCallback(() => {
    setState(initialState);
  }, []);

  return {
    state,
    setLoading,
    setError,
    setImageData,
    setImageUrl,
    setAdjustments,
    updateAdjustment,
    resetAdjustments,
    setHistogram,
    reset,
  };
}
