import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise'; // Import the 2D noise function

function smoothAverage(current, measurement, smoothing = 0.9) {
    return measurement * smoothing + current * (1.0 - smoothing);
}

const easeCircleOut = (x) => Math.sqrt(1 - Math.pow(x - 1, 2));

export class TrailTexture {
    constructor({
        size = 64,
        maxAge = 750,
        radius = 0.2,
        intensity = 0.2,
        interpolate = 0,
        smoothing = 0,
        minForce = 0.3,
        blend = 'screen',
        ease = easeCircleOut,
    } = {}) {
        this.size = size;
        this.maxAge = maxAge;
        this.radius = radius;
        this.intensity = intensity;
        this.ease = ease;
        this.interpolate = interpolate;
        this.smoothing = smoothing;
        this.minForce = minForce;
        this.blend = blend;

        this.trail = [];
        this.force = 0;

        // Initialize Simplex Noise generator
        this.noise2D = createNoise2D(); // Initialize the 2D noise function

        this.initTexture();
    }

    initTexture() {
        this.canvas = document.createElement('canvas');
        this.canvas.width = this.canvas.height = this.size;
        this.ctx = this.canvas.getContext('2d');
        this.ctx.fillStyle = 'black';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.texture = new THREE.Texture(this.canvas);

        this.canvas.id = 'touchTexture';
        this.canvas.style.width = this.canvas.style.height = `${this.canvas.width}px`;
    }

    update(delta) {
        this.clear();

        this.trail.forEach((point, i) => {
            point.age += delta * 1000;
            if (point.age > this.maxAge) {
                this.trail.splice(i, 1);
            }
        });

        if (!this.trail.length) this.force = 0;

        this.trail.forEach((point) => {
            this.drawTouch(point);
        });

        if (this.texture) {
            this.texture.needsUpdate = true;
        }
    }

    clear() {
        if (this.ctx) {
            this.ctx.globalCompositeOperation = 'source-over';
            this.ctx.fillStyle = 'black';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }

    addTouch(point) {
        const last = this.trail[this.trail.length - 1];

        if (last) {
            const dx = last.x - point.x;
            const dy = last.y - point.y;
            const dd = dx * dx + dy * dy;

            const force = Math.max(this.minForce, Math.min(dd * 10000, 1));

            this.force = smoothAverage(force, this.force, this.smoothing);

            if (this.interpolate) {
                const lines = Math.ceil(dd / Math.pow((this.radius * 0.5) / this.interpolate, 2));

                if (lines > 1) {
                    for (let i = 1; i < lines; i++) {
                        this.trail.push({
                            x: last.x - (dx / lines) * i,
                            y: last.y - (dy / lines) * i,
                            age: 0,
                            force,
                        });
                    }
                }
            }
        }

        this.trail.push({ x: point.x, y: point.y, age: 0, force: this.force });
    }

    drawTouch(point) {
        const pos = {
            x: point.x * this.size,
            y: (1 - point.y) * this.size,
        };

        let intensity = 1;
        if (point.age < this.maxAge * 0.3) {
            intensity = this.ease(point.age / (this.maxAge * 0.3));
        } else {
            intensity = this.ease(1 - (point.age - this.maxAge * 0.3) / (this.maxAge * 0.7));
        }

        intensity *= point.force;

        if (this.ctx) {
            this.ctx.globalCompositeOperation = this.blend;

            const radius = this.size * this.radius * intensity;

            // Apply Perlin noise for more natural randomness
            const noiseX = this.noise2D(pos.x * 0.01, pos.y * 0.01 + Math.random() * 1000) * 5; // Randomize offset for each point
            const noiseY = this.noise2D(pos.x * 0.01 + Math.random() * 1000, pos.y * 0.01) * 5; // Add more randomness to both axes

            // Apply noise to position
            const noisyPos = {
                x: pos.x + noiseX,
                y: pos.y + noiseY,
            };

            const grd = this.ctx.createRadialGradient(noisyPos.x, noisyPos.y, Math.max(0, radius * 0.25), noisyPos.x, noisyPos.y, Math.max(0, radius));
            grd.addColorStop(0, `rgba(255, 255, 255, ${this.intensity})`);
            grd.addColorStop(1, `rgba(0, 0, 0, 0.0)`);

            this.ctx.beginPath();
            this.ctx.fillStyle = grd;
            this.ctx.arc(noisyPos.x, noisyPos.y, Math.max(0, radius), 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
}
