/**
 * Main Application Logic
 * Handles UI interactions and coordinates between parser and exporter
 */

class OrigamiApp {
    constructor() {
        this.foldParser = new FoldParser();
        this.stlExporter = new STLExporter();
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
                
                this.showStatus('fileStatus', `File loaded successfully! Found ${this.currentFoldData.vertices.length} vertices and ${this.currentFoldData.faces.length} faces.`, 'success');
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
        
        // Apply folding transformation
        this.currentVertices = this.foldParser.applyFolding(
            this.currentFoldData.vertices, 
            foldPercent
        );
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
            
            // Export STL
            this.stlExporter.export(this.currentVertices, this.currentFoldData.faces, filename);
            
            this.showStatus('exportStatus', `STL file exported successfully as ${filename}`, 'success');
            
        } catch (error) {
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
