import { ImageData, ViewTransform } from "../types";

interface ImageCanvasProps {
  imageUrl: string | null;
  imageData: ImageData | null;
  isLoading: boolean;
  isProcessing?: boolean;
  error: string | null;
  viewTransform?: ViewTransform;
}

function ImageCanvas({ imageUrl, imageData, isLoading, isProcessing, error, viewTransform }: ImageCanvasProps) {
  if (error) {
    return (
      <div className="image-canvas">
        <div className="canvas-placeholder error">
          <span className="error-icon">!</span>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="image-canvas">
        <div className="canvas-placeholder loading">
          <div className="spinner" />
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!imageUrl || !imageData) {
    return (
      <div className="image-canvas">
        <div className="canvas-placeholder">
          <div className="placeholder-icon">
            <svg
              width="64"
              height="64"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="M21 15l-5-5L5 21" />
            </svg>
          </div>
          <p>Open an image to start editing</p>
          <p className="hint">Supports RAW (CR2, NEF, ARW, DNG) and standard formats</p>
        </div>
      </div>
    );
  }

  const transformStyle = viewTransform
    ? {
        transform: `scale(${viewTransform.zoom}) rotate(${viewTransform.rotation}deg)`,
        transformOrigin: "center",
        transition: "transform 0.15s ease",
      }
    : undefined;

  return (
    <div className="image-canvas">
      <div className="canvas-container">
        <img
          src={imageUrl}
          alt={imageData.file_name}
          className="preview-image"
          style={transformStyle}
        />
        {isProcessing && (
          <div className="processing-overlay">
            <div className="processing-spinner" />
          </div>
        )}
      </div>
      <div className="image-info">
        <span className="file-name">{imageData.file_name}</span>
        <span className="dimensions">
          {imageData.width} × {imageData.height}
        </span>
        {imageData.is_raw && <span className="badge raw">RAW</span>}
      </div>
    </div>
  );
}

export default ImageCanvas;
