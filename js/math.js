/**
 * Real-Time Satellite Visibility - Vector Math & Geometry Engine
 */

export class Vector3 {
    constructor(x = 0, y = 0, z = 0) {
        this.x = Number(x) || 0;
        this.y = Number(y) || 0;
        this.z = Number(z) || 0;
    }

    norm() {
        return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
    }

    normalized() {
        const n = this.norm();
        if (n === 0) return new Vector3(0, 0, 0);
        return new Vector3(this.x / n, this.y / n, this.z / n);
    }

    sub(v) {
        return new Vector3(this.x - v.x, this.y - v.y, this.z - v.z);
    }

    add(v) {
        return new Vector3(this.x + v.x, this.y + v.y, this.z + v.z);
    }

    scale(s) {
        return new Vector3(this.x * s, this.y * s, this.z * s);
    }

    dot(v) {
        return this.x * v.x + this.y * v.y + this.z * v.z;
    }

    cross(v) {
        return new Vector3(
            this.y * v.z - this.z * v.y,
            this.z * v.x - this.x * v.z,
            this.x * v.y - this.y * v.x
        );
    }
}

export function angleBetween(a, b) {
    const denom = a.norm() * b.norm();
    if (denom === 0) return 0;
    let c = a.dot(b) / denom;
    c = Math.max(-1.0, Math.min(1.0, c));
    return (Math.acos(c) * 180.0) / Math.PI;
}

/**
 * Solar Cone Test (Sun Glare Exclusion)
 * Returns safe=true if measured angle > coneLimit (Sun is outside glare zone)
 */
export function solarConeTest(boresight, satelliteToSun, coneLimit) {
    const measuredAngle = angleBetween(boresight, satelliteToSun);
    const sunSafe = measuredAngle > coneLimit;
    return {
        sunSafe,
        measuredAngle
    };
}

/**
 * Earth Shadow Test (Cylindrical Umbra Model)
 * Returns inShadow=true if satellite is on night side and inside Earth shadow cylinder
 */
export function earthShadowTest(satellite, sunUnit, earthRadius = 6378.137) {
    const shadowAngle = angleBetween(satellite, sunUnit);
    const proj = satellite.dot(sunUnit);
    const nightSide = proj < 0; // Behind Earth relative to Sun

    const satDist = satellite.norm();
    const perpendicularDistance = Math.sqrt(Math.max(0, satDist * satDist - proj * proj));

    const inShadow = nightSide && perpendicularDistance < earthRadius;

    return {
        inShadow,
        shadowAngle,
        perpendicularDistance,
        nightSide
    };
}

/**
 * Full Combined Visibility Calculation
 */
export function calculateVisibility(params) {
    const {
        satX, satY, satZ,
        sunX, sunY, sunzX, // sun position
        boreX, boreY, boreZ,
        coneLimit,
        earthRadius = 6378.137
    } = params;

    const satellite = new Vector3(satX, satY, satZ);
    const sun = new Vector3(sunX, sunY, params.sunZ);
    const boresight = new Vector3(boreX, boreY, boreZ);

    const satelliteToSun = sun.sub(satellite);
    const sunUnit = sun.normalized();

    const coneRes = solarConeTest(boresight, satelliteToSun, coneLimit);
    const shadowRes = earthShadowTest(satellite, sunUnit, earthRadius);

    const visible = coneRes.sunSafe && !shadowRes.inShadow;

    return {
        satellite,
        sun,
        boresight,
        satelliteToSun,
        sunUnit,
        cone: coneRes,
        shadow: shadowRes,
        visible,
        satDistance: satellite.norm(),
        sunDistance: sun.norm()
    };
}
