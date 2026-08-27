/**
 * 3D Satellite & Solar Visibility Renderer using Three.js
 */

export class SatelliteVisualizer3D {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.scaleFactor = 1 / 1000; // 1 unit = 1000 km
        this.earthRadius = 6378.137 * this.scaleFactor; // ~6.378 units

        this.initScene();
        this.createEarth();
        this.createSunLight();
        this.createSatellite();
        this.createBoresightCone();
        this.createShadowCylinder();
        this.createOrbitPath();

        this.animate();
        this.onWindowResize();
        window.addEventListener('resize', () => this.onWindowResize());
    }

    initScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x070a12);

        this.camera = new THREE.PerspectiveCamera(
            45,
            this.container.clientWidth / this.container.clientHeight,
            0.1,
            1000
        );
        this.camera.position.set(20, 15, 25);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.container.appendChild(this.renderer.domElement);

        // OrbitControls
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.maxDistance = 200;
        this.controls.minDistance = 8;

        // Ambient Light
        const ambientLight = new THREE.AmbientLight(0x334155, 0.8);
        this.scene.add(ambientLight);

        // Stars Background
        const starsGeo = new THREE.BufferGeometry();
        const starsCount = 2000;
        const starPos = new Float32Array(starsCount * 3);
        for (let i = 0; i < starsCount * 3; i++) {
            starPos[i] = (Math.random() - 0.5) * 500;
        }
        starsGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
        const starsMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.8, transparent: true, opacity: 0.8 });
        const starField = new THREE.Points(starsGeo, starsMat);
        this.scene.add(starField);
    }

    createEarth() {
        // Earth Sphere
        const geo = new THREE.SphereGeometry(this.earthRadius, 64, 64);
        
        // Procedural Earth Shader or Stylized Material
        const mat = new THREE.MeshStandardMaterial({
            color: 0x1e3a8a,
            roughness: 0.6,
            metalness: 0.1,
            wireframe: false
        });
        
        this.earth = new THREE.Mesh(geo, mat);
        this.scene.add(this.earth);

        // Earth Wireframe Grid
        const gridGeo = new THREE.SphereGeometry(this.earthRadius * 1.002, 32, 16);
        const gridMat = new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            wireframe: true,
            transparent: true,
            opacity: 0.15
        });
        this.earthGrid = new THREE.Mesh(gridGeo, gridMat);
        this.scene.add(this.earthGrid);

        // Atmosphere Glow
        const atmosGeo = new THREE.SphereGeometry(this.earthRadius * 1.05, 32, 32);
        const atmosMat = new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            side: THREE.BackSide,
            transparent: true,
            opacity: 0.1
        });
        this.scene.add(new THREE.Mesh(atmosGeo, atmosMat));
    }

    createSunLight() {
        this.sunLight = new THREE.DirectionalLight(0xfffbeb, 2.5);
        this.scene.add(this.sunLight);

        // Sun Direction Indicator Arrow
        this.sunRay = new THREE.ArrowHelper(
            new THREE.Vector3(1, 0, 0),
            new THREE.Vector3(0, 0, 0),
            15,
            0xfacc15,
            2,
            1
        );
        this.scene.add(this.sunRay);
    }

    createSatellite() {
        const satGeo = new THREE.SphereGeometry(0.4, 16, 16);
        const satMat = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            emissiveIntensity: 0.8
        });
        this.satelliteMesh = new THREE.Mesh(satGeo, satMat);
        this.scene.add(this.satelliteMesh);

        // Boresight Ray
        this.boresightRay = new THREE.ArrowHelper(
            new THREE.Vector3(0, 0, 1),
            new THREE.Vector3(0, 0, 0),
            5,
            0xec4899,
            1,
            0.5
        );
        this.scene.add(this.boresightRay);
    }

    createBoresightCone() {
        // Translucent exclusion cone originating from satellite
        const coneRadius = 5 * Math.tan((30 * Math.PI) / 180);
        const coneGeo = new THREE.ConeGeometry(coneRadius, 5, 32, 1, true);
        coneGeo.translate(0, -2.5, 0); // Move pivot to tip
        coneGeo.rotateX(-Math.PI / 2);

        const coneMat = new THREE.MeshBasicMaterial({
            color: 0xf43f5e,
            transparent: true,
            opacity: 0.25,
            side: THREE.DoubleSide
        });
        this.exclusionCone = new THREE.Mesh(coneGeo, coneMat);
        this.scene.add(this.exclusionCone);
    }

    createShadowCylinder() {
        // Earth shadow cylinder extending away from Sun
        const cylinderGeo = new THREE.CylinderGeometry(this.earthRadius, this.earthRadius, 60, 32, 1, true);
        cylinderGeo.translate(0, -30, 0); // Pivot at Earth origin
        cylinderGeo.rotateX(-Math.PI / 2);

        const cylinderMat = new THREE.MeshBasicMaterial({
            color: 0x1e1b4b,
            transparent: true,
            opacity: 0.35,
            side: THREE.DoubleSide
        });
        this.shadowCylinder = new THREE.Mesh(cylinderGeo, cylinderMat);
        this.scene.add(this.shadowCylinder);
    }

    createOrbitPath() {
        const points = [];
        for (let i = 0; i <= 128; i++) {
            const theta = (i / 128) * Math.PI * 2;
            points.push(new THREE.Vector3(Math.cos(theta) * 10, 0, Math.sin(theta) * 10));
        }
        const orbitGeo = new THREE.BufferGeometry().setFromPoints(points);
        const orbitMat = new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.5 });
        this.orbitLine = new THREE.Line(orbitGeo, orbitMat);
        this.scene.add(this.orbitLine);
    }

    updateScene(data) {
        const { satellite, sun, boresight, cone, shadow, visible } = data;

        // 1. Position Satellite
        const satPos = new THREE.Vector3(
            satellite.x * this.scaleFactor,
            satellite.y * this.scaleFactor,
            satellite.z * this.scaleFactor
        );
        this.satelliteMesh.position.copy(satPos);

        // Satellite color change based on overall status
        this.satelliteMesh.material.color.setHex(visible ? 0x22c55e : 0xef4444);
        this.satelliteMesh.material.emissive.setHex(visible ? 0x15803d : 0xb91c1c);

        // 2. Orbit Path Line scale
        const rSat = satPos.length();
        this.orbitLine.scale.set(rSat / 10, rSat / 10, rSat / 10);
        // Align orbit path normal to satellite position vector plane
        this.orbitLine.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), satPos.clone().normalize());

        // 3. Position Sun Light & Shadow Cylinder
        const sunDir = new THREE.Vector3(sun.x, sun.y, sun.z).normalize();
        this.sunLight.position.copy(sunDir.clone().multiplyScalar(50));

        // Anti-sun direction for Earth Shadow Cylinder
        const antiSunDir = sunDir.clone().negate();
        this.shadowCylinder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), antiSunDir);
        this.shadowCylinder.material.color.setHex(shadow.inShadow ? 0x6366f1 : 0x1e1b4b);

        // Update Sun Ray Arrow
        this.sunRay.position.copy(satPos);
        const satToSunDir = new THREE.Vector3(sun.x - satellite.x, sun.y - satellite.y, sun.z - satellite.z).normalize();
        this.sunRay.setDirection(satToSunDir);

        // 4. Update Boresight Ray & Exclusion Cone
        const boreDir = new THREE.Vector3(boresight.x, boresight.y, boresight.z).normalize();
        this.boresightRay.position.copy(satPos);
        this.boresightRay.setDirection(boreDir);

        this.exclusionCone.position.copy(satPos);
        this.exclusionCone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), boreDir);

        // Scale cone size based on coneLimit
        const limitRad = (data.cone.measuredAngle * Math.PI) / 180;
        const tanAngle = Math.tan((data.coneLimit * Math.PI) / 180);
        this.exclusionCone.scale.set(tanAngle, tanAngle, 1);
        this.exclusionCone.material.color.setHex(cone.sunSafe ? 0x22c55e : 0xef4444);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        // Slow rotation of Earth
        if (this.earth) this.earth.rotation.y += 0.001;
        if (this.earthGrid) this.earthGrid.rotation.y += 0.001;

        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
        if (!this.container) return;
        this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    }
}
