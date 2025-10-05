/**
 * FOLD File Parser
 * Handles parsing and basic validation of FOLD format files
 */

class FoldParser {
    constructor() {
        this.vertices = [];
        this.edges = [];
        this.faces = [];
        this.faceVertices = [];
        this.faceEdges = [];
    }

    /**
     * Parse a FOLD file from JSON content
     * @param {string} jsonContent - The JSON content of the FOLD file
     * @returns {Object} Parsed origami data
     */
    parse(jsonContent) {
        try {
            const foldData = JSON.parse(jsonContent);
            
            // Extract basic structure
            this.vertices = foldData.vertices_coords || [];
            this.edges = foldData.edges_vertices || [];
            this.faces = foldData.faces_vertices || [];
            this.faceVertices = foldData.faces_vertices || [];
            this.faceEdges = foldData.faces_edges || [];
            
            // Validate basic structure
            if (this.vertices.length === 0) {
                throw new Error('No vertices found in FOLD file');
            }
            
            if (this.edges.length === 0) {
                throw new Error('No edges found in FOLD file');
            }
            
            // Convert 2D vertices to 3D (add z=0 for flat state)
            this.vertices3D = this.vertices.map(vertex => [
                vertex[0] || 0,
                vertex[1] || 0,
                0 // Start flat
            ]);
            
            return {
                vertices: this.vertices3D,
                edges: this.edges,
                faces: this.faces,
                faceVertices: this.faceVertices,
                faceEdges: this.faceEdges,
                originalVertices: this.vertices
            };
            
        } catch (error) {
            throw new Error(`Failed to parse FOLD file: ${error.message}`);
        }
    }

    /**
     * Apply folding transformation to vertices
     * This is a simplified folding algorithm that creates basic 3D structure
     * @param {Array} vertices - 3D vertices array
     * @param {number} foldPercent - Fold percentage (0-100)
     * @returns {Array} Transformed vertices
     */
    applyFolding(vertices, foldPercent) {
        const foldFactor = foldPercent / 100;
        const transformedVertices = vertices.map(vertex => {
            const [x, y, z] = vertex;
            
            // More sophisticated folding algorithm
            // Create multiple folding patterns based on position
            let newZ = z;
            
            // Center-based folding (creates a bowl-like shape)
            const centerX = 0.5;
            const centerY = 0.5;
            const distFromCenter = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
            const maxDist = Math.sqrt(0.5); // Maximum distance from center
            
            // Apply center folding
            newZ += (1 - distFromCenter / maxDist) * foldFactor * 0.3;
            
            // Add some wave patterns for more interesting geometry
            newZ += Math.sin(x * Math.PI * 2) * Math.cos(y * Math.PI * 2) * foldFactor * 0.1;
            
            // Add corner lifting effect
            const cornerDist = Math.min(x, 1-x, y, 1-y);
            newZ += cornerDist * foldFactor * 0.2;
            
            return [x, y, newZ];
        });
        
        return transformedVertices;
    }

    /**
     * Generate triangular faces for STL export
     * @param {Array} vertices - 3D vertices
     * @param {Array} faces - Face definitions
     * @returns {Array} Array of triangular faces
     */
    generateTriangularFaces(vertices, faces) {
        const triangularFaces = [];
        
        for (const face of faces) {
            if (face.length < 3) continue;
            
            // Triangulate polygon faces
            for (let i = 1; i < face.length - 1; i++) {
                const v1 = face[0];
                const v2 = face[i];
                const v3 = face[i + 1];
                
                triangularFaces.push([v1, v2, v3]);
            }
        }
        
        return triangularFaces;
    }

    /**
     * Calculate face normal for a triangular face
     * @param {Array} vertices - 3D vertices array
     * @param {Array} face - Triangular face indices
     * @returns {Array} Normal vector
     */
    calculateFaceNormal(vertices, face) {
        const [i1, i2, i3] = face;
        const v1 = vertices[i1];
        const v2 = vertices[i2];
        const v3 = vertices[i3];
        
        // Calculate two edge vectors
        const edge1 = [v2[0] - v1[0], v2[1] - v1[1], v2[2] - v1[2]];
        const edge2 = [v3[0] - v1[0], v3[1] - v1[1], v3[2] - v1[2]];
        
        // Cross product to get normal
        const normal = [
            edge1[1] * edge2[2] - edge1[2] * edge2[1],
            edge1[2] * edge2[0] - edge1[0] * edge2[2],
            edge1[0] * edge2[1] - edge1[1] * edge2[0]
        ];
        
        // Normalize
        const length = Math.sqrt(normal[0] * normal[0] + normal[1] * normal[1] + normal[2] * normal[2]);
        if (length > 0) {
            return [normal[0] / length, normal[1] / length, normal[2] / length];
        }
        
        return [0, 0, 1]; // Default normal
    }
}
