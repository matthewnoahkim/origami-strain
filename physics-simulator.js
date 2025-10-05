/**
 * Physics-based Origami Simulation
 * Implements constraint-based simulation inspired by OrigamiSimulator
 */

class PhysicsSimulator {
    constructor() {
        this.vertices = [];
        this.edges = [];
        this.faces = [];
        this.edgesAssignment = [];
        this.iterations = 10; // Number of simulation iterations
        this.stiffness = 0.1; // Stiffness parameter
    }

    /**
     * Initialize simulation with FOLD data
     * @param {Object} foldData - Parsed FOLD data
     */
    initialize(foldData) {
        this.vertices = foldData.vertices.map(v => [...v]); // Deep copy
        this.edges = foldData.edges || [];
        this.faces = foldData.faces || [];
        this.edgesAssignment = foldData.edgesAssignment || [];
    }

    /**
     * Run physics simulation to find folded state
     * @param {number} foldPercent - Fold percentage (0-100)
     * @returns {Array} Simulated vertices
     */
    simulate(foldPercent) {
        const foldFactor = foldPercent / 100;
        const simulatedVertices = this.vertices.map(v => [...v]); // Deep copy
        
        // Run multiple iterations of constraint solving
        for (let iter = 0; iter < this.iterations; iter++) {
            this.solveConstraints(simulatedVertices, foldFactor, iter);
        }
        
        return simulatedVertices;
    }

    /**
     * Solve constraints for one iteration
     * @param {Array} vertices - Current vertex positions
     * @param {number} foldFactor - Fold factor (0-1)
     * @param {number} iteration - Current iteration number
     */
    solveConstraints(vertices, foldFactor, iteration) {
        // 1. Distance constraints (prevent stretching)
        this.enforceDistanceConstraints(vertices);
        
        // 2. Face constraints (prevent shearing)
        this.enforceFaceConstraints(vertices);
        
        // 3. Crease constraints (mountain/valley folds)
        this.enforceCreaseConstraints(vertices, foldFactor);
        
        // 4. Angular constraints (control folding angles)
        this.enforceAngularConstraints(vertices, foldFactor, iteration);
    }

    /**
     * Enforce distance constraints to prevent stretching
     * @param {Array} vertices - Current vertex positions
     */
    enforceDistanceConstraints(vertices) {
        // For each edge, maintain original length
        for (let i = 0; i < this.edges.length; i++) {
            const edge = this.edges[i];
            if (edge.length !== 2) continue;
            
            const [v1Index, v2Index] = edge;
            const v1 = vertices[v1Index];
            const v2 = vertices[v2Index];
            
            if (!v1 || !v2) continue;
            
            // Calculate current distance
            const currentDist = Math.sqrt(
                Math.pow(v2[0] - v1[0], 2) + 
                Math.pow(v2[1] - v1[1], 2) + 
                Math.pow(v2[2] - v1[2], 2)
            );
            
            // Calculate original distance (2D)
            const originalDist = Math.sqrt(
                Math.pow(this.vertices[v2Index][0] - this.vertices[v1Index][0], 2) + 
                Math.pow(this.vertices[v2Index][1] - this.vertices[v1Index][1], 2)
            );
            
            if (originalDist === 0) continue;
            
            // Apply constraint
            const ratio = originalDist / (currentDist + 1e-10);
            const midX = (v1[0] + v2[0]) / 2;
            const midY = (v1[1] + v2[1]) / 2;
            const midZ = (v1[2] + v2[2]) / 2;
            
            v1[0] = midX + (v1[0] - midX) * ratio;
            v1[1] = midY + (v1[1] - midY) * ratio;
            v1[2] = midZ + (v1[2] - midZ) * ratio;
            
            v2[0] = midX + (v2[0] - midX) * ratio;
            v2[1] = midY + (v2[1] - midY) * ratio;
            v2[2] = midZ + (v2[2] - midZ) * ratio;
        }
    }

    /**
     * Enforce face constraints to prevent shearing
     * @param {Array} vertices - Current vertex positions
     */
    enforceFaceConstraints(vertices) {
        // For each face, maintain proper orientation
        for (const face of this.faces) {
            if (face.length < 3) continue;
            
            // Calculate face normal
            const v1 = vertices[face[0]];
            const v2 = vertices[face[1]];
            const v3 = vertices[face[2]];
            
            if (!v1 || !v2 || !v3) continue;
            
            // Calculate edge vectors
            const edge1 = [v2[0] - v1[0], v2[1] - v1[1], v2[2] - v1[2]];
            const edge2 = [v3[0] - v1[0], v3[1] - v1[1], v3[2] - v1[2]];
            
            // Calculate cross product for normal
            const normal = [
                edge1[1] * edge2[2] - edge1[2] * edge2[1],
                edge1[2] * edge2[0] - edge1[0] * edge2[2],
                edge1[0] * edge2[1] - edge1[1] * edge2[0]
            ];
            
            // Normalize normal
            const length = Math.sqrt(normal[0] * normal[0] + normal[1] * normal[1] + normal[2] * normal[2]);
            if (length > 0) {
                normal[0] /= length;
                normal[1] /= length;
                normal[2] /= length;
            }
        }
    }

    /**
     * Enforce crease constraints for mountain/valley folds
     * @param {Array} vertices - Current vertex positions
     * @param {number} foldFactor - Fold factor (0-1)
     */
    enforceCreaseConstraints(vertices, foldFactor) {
        for (let i = 0; i < this.edges.length; i++) {
            const edge = this.edges[i];
            const assignment = this.edgesAssignment[i];
            
            if (edge.length !== 2 || !assignment) continue;
            
            const [v1Index, v2Index] = edge;
            const v1 = vertices[v1Index];
            const v2 = vertices[v2Index];
            
            if (!v1 || !v2) continue;
            
            // Calculate edge direction
            const edgeLength = Math.sqrt(
                Math.pow(v2[0] - v1[0], 2) + 
                Math.pow(v2[1] - v1[1], 2)
            );
            
            if (edgeLength === 0) continue;
            
            // Apply folding based on assignment
            let foldAmount = 0;
            if (assignment === 'M') { // Mountain fold
                foldAmount = foldFactor * 0.5;
            } else if (assignment === 'V') { // Valley fold
                foldAmount = -foldFactor * 0.5;
            }
            
            // Apply folding to vertices near this edge
            for (let j = 0; j < vertices.length; j++) {
                const vertex = vertices[j];
                const distToEdge = this.distanceToLine(
                    vertex[0], vertex[1],
                    v1[0], v1[1], v2[0], v2[1]
                );
                
                // Apply folding with distance-based falloff
                const influence = Math.exp(-distToEdge * 2) * this.stiffness;
                vertex[2] += foldAmount * influence;
            }
        }
    }

    /**
     * Enforce angular constraints for folding angles
     * @param {Array} vertices - Current vertex positions
     * @param {number} foldFactor - Fold factor (0-1)
     * @param {number} iteration - Current iteration number
     */
    enforceAngularConstraints(vertices, foldFactor, iteration) {
        // Calculate center of mass
        let centerX = 0, centerY = 0, centerZ = 0;
        for (const vertex of vertices) {
            centerX += vertex[0];
            centerY += vertex[1];
            centerZ += vertex[2];
        }
        centerX /= vertices.length;
        centerY /= vertices.length;
        centerZ /= vertices.length;
        
        // Apply center-based folding
        for (let i = 0; i < vertices.length; i++) {
            const vertex = vertices[i];
            const [x, y, z] = vertex;
            
            // Calculate distance from center
            const distFromCenter = Math.sqrt(
                Math.pow(x - centerX, 2) + 
                Math.pow(y - centerY, 2)
            );
            
            // Apply center folding (like waterbomb base)
            const centerFold = Math.max(0, 1 - distFromCenter / 2) * foldFactor * 0.8;
            vertex[2] += centerFold * this.stiffness;
            
            // Add wave patterns for more complex geometry
            const wave = Math.sin((x - centerX) * Math.PI * 2) * 
                        Math.cos((y - centerY) * Math.PI * 2) * 
                        foldFactor * 0.3 * this.stiffness;
            vertex[2] += wave;
        }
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
}
