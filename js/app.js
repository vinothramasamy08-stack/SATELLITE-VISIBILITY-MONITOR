/**
 * Application Controller - Links Inputs, Math Engine, and 3D Visualizer
 */

import { calculateVisibility } from './math.js';
import { SatelliteVisualizer3D } from './visualizer3d.js';

class App {
    constructor() {
        this.visualizer = new SatelliteVisualizer3D('canvas3dContainer');
        this.isAnimating = false;
        this.animAngle = 0;
        this.earthRadius = 6378.137;

        this.initInputs();
        this.initPresets();
        this.initAnimation();
        this.update();
    }

    initInputs() {
        this.inputs = {
            satX: document.getElementById('satX'),
            satY: document.getElementById('satY'),
            satZ: document.getElementById('satZ'),
            sunX: document.getElementById('sunX'),
            sunY: document.getElementById('sunY'),
            sunZ: document.getElementById('sunZ'),
            boreX: document.getElementById('boreX'),
            boreY: document.getElementById('boreY'),
            boreZ: document.getElementById('boreZ'),
            coneLimit: document.getElementById('coneLimit'),
            coneLimitVal: document.getElementById('coneLimitVal')
        };

        // Attach recalculation handlers
        Object.values(this.inputs).forEach(input => {
            if (input) {
                input.addEventListener('input', () => {
                    if (input.id === 'coneLimit') {
                        this.inputs.coneLimitVal.textContent = `${parseFloat(input.value).toFixed(1)}°`;
                    }
                    this.update();
                });
            }
        });
    }

    getParams() {
        return {
            satX: parseFloat(this.inputs.satX.value) || 0,
            satY: parseFloat(this.inputs.satY.value) || 0,
            satZ: parseFloat(this.inputs.satZ.value) || 0,
            sunX: parseFloat(this.inputs.sunX.value) || 0,
            sunY: parseFloat(this.inputs.sunY.value) || 0,
            sunZ: parseFloat(this.inputs.sunZ.value) || 0,
            boreX: parseFloat(this.inputs.boreX.value) || 0,
            boreY: parseFloat(this.inputs.boreY.value) || 0,
            boreZ: parseFloat(this.inputs.boreZ.value) || 0,
            coneLimit: parseFloat(this.inputs.coneLimit.value) || 30.0,
            earthRadius: this.earthRadius
        };
    }

    update() {
        const params = this.getParams();
        const res = calculateVisibility(params);

        // Update 3D Scene
        this.visualizer.updateScene({ ...res, coneLimit: params.coneLimit });

        // Update HUD Diagnostics & Telemetry
        this.updateHUD(res, params.coneLimit);
    }

    updateHUD(res, coneLimit) {
        const { visible, cone, shadow, satDistance } = res;
        const altitude = satDistance - this.earthRadius;

        // Altitude & Key Stats
        document.getElementById('statAlt').textContent = `${altitude.toFixed(0)} km`;
        document.getElementById('statSunBore').textContent = `${cone.measuredAngle.toFixed(1)}°`;

        // Status Banner Styling
        const banner = document.getElementById('statusBanner');
        const iconBg = document.getElementById('statusIconBg');
        const icon = document.getElementById('statusIcon');
        const title = document.getElementById('statusTitle');
        const desc = document.getElementById('statusDesc');

        if (visible) {
            banner.className = 'glass-panel rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 transition-all glow-box-green';
            iconBg.className = 'p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400';
            icon.setAttribute('data-lucide', 'eye');
            title.textContent = 'VISIBLE (v_i = 1)';
            title.className = 'text-2xl font-black tracking-wide text-emerald-400 font-mono';
            desc.textContent = 'Payload clear of solar glare and outside Earth shadow.';
        } else {
            banner.className = 'glass-panel rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 transition-all glow-box-red';
            iconBg.className = 'p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400';
            icon.setAttribute('data-lucide', 'eye-off');
            title.textContent = 'NOT VISIBLE (v_i = 0)';
            title.className = 'text-2xl font-black tracking-wide text-rose-400 font-mono';

            if (!cone.sunSafe && shadow.inShadow) {
                desc.textContent = 'Payload blinded by solar glare AND satellite in Earth shadow.';
            } else if (!cone.sunSafe) {
                desc.textContent = 'Payload blinded by direct solar glare (inside exclusion cone).';
            } else {
                desc.textContent = 'Satellite is in Earth shadow (Eclipse phase).';
            }
        }

        // Solar Cone Card
        const badgeCone = document.getElementById('badgeCone');
        document.getElementById('valConeAngle').textContent = `${cone.measuredAngle.toFixed(2)}°`;
        document.getElementById('valConeLimit').textContent = `${coneLimit.toFixed(2)}°`;
        
        if (cone.sunSafe) {
            badgeCone.className = 'text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
            badgeCone.textContent = 'SAFE';
            document.getElementById('valGlareStatus').textContent = 'CLEAR (Outside Glare Cone)';
            document.getElementById('valGlareStatus').className = 'text-emerald-400 font-bold';
        } else {
            badgeCone.className = 'text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30';
            badgeCone.textContent = 'BLINDED';
            document.getElementById('valGlareStatus').textContent = 'EXCLUSION VIOLATED (Solar Glare)';
            document.getElementById('valGlareStatus').className = 'text-rose-400 font-bold';
        }

        // Shadow Card
        const badgeShadow = document.getElementById('badgeShadow');
        document.getElementById('valShadowAngle').textContent = `${shadow.shadowAngle.toFixed(2)}°`;
        document.getElementById('valShadowDist').textContent = `${shadow.perpendicularDistance.toFixed(1)} km`;

        if (shadow.inShadow) {
            badgeShadow.className = 'text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30';
            badgeShadow.textContent = 'ECLIPSE';
        } else {
            badgeShadow.className = 'text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30';
            badgeShadow.textContent = 'SUNLIGHT';
        }

        if (window.lucide) window.lucide.createIcons();
    }

    initPresets() {
        const presets = {
            iss: { sat: [6800, 0, 2000], sun: [149600000, 0, 0], bore: [0, 0, 1], cone: 30 },
            geo: { sat: [42164, 0, 0], sun: [149600000, 0, 0], bore: [0, 1, 0], cone: 30 },
            eclipse: { sat: [-6800, 500, 200], sun: [149600000, 0, 0], bore: [0, 0, 1], cone: 30 },
            glare: { sat: [6800, 0, 0], sun: [149600000, 0, 0], bore: [1, 0, 0], cone: 30 }
        };

        const loadPreset = (p) => {
            this.inputs.satX.value = p.sat[0];
            this.inputs.satY.value = p.sat[1];
            this.inputs.satZ.value = p.sat[2];
            this.inputs.sunX.value = p.sun[0];
            this.inputs.sunY.value = p.sun[1];
            this.inputs.sunZ.value = p.sun[2];
            this.inputs.boreX.value = p.bore[0];
            this.inputs.boreY.value = p.bore[1];
            this.inputs.boreZ.value = p.bore[2];
            this.inputs.coneLimit.value = p.cone;
            this.inputs.coneLimitVal.textContent = `${p.cone.toFixed(1)}°`;
            this.update();
        };

        document.getElementById('preset-iss')?.addEventListener('click', () => loadPreset(presets.iss));
        document.getElementById('preset-geo')?.addEventListener('click', () => loadPreset(presets.geo));
        document.getElementById('preset-eclipse')?.addEventListener('click', () => loadPreset(presets.eclipse));
        document.getElementById('preset-glare')?.addEventListener('click', () => loadPreset(presets.glare));
    }

    initAnimation() {
        const btn = document.getElementById('animToggle');
        btn?.addEventListener('click', () => {
            this.isAnimating = !this.isAnimating;
            btn.textContent = this.isAnimating ? 'STOP ANIMATION' : 'START ANIMATION';
            btn.className = this.isAnimating
                ? 'px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/40 rounded-md text-xs font-mono font-medium transition'
                : 'px-3 py-1.5 bg-sky-500/20 hover:bg-sky-500/30 text-sky-400 border border-sky-500/40 rounded-md text-xs font-mono font-medium transition';

            if (this.isAnimating) this.animateOrbit();
        });
    }

    animateOrbit() {
        if (!this.isAnimating) return;

        this.animAngle += 0.015;
        const currentSatX = parseFloat(this.inputs.satX.value);
        const currentSatZ = parseFloat(this.inputs.satZ.value);
        const radius = Math.sqrt(currentSatX * currentSatX + currentSatZ * currentSatZ) || 6800;

        const newX = radius * Math.cos(this.animAngle);
        const newY = radius * Math.sin(this.animAngle);

        this.inputs.satX.value = newX.toFixed(1);
        this.inputs.satY.value = newY.toFixed(1);

        this.update();
        requestAnimationFrame(() => this.animateOrbit());
    }
}

// Initialize Application on DOM Load
window.addEventListener('DOMContentLoaded', () => {
    new App();
});
