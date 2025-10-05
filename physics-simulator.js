/**
 * Energy-Based Origami Simulation
 * Implements folding simulation based on OrigamiSimulator's approach
 * Uses energy minimization with spring-mass system
 */

class PhysicsSimulator {
    constructor() {
        this.vertices = [];
        this.edges = [];
        this.faces = [];
        this.edgesAssignment = [];
        this.iterations = 50; // Number of simulation iterations
        this.damping = 0.95; // Damping factor
        this.stepSize = 0.1; // Step size for energy minimization
        
        // Energy weights
        this.edgeWeight = 1.0; // Edge length preservation
        this.faceWeight = 0.5; // Face planarity
        this.creaseWeight = 2.0; // Crease folding
        this.bendWeight = 0.3; // Bending resistance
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
        
        // Calculate original edge lengths
        this.originalEdgeLengths = [];
        for (const edge of this.edges) {
            if (edge.length === 2) {
                const v1 = this.vertices[edge[0]];
                const v2 = this.vertices[edge[1]];
                const length = Math.sqrt(
                    Math.pow(v2[0] - v1[0], 2) + 
                    Math.pow(v2[1] - v1[1], 2)
                );
                this.originalEdgeLengths.push(length);
            } else {
                this.originalEdgeLengths.push(0);
            }
        }
    }

    /**
     * Run energy-based simulation to find folded state
     * @param {number} foldPercent - Fold percentage (0-100)
     * @returns {Array} Simulated vertices
     */
    simulate(foldPercent) {
        const foldFactor = foldPercent / 100;
        const simulatedVertices = this.vertices.map(v => [...v]); // Deep copy
        
        // Run energy minimization iterations
        for (let iter = 0; iter < this.iterations; iter++) {
            this.minimizeEnergy(simulatedVertices, foldFactor, iter);
        }
        
        return simulatedVertices;
    }

    /**
     * Minimize energy for one iteration
     * @param {Array} vertices - Current vertex positions
     * @param {number} foldFactor - Fold factor (0-1)
     * @param {number} iteration - Current iteration number
     */
    minimizeEnergy(vertices, foldFactor, iteration) {
        const forces = this.calculateForces(vertices, foldFactor);
        
        // Apply forces to vertices
        for (let i = 0; i < vertices.length; i++) {
            const force = forces[i];
            if (force) {
                vertices[i][0] += force[0] * this.stepSize;
                vertices[i][1] += force[1] * this.stepSize;
                vertices[i][2] += force[2] * this.stepSize;
            }
        }
        
        // Apply damping
        for (let i = 0; i < vertices.length; i++) {
            vertices[i][0] *= this.damping;
            vertices[i][1] *= this.damping;
            vertices[i][2] *= this.damping;
        }
    }

    /**
     * Calculate forces on all vertices
     * @param {Array} vertices - Current vertex positions
     * @param {number} foldFactor - Fold factor (0-1)
     * @returns {Array} Forces on each vertex
     */
    calculateForces(vertices, foldFactor) {
        const forces = vertices.map(() => [0, 0, 0]);
        
        // 1. Edge length forces (spring forces)
        this.addEdgeForces(vertices, forces);
        
        // 2. Face planarity forces
        this.addFaceForces(vertices, forces);
        
        // 3. Crease folding forces
        this.addCreaseForces(vertices, forces, foldFactor);
        
        // 4. Bending resistance forces
        this.addBendingForces(vertices, forces);
        
        return forces;
    }

    /**
     * Add edge length preservation forces (spring forces)
     * @param {Array} vertices - Current vertex positions
     * @param {Array} forces - Forces array to modify
     */
    addEdgeForces(vertices, forces) {
        for (let i = 0; i < this.edges.length; i++) {
            const edge = this.edges[i];
            if (edge.length !== 2) continue;
            
            const [v1Index, v2Index] = edge;
            const v1 = vertices[v1Index];
            const v2 = vertices[v2Index];
            const originalLength = this.originalEdgeLengths[i];
            
            if (!v1 || !v2 || originalLength === 0) continue;
            
            // Calculate current distance
            const dx = v2[0] - v1[0];
            const dy = v2[1] - v1[1];
            const dz = v2[2] - v1[2];
            const currentLength = Math.sqrt(dx * dx + dy * dy + dz * dz);
            
            if (currentLength === 0) continue;
            
            // Calculate spring force
            const forceMagnitude = (currentLength - originalLength) * this.edgeWeight;
            const forceX = (dx / currentLength) * forceMagnitude;
            const forceY = (dy / currentLength) * forceMagnitude;
            const forceZ = (dz / currentLength) * forceMagnitude;
            
            // Apply forces
            forces[v1Index][0] += forceX;
            forces[v1Index][1] += forceY;
            forces[v1Index][2] += forceZ;
            
            forces[v2Index][0] -= forceX;
            forces[v2Index][1] -= forceY;
            forces[v2Index][2] -= forceZ;
        }
    }

    /**
     * Add face planarity forces
     * @param {Array} vertices - Current vertex positions
     * @param {Array} forces - Forces array to modify
     */
    addFaceForces(vertices, forces) {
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
            
            // Calculate normal
            const normal = [
                edge1[1] * edge2[2] - edge1[2] * edge2[1],
                edge1[2] * edge2[0] - edge1[0] * edge2[2],
                edge1[0] * edge2[1] - edge1[1] * edge2[0]
            ];
            
            const normalLength = Math.sqrt(normal[0] * normal[0] + normal[1] * normal[1] + normal[2] * normal[2]);
            if (normalLength === 0) continue;
            
            // Normalize normal
            normal[0] /= normalLength;
            normal[1] /= normalLength;
            normal[2] /= normalLength;
            
            // Apply planarity forces to all vertices in face
            for (const vertexIndex of face) {
                const vertex = vertices[vertexIndex];
                if (!vertex) continue;
                
                // Calculate distance from face plane
                const dist = (vertex[0] - v1[0]) * normal[0] + 
                           (vertex[1] - v1[1]) * normal[1] + 
                           (vertex[2] - v1[2]) * normal[2];
                
                // Apply force to keep vertex on plane
                const forceMagnitude = -dist * this.faceWeight;
                forces[vertexIndex][0] += normal[0] * forceMagnitude;
                forces[vertexIndex][1] += normal[1] * forceMagnitude;
                forces[vertexIndex][2] += normal[2] * forceMagnitude;
            }
        }
    }

    /**
     * Add crease folding forces
     * @param {Array} vertices - Current vertex positions
     * @param {Array} forces - Forces array to modify
     * @param {number} foldFactor - Fold factor (0-1)
     */
    addCreaseForces(vertices, forces, foldFactor) {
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
            
            // Calculate target fold angle
            let targetAngle = 0;
            if (assignment === 'M') { // Mountain fold
                targetAngle = Math.PI * foldFactor;
            } else if (assignment === 'V') { // Valley fold
                targetAngle = -Math.PI * foldFactor;
            }
            
            // Apply folding forces to vertices near this edge
            for (let j = 0; j < vertices.length; j++) {
                const vertex = vertices[j];
                const distToEdge = this.distanceToLine(
                    vertex[0], vertex[1],
                    v1[0], v1[1], v2[0], v2[1]
                );
                
                // Calculate influence based on distance
                const influence = Math.exp(-distToEdge * 2) * this.creaseWeight;
                
                // Apply folding force
                const foldForce = Math.sin(targetAngle) * influence;
                forces[j][2] += foldForce;
            }
        }
    }

    /**
     * Add bending resistance forces
     * @param {Array} vertices - Current vertex positions
     * @param {Array} forces - Forces array to modify
     */
    addBendingForces(vertices, forces) {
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
        
        // Apply bending resistance (keeps paper relatively flat)
        for (let i = 0; i < vertices.length; i++) {
            const vertex = vertices[i];
            const [x, y, z] = vertex;
            
            // Calculate distance from center
            const distFromCenter = Math.sqrt(
                Math.pow(x - centerX, 2) + 
                Math.pow(y - centerY, 2)
            );
            
            // Apply bending resistance force
            const bendForce = -z * this.bendWeight * (1 - distFromCenter / 5);
            forces[i][2] += bendForce;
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
