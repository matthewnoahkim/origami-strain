# Origami STL Exporter

A simple web application that allows users to import origami crease patterns in FOLD format, adjust the folded state, and export 3D models as STL files.

## Features

1. **Import Crease Pattern**: Upload FOLD files containing origami crease pattern data
2. **Adjust Folded State**: Use a slider to control the degree of folding (0% = flat, 100% = fully folded)
3. **Export 3D Model**: Generate and download STL files of the folded origami

## How to Use

1. Open `index.html` in a web browser
2. Click "Choose File" and select a FOLD file
3. Use the slider to adjust the fold percentage
4. Click "Export as STL" to download the 3D model

## File Structure

- `index.html` - Main HTML interface
- `app.js` - Main application logic and UI handling
- `fold-parser.js` - FOLD file parsing and folding algorithms
- `stl-exporter.js` - STL file generation and export
- `sample-crane.fold` - Example FOLD file for testing

## FOLD Format

The application supports the FOLD format for origami crease patterns. FOLD files are JSON-based and contain:
- `vertices_coords`: 2D coordinates of vertices
- `edges_vertices`: Edge definitions connecting vertices
- `faces_vertices`: Face definitions using vertex indices
- `edges_assignment`: Mountain/valley fold assignments

## Technical Details

- **Folding Algorithm**: Simplified 3D transformation that creates bowl-like shapes with wave patterns
- **STL Export**: Binary STL format for efficient file size
- **Browser Compatibility**: Works in modern browsers with File API support

## Limitations

This is a simplified implementation that focuses on basic 3D structure generation rather than complex origami simulation. The folding algorithm creates geometric shapes rather than following traditional origami folding rules.

## Sample Files

Use the included `sample-crane.fold` file to test the application, or create your own FOLD files using origami design software.

## Browser Requirements

- Modern web browser with File API support
- JavaScript enabled
- No additional dependencies required
