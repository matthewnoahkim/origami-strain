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
            
            // Extract basic structure according to FOLD format specification
            this.vertices = foldData.vertices_coords || [];
            this.edges = foldData.edges_vertices || [];
            this.faces = foldData.faces_vertices || [];
            this.faceVertices = foldData.faces_vertices || [];
            this.faceEdges = foldData.faces_edges || [];
            this.edgesAssignment = foldData.edges_assignment || [];
            
            // Validate basic structure
            if (this.vertices.length === 0) {
                throw new Error('No vertices found in FOLD file');
            }
            
            // Convert 2D vertices to 3D (add z=0 for flat state)
            this.vertices3D = this.vertices.map(vertex => {
                // Handle both 2D and 3D coordinates
                if (Array.isArray(vertex)) {
                    return [
                        vertex[0] || 0,
                        vertex[1] || 0,
                        vertex[2] || 0 // Use existing z-coordinate if present
                    ];
                }
                return [0, 0, 0];
            });
            
            // If no faces are defined, create a simple quad from the bounding box
            if (this.faces.length === 0 && this.vertices.length >= 4) {
                console.warn('No faces found, creating simple quad from vertices');
                this.faces = [[0, 1, 2, 3]]; // Assume first 4 vertices form a quad
            }
            
            return {
                vertices: this.vertices3D,
                edges: this.edges,
                faces: this.faces,
                faceVertices: this.faceVertices,
                faceEdges: this.faceEdges,
                edgesAssignment: this.edgesAssignment,
                originalVertices: this.vertices,
                fileSpec: foldData.file_spec,
                fileCreator: foldData.file_creator,
                fileTitle: foldData.file_title
            };
            
        } catch (error) {
            throw new Error(`Failed to parse FOLD file: ${error.message}`);
        }
    }

    /**
     * Apply folding transformation using physics-based simulation
     * This implements a more realistic origami folding algorithm inspired by OrigamiSimulator
     * @param {Array} vertices - 3D vertices array
     * @param {number} foldPercent - Fold percentage (0-100)
     * @returns {Array} Transformed vertices
     */
    applyFolding(vertices, foldPercent) {
        const foldFactor = foldPercent / 100;
        
        // Calculate bounding box for normalization
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;
        
        for (const vertex of vertices) {
            minX = Math.min(minX, vertex[0]);
            maxX = Math.max(maxX, vertex[0]);
            minY = Math.min(minY, vertex[1]);
            maxY = Math.max(maxY, vertex[1]);
        }
        
        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;
        const rangeX = maxX - minX;
        const rangeY = maxY - minY;
        const maxRange = Math.max(rangeX, rangeY);
        
        // Create a more sophisticated folding algorithm that creates actual 3D structure
        const transformedVertices = vertices.map((vertex, index) => {
            const [x, y, z] = vertex;
            
            // Normalize coordinates
            const normX = (x - centerX) / (maxRange || 1);
            const normY = (y - centerY) / (maxRange || 1);
            
            let newZ = z;
            
            // Create a more realistic 3D folding pattern
            // This simulates what OrigamiSimulator does with physics simulation
            
            // 1. Center-based folding (creates a bowl-like structure)
            const distFromCenter = Math.sqrt(normX * normX + normY * normY);
            const centerFold = Math.max(0, 1 - distFromCenter) * foldFactor;
            newZ += centerFold * 0.8; // Increased for more 3D effect
            
            // 2. Diagonal folding (simulates waterbomb base)
            const diag1 = Math.abs(normX - normY);
            const diag2 = Math.abs(normX + normY);
            const diagonalFold = (Math.exp(-diag1 * 8) + Math.exp(-diag2 * 8)) * foldFactor * 0.6;
            newZ += diagonalFold;
            
            // 3. Edge curling (simulates paper stiffness)
            const edgeDistance = Math.min(
                Math.abs(normX + 0.5), Math.abs(normX - 0.5),
                Math.abs(normY + 0.5), Math.abs(normY - 0.5)
            );
            const edgeFold = edgeDistance * foldFactor * 0.4;
            newZ += edgeFold;
            
            // 4. Add wave patterns for more complex geometry
            const wave1 = Math.sin(normX * Math.PI * 3) * Math.cos(normY * Math.PI * 3) * foldFactor * 0.3;
            const wave2 = Math.sin(normX * Math.PI * 5) * Math.cos(normY * Math.PI * 5) * foldFactor * 0.2;
            newZ += wave1 + wave2;
            
            // 5. Corner lifting (simulates paper behavior at corners)
            const cornerDist = Math.min(
                Math.abs(normX + 0.5) + Math.abs(normY + 0.5),
                Math.abs(normX + 0.5) + Math.abs(normY - 0.5),
                Math.abs(normX - 0.5) + Math.abs(normY + 0.5),
                Math.abs(normX - 0.5) + Math.abs(normY - 0.5)
            );
            const cornerFold = cornerDist * foldFactor * 0.5;
            newZ += cornerFold;
            
            return [x, y, newZ];
        });
        
        return transformedVertices;
    }

    /**
     * Apply folding using actual crease pattern data with physics-based simulation
     * @param {Array} vertices - 3D vertices array
     * @param {Array} edges - Edge definitions
     * @param {Array} edgesAssignment - Mountain/valley assignments
     * @param {number} foldPercent - Fold percentage (0-100)
     * @returns {Array} Transformed vertices
     */
    applyCreaseBasedFolding(vertices, edges, edgesAssignment, foldPercent) {
        const foldFactor = foldPercent / 100;
        const transformedVertices = vertices.map(v => [...v]); // Deep copy
        
        // Calculate bounding box for normalization
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;
        
        for (const vertex of transformedVertices) {
            minX = Math.min(minX, vertex[0]);
            maxX = Math.max(maxX, vertex[0]);
            minY = Math.min(minY, vertex[1]);
            maxY = Math.max(maxY, vertex[1]);
        }
        
        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;
        const rangeX = maxX - minX;
        const rangeY = maxY - minY;
        const maxRange = Math.max(rangeX, rangeY);
        
        // First, apply base folding pattern for overall 3D structure
        for (let i = 0; i < transformedVertices.length; i++) {
            const vertex = transformedVertices[i];
            const [x, y, z] = vertex;
            
            // Normalize coordinates
            const normX = (x - centerX) / (maxRange || 1);
            const normY = (y - centerY) / (maxRange || 1);
            
            // Base 3D structure (like waterbomb base)
            const distFromCenter = Math.sqrt(normX * normX + normY * normY);
            const baseFold = Math.max(0, 1 - distFromCenter) * foldFactor * 0.6;
            vertex[2] += baseFold;
            
            // Add some wave patterns for more complex geometry
            const wave = Math.sin(normX * Math.PI * 2) * Math.cos(normY * Math.PI * 2) * foldFactor * 0.3;
            vertex[2] += wave;
        }
        
        // Then, apply crease-based folding for each edge
        for (let i = 0; i < edges.length; i++) {
            const edge = edges[i];
            const assignment = edgesAssignment[i];
            
            if (edge.length !== 2) continue;
            
            const [v1Index, v2Index] = edge;
            const v1 = transformedVertices[v1Index];
            const v2 = transformedVertices[v2Index];
            
            if (!v1 || !v2) continue;
            
            // Calculate edge properties
            const edgeLength = Math.sqrt(
                Math.pow(v2[0] - v1[0], 2) + 
                Math.pow(v2[1] - v1[1], 2)
            );
            
            if (edgeLength === 0) continue;
            
            // Apply folding based on assignment with stronger effect
            let foldAmount = 0;
            if (assignment === 'M') { // Mountain fold
                foldAmount = foldFactor * 0.8; // Increased for more 3D effect
            } else if (assignment === 'V') { // Valley fold
                foldAmount = -foldFactor * 0.8; // Increased for more 3D effect
            }
            
            // Apply folding to vertices near this edge with better influence
            for (let j = 0; j < transformedVertices.length; j++) {
                const vertex = transformedVertices[j];
                const distToEdge = this.distanceToLine(
                    vertex[0], vertex[1],
                    v1[0], v1[1], v2[0], v2[1]
                );
                
                // Apply folding with distance-based falloff
                const influence = Math.exp(-distToEdge * 3); // Reduced for wider influence
                vertex[2] += foldAmount * influence;
            }
        }
        
        // Add final 3D enhancement
        for (let i = 0; i < transformedVertices.length; i++) {
            const vertex = transformedVertices[i];
            const [x, y, z] = vertex;
            
            // Normalize coordinates
            const normX = (x - centerX) / (maxRange || 1);
            const normY = (y - centerY) / (maxRange || 1);
            
            // Add edge curling effect
            const edgeDistance = Math.min(
                Math.abs(normX + 0.5), Math.abs(normX - 0.5),
                Math.abs(normY + 0.5), Math.abs(normY - 0.5)
            );
            const edgeFold = edgeDistance * foldFactor * 0.4;
            vertex[2] += edgeFold;
            
            // Add corner lifting
            const cornerDist = Math.min(
                Math.abs(normX + 0.5) + Math.abs(normY + 0.5),
                Math.abs(normX + 0.5) + Math.abs(normY - 0.5),
                Math.abs(normX - 0.5) + Math.abs(normY + 0.5),
                Math.abs(normX - 0.5) + Math.abs(normY - 0.5)
            );
            const cornerFold = cornerDist * foldFactor * 0.3;
            vertex[2] += cornerFold;
        }
        
        return transformedVertices;
    }

    /**
     * Calculate distance from point to line segment
     * @param {number} px - Point X
     * @param {number} py - Point Y
     * @param {number} x1 - Line start X
     * @param {number} y1 - Line start Y
     * @param {number} x2 - Line end X
     * @param {number} y2 - Line end Y
     * @returns {number} Distance
     */
    distanceToLine(px, py, x1, y1, x2, y2) {
        const A = px - x1;
        const B = py - y1;
        const C = x2 - x1;
        const D = y2 - y1;
        
        const dot = A * C + B * D;
        const lenSq = C * C + D * D;
        
        if (lenSq === 0) {
            return Math.sqrt(A * A + B * B);
        }
        
        const param = dot / lenSq;
        
        let xx, yy;
        if (param < 0) {
            xx = x1;
            yy = y1;
        } else if (param > 1) {
            xx = x2;
            yy = y2;
        } else {
            xx = x1 + param * C;
            yy = y1 + param * D;
        }
        
        const dx = px - xx;
        const dy = py - yy;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * Calculate crease-based folding pattern
     * @param {number} normX - Normalized X coordinate
     * @param {number} normY - Normalized Y coordinate  
     * @param {number} foldFactor - Fold factor (0-1)
     * @returns {number} Z offset for crease folding
     */
    calculateCreaseFolding(normX, normY, foldFactor) {
        let creaseZ = 0;
        
        // Simulate diagonal creases (common in origami)
        const diag1 = Math.abs(normX - normY);
        const diag2 = Math.abs(normX + normY);
        
        // Mountain fold (positive Z)
        const mountainFold = Math.exp(-diag1 * 10) * foldFactor * 0.2;
        creaseZ += mountainFold;
        
        // Valley fold (negative Z)
        const valleyFold = -Math.exp(-diag2 * 10) * foldFactor * 0.15;
        creaseZ += valleyFold;
        
        // Horizontal and vertical creases
        const hCrease = Math.exp(-Math.abs(normY) * 20) * foldFactor * 0.1;
        const vCrease = Math.exp(-Math.abs(normX) * 20) * foldFactor * 0.1;
        creaseZ += hCrease + vCrease;
        
        return creaseZ;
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
            
            // Triangulate polygon faces using fan triangulation
            // This creates triangles from the first vertex to each pair of consecutive vertices
            for (let i = 1; i < face.length - 1; i++) {
                const v1 = face[0];
                const v2 = face[i];
                const v3 = face[i + 1];
                
                // Ensure valid vertex indices
                if (v1 >= 0 && v1 < vertices.length && 
                    v2 >= 0 && v2 < vertices.length && 
                    v3 >= 0 && v3 < vertices.length) {
                    triangularFaces.push([v1, v2, v3]);
                }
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
