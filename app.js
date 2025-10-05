/**
 * Main Application Logic
 * Handles UI interactions and coordinates between parser and exporter
 */

class OrigamiApp {
    constructor() {
        this.foldParser = new FoldParser();
        this.stlExporter = new STLExporter();
        this.physicsSimulator = new PhysicsSimulator();
        this.currentFoldData = null;
        this.currentVertices = null;
        
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        // File input handler
        const fileInput = document.getElementById('foldFile');
        fileInput.addEventListener('change', (e) => this.handleFileUpload(e));
        
        // Slider handler
        const slider = document.getElementById('foldSlider');
        const sliderValue = document.getElementById('foldValue');
        slider.addEventListener('input', (e) => {
            const value = e.target.value;
            sliderValue.textContent = value + '%';
            this.updateFolding(parseInt(value));
        });
        
        // Physics settings handlers
        const iterationsSlider = document.getElementById('iterationsSlider');
        const iterationsValue = document.getElementById('iterationsValue');
        iterationsSlider.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            iterationsValue.textContent = value;
            this.physicsSimulator.iterations = value;
            this.updateFolding(parseInt(document.getElementById('foldSlider').value));
        });
        
        const stepSizeSlider = document.getElementById('stepSizeSlider');
        const stepSizeValue = document.getElementById('stepSizeValue');
        stepSizeSlider.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            stepSizeValue.textContent = value.toFixed(2);
            this.physicsSimulator.stepSize = value;
            this.updateFolding(parseInt(document.getElementById('foldSlider').value));
        });
        
        const creaseWeightSlider = document.getElementById('creaseWeightSlider');
        const creaseWeightValue = document.getElementById('creaseWeightValue');
        creaseWeightSlider.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            creaseWeightValue.textContent = value.toFixed(1);
            this.physicsSimulator.creaseWeight = value;
            this.updateFolding(parseInt(document.getElementById('foldSlider').value));
        });
        
        // Export button handler
        const exportBtn = document.getElementById('exportBtn');
        exportBtn.addEventListener('click', () => this.exportSTL());
    }

    /**
     * Handle FOLD file upload
     * @param {Event} event - File input event
     */
    handleFileUpload(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        this.showStatus('fileStatus', 'Loading file...', 'info');
        
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const content = e.target.result;
                this.currentFoldData = this.foldParser.parse(content);
                this.currentVertices = [...this.currentFoldData.vertices];
                
                // Initialize physics simulator
                this.physicsSimulator.initialize(this.currentFoldData);
                
                const vertexCount = this.currentFoldData.vertices.length;
                const faceCount = this.currentFoldData.faces.length;
                const edgeCount = this.currentFoldData.edges.length;
                this.showStatus('fileStatus', `File loaded successfully! Found ${vertexCount} vertices, ${edgeCount} edges, and ${faceCount} faces.`, 'success');
                document.getElementById('exportBtn').disabled = false;
                
                // Reset slider to 0%
                document.getElementById('foldSlider').value = 0;
                document.getElementById('foldValue').textContent = '0%';
                
            } catch (error) {
                this.showStatus('fileStatus', `Error: ${error.message}`, 'error');
                document.getElementById('exportBtn').disabled = true;
            }
        };
        
        reader.onerror = () => {
            this.showStatus('fileStatus', 'Error reading file', 'error');
        };
        
        reader.readAsText(file);
    }

    /**
     * Update folding based on slider value
     * @param {number} foldPercent - Fold percentage (0-100)
     */
    updateFolding(foldPercent) {
        if (!this.currentFoldData) return;
        
        // Use physics simulation for more realistic folding
        this.currentVertices = this.physicsSimulator.simulate(foldPercent);
        
        // Update preview information
        this.updatePreview(foldPercent);
    }

    /**
     * Update preview information
     * @param {number} foldPercent - Fold percentage (0-100)
     */
    updatePreview(foldPercent) {
        if (!this.currentVertices) return;
        
        // Calculate some basic statistics
        let minZ = Infinity, maxZ = -Infinity;
        let avgZ = 0;
        
        for (const vertex of this.currentVertices) {
            minZ = Math.min(minZ, vertex[2]);
            maxZ = Math.max(maxZ, vertex[2]);
            avgZ += vertex[2];
        }
        avgZ /= this.currentVertices.length;
        
        const zRange = maxZ - minZ;
        const previewText = `Z range: ${zRange.toFixed(3)}, Avg Z: ${avgZ.toFixed(3)}`;
        
        document.getElementById('previewText').textContent = previewText;
        document.getElementById('previewInfo').style.display = 'block';
    }

    /**
     * Export current state as STL file
     */
    exportSTL() {
        if (!this.currentFoldData || !this.currentVertices) {
            this.showStatus('exportStatus', 'No data to export', 'error');
            return;
        }
        
        // Validate mesh data
        const validation = this.stlExporter.validateMesh(this.currentVertices, this.currentFoldData.faces);
        if (!validation.isValid) {
            this.showStatus('exportStatus', `Validation failed: ${validation.errors.join(', ')}`, 'error');
            return;
        }
        
        try {
            // Generate filename with fold percentage
            const foldPercent = document.getElementById('foldSlider').value;
            const filename = `origami_${foldPercent}percent.stl`;
            
            // Debug information
            const debugMode = document.getElementById('debugMode').checked;
            if (debugMode) {
                console.log('Exporting STL with:');
                console.log('- Vertices:', this.currentVertices.length);
                console.log('- Faces:', this.currentFoldData.faces.length);
                console.log('- Fold percentage:', foldPercent);
                console.log('- Sample vertices:', this.currentVertices.slice(0, 3));
                console.log('- Sample faces:', this.currentFoldData.faces.slice(0, 3));
            }
            
            // Export STL
            this.stlExporter.export(this.currentVertices, this.currentFoldData.faces, filename);
            
            this.showStatus('exportStatus', `STL file exported successfully as ${filename}`, 'success');
            
        } catch (error) {
            console.error('STL export error:', error);
            this.showStatus('exportStatus', `Export failed: ${error.message}`, 'error');
        }
    }

    /**
     * Show status message
     * @param {string} elementId - Status element ID
     * @param {string} message - Status message
     * @param {string} type - Status type (success, error, info)
     */
    showStatus(elementId, message, type) {
        const statusElement = document.getElementById(elementId);
        statusElement.textContent = message;
        statusElement.className = `status ${type}`;
        statusElement.style.display = 'block';
        
        // Auto-hide success messages after 5 seconds
        if (type === 'success') {
            setTimeout(() => {
                statusElement.style.display = 'none';
            }, 5000);
        }
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new OrigamiApp();
});
