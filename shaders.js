export const vertexShader = `
    varying vec2 vUv;
    void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

export const fragmentShader = `
    uniform float uProgress;
    uniform vec2 uResolution;
    uniform vec3 uColor;
    uniform float uSpread;
    varying vec2 vUv;

    const float TAU = 6.28318530718;
    const float CELL_STRETCH = 0.85;
    const float MINKOWSKI_P = 1.6;
    const float STAR_DEPTH = 0.25;
    const float SMOOTH_K = 0.1;
    const float CELL_RADIUS = 2.5;
    const float RING_COUNT = 16.0;

    float smoothMin(float a, float b, float k) {
        float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
        return mix(a, b, h) - k * h * (1.0 - h);
    }

    float cellDistance(vec2 d) {
        d = vec2(-d.y, d.x) * vec2(CELL_STRETCH, 1.0 / CELL_STRETCH);
        float p = pow(
            pow(abs(d.x), MINKOWSKI_P) + pow(abs(d.y), MINKOWSKI_P),
            1.0 / MINKOWSKI_P
        );
        return p * (1.0 + STAR_DEPTH * cos(5.0 * atan(d.y, d.x)));
    }

    float cellularPattern(vec2 p) {
        vec2 cell = floor(p);
        vec2 local = fract(p);
        float distanceToCell = 8.0;

        for (int y = -2; y <= 2; y++) {
            for (int x = -2; x <= 2; x++) {
                vec2 offset = vec2(float(x), float(y));
                vec2 neighbor = cell + offset;
                float rowParity = mod(neighbor.y, 2.0);
                vec2 center = offset + vec2(0.5 + 0.5 * rowParity, 0.5);
                float d = cellDistance(center - local);
                distanceToCell = smoothMin(distanceToCell, d, SMOOTH_K);
            }
        }

        float radiusScaled = distanceToCell / CELL_RADIUS;
        float value = sqrt(max(1.0 - radiusScaled * radiusScaled, 0.0));
        return clamp(0.5 - 0.5 * cos(value * RING_COUNT * TAU), 0.0, 1.0);
    }

    void main() {
        vec2 uv = vUv;
        vec2 patternPosition = vec2(uv.x, 1.0 - uv.y) * 16.0;
        patternPosition.y *= 1.1547;
        float patternValue = cellularPattern(patternPosition);
        float dissolveEdge = uv.y - uProgress * 1.2;
        float d = dissolveEdge + patternValue * uSpread;

        float pixelSize = 1.0 / uResolution.y;
        float transitionFeather = max(uSpread * 0.05, pixelSize);
        float alpha = 1.0 - smoothstep(-transitionFeather, transitionFeather, d);

        gl_FragColor = vec4(uColor, alpha);
    }
`;