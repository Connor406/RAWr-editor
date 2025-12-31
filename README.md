# RAWr Editor

![RAWr Editor Preview](preview.png)

A fast, native photo editing application built with Tauri, React, and Rust. Features RAW file support, real-time adjustments, and a professional-grade tone curve.

## Features

- **RAW File Support** - Open and edit RAW files (CR2, NEF, ARW, DNG, and more) with automatic demosaicing and white balance
- **Real-time Adjustments** - Instant preview with parallel processing powered by Rayon
- **Tone Controls** - Fine-tune Blacks, Shadows, Highlights, and Whites with visual tone curve
- **Basic Adjustments** - Exposure, Brightness, Contrast, Saturation
- **White Balance** - Temperature and Tint controls
- **Color Channels** - Individual Red, Green, Blue channel adjustments
- **Live Histogram** - Real-time RGB and luminance histogram
- **Auto Adjust** - Intelligent automatic adjustments based on histogram analysis
- **Export Options** - Save as JPEG, PNG, or WebP with quality control

## Supported Formats

### RAW Formats
- Canon: CR2, CR3
- Nikon: NEF, NRW
- Sony: ARW
- Fujifilm: RAF
- Olympus: ORF
- Panasonic: RW2
- Adobe: DNG
- And many more...

### Standard Formats
- JPEG/JPG
- PNG
- WebP
- TIFF
- BMP

## Installation

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later)
- [Rust](https://rustup.rs/) (latest stable)
- [Tauri Prerequisites](https://tauri.app/v1/guides/getting-started/prerequisites)

### Build from Source

```bash
# Clone the repository
git clone https://github.com/yourusername/rawr-editor.git
cd rawr-editor

# Install dependencies
npm install

# Run in development mode
npm run tauri dev

# Build for production
npm run tauri build
```

## Usage

1. Click **Open Image** to select a photo (supports RAW and standard formats)
2. Use the adjustment sliders in the sidebar to edit your image
3. The **Tone** panel provides precise control over different luminance ranges
4. Click **Auto** for intelligent automatic adjustments
5. Click **Reset** to revert all changes
6. Click **Export** to save your edited image

## Architecture

- **Frontend**: React + TypeScript + Vite
- **Backend**: Rust + Tauri
- **RAW Processing**: rawloader crate with custom demosaicing
- **Parallel Processing**: Rayon for multi-threaded pixel operations

## Development

```bash
# Start development server
npm run tauri dev

# Type check
npm run build

# Format code
cargo fmt --manifest-path src-tauri/Cargo.toml
```

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- [Tauri](https://tauri.app/) - Build cross-platform desktop apps
- [rawloader](https://crates.io/crates/rawloader) - RAW file decoding
- [Rayon](https://crates.io/crates/rayon) - Data parallelism library
- [image](https://crates.io/crates/image) - Image processing library
