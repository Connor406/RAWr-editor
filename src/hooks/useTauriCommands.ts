import { useCallback, useRef } from "react";
import {
  Adjustments,
  ExportOptions,
  HistogramData,
  ImageData,
} from "../types";

/** Supported image file extensions */
const IMAGE_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "tiff",
  "tif",
  "bmp",
  "gif",
];

/** Supported RAW file extensions */
const RAW_EXTENSIONS = [
  "cr2",
  "cr3",
  "nef",
  "arw",
  "orf",
  "rw2",
  "dng",
  "raf",
  "pef",
  "srw",
];

/** Check if running inside Tauri webview */
const isTauri = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

/** Open a browser file picker and return the selected file */
const openBrowserFilePicker = (): Promise<File | null> => {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = [...IMAGE_EXTENSIONS, ...RAW_EXTENSIONS]
      .map((ext) => `.${ext}`)
      .join(",");
    input.onchange = () => {
      const file = input.files?.[0] ?? null;
      resolve(file);
    };
    input.oncancel = () => resolve(null);
    input.click();
  });
};

/** Convert a File to a data URL */
const fileToDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
};

/** Get image dimensions from a data URL */
const getImageDimensions = (dataUrl: string): Promise<{ width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = dataUrl;
  });
};

export function useTauriCommands() {
  // Store current image URL for browser fallback mode
  const browserImageUrlRef = useRef<string | null>(null);

  /** Open file dialog and load an image */
  const openImage = useCallback(async (): Promise<{
    imageData: ImageData;
    imageUrl: string;
  } | null> => {
    // Use Tauri native dialog when available
    if (isTauri()) {
      const { invoke } = await import("@tauri-apps/api/core");
      const { open } = await import("@tauri-apps/plugin-dialog");

      const selected = await open({
        multiple: false,
        filters: [
          {
            name: "Images",
            extensions: [...IMAGE_EXTENSIONS, ...RAW_EXTENSIONS],
          },
          {
            name: "RAW Files",
            extensions: RAW_EXTENSIONS,
          },
          {
            name: "Standard Images",
            extensions: IMAGE_EXTENSIONS,
          },
        ],
      });

      if (!selected) {
        return null;
      }

      const path = typeof selected === "string" ? selected : (selected as string[])[0];
      const imageData = await invoke<ImageData>("open_image", { path });
      const imageUrl = await invoke<string>("get_current_image");

      return { imageData, imageUrl };
    }

    // Fallback to browser file picker
    const file = await openBrowserFilePicker();
    if (!file) {
      return null;
    }

    const imageUrl = await fileToDataUrl(file);
    const { width, height } = await getImageDimensions(imageUrl);
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    const isRaw = RAW_EXTENSIONS.includes(extension);

    const imageData: ImageData = {
      width,
      height,
      file_path: file.name,
      file_name: file.name,
      is_raw: isRaw,
    };

    // Store for browser fallback
    browserImageUrlRef.current = imageUrl;

    return { imageData, imageUrl };
  }, []);

  /** Apply adjustments and get updated image */
  const applyAdjustments = useCallback(
    async (adjustments: Adjustments): Promise<string> => {
      if (!isTauri()) {
        // In browser mode, return the current image (no adjustments applied)
        // Adjustments require Tauri backend for image processing
        return browserImageUrlRef.current ?? "";
      }
      const { invoke } = await import("@tauri-apps/api/core");
      return invoke<string>("apply_adjustments", {
        adjustmentsInput: adjustments,
      });
    },
    []
  );

  /** Reset all adjustments */
  const resetAdjustments = useCallback(async (): Promise<string> => {
    if (!isTauri()) {
      // In browser mode, return the original image
      return browserImageUrlRef.current ?? "";
    }
    const { invoke } = await import("@tauri-apps/api/core");
    return invoke<string>("reset_adjustments");
  }, []);

  /** Get histogram data */
  const getHistogram = useCallback(async (): Promise<HistogramData> => {
    if (!isTauri()) {
      // Return empty histogram data in browser mode
      const emptyChannel = new Array(256).fill(0);
      return {
        red: emptyChannel,
        green: emptyChannel,
        blue: emptyChannel,
        luminance: emptyChannel,
      };
    }
    const { invoke } = await import("@tauri-apps/api/core");
    return invoke<HistogramData>("get_histogram");
  }, []);

  /** Export image with options */
  const exportImage = useCallback(
    async (format: "jpeg" | "png" | "webp", quality: number): Promise<string | null> => {
      if (!isTauri()) {
        throw new Error("This feature requires the Tauri desktop app. Run with: npm run tauri dev");
      }
      const { invoke } = await import("@tauri-apps/api/core");
      const { save } = await import("@tauri-apps/plugin-dialog");

      const extensions: Record<string, string[]> = {
        jpeg: ["jpg", "jpeg"],
        png: ["png"],
        webp: ["webp"],
      };

      const selected = await save({
        filters: [
          {
            name: format.toUpperCase(),
            extensions: extensions[format],
          },
        ],
      });

      if (!selected) {
        return null;
      }

      const options: ExportOptions = {
        path: selected,
        format,
        quality,
      };

      return invoke<string>("export_image", { options });
    },
    []
  );

  return {
    openImage,
    applyAdjustments,
    resetAdjustments,
    getHistogram,
    exportImage,
  };
}
