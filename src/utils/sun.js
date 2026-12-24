function getSubsolarPoint(date) {
    const jd = date.getTime() / 86400000 + 2440587.5;
    const n = jd - 2451545.0;

    const L = (280.460 + 0.9856474 * n) % 360;
    const g = ((357.528 + 0.9856003 * n) % 360) * Math.PI / 180;

    const lambda = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * Math.PI / 180;
    const epsilon = (23.439 - 0.0000004 * n) * Math.PI / 180;

    const delta = Math.asin(Math.sin(epsilon) * Math.sin(lambda));
    const alpha = Math.atan2(Math.cos(epsilon) * Math.sin(lambda), Math.cos(lambda));

    const EoT_deg = (L * Math.PI / 180 - alpha) * 180 / Math.PI;
    const EoT = ((EoT_deg + 180) % 360 + 360) % 360 - 180;

    const utcHours =
        date.getUTCHours() +
        date.getUTCMinutes() / 60 +
        date.getUTCSeconds() / 3600;

    let lon = -15 * (utcHours - 12) - EoT;
    lon = ((lon + 180) % 360 + 360) % 360 - 180;

    return { lat: delta * 180 / Math.PI, lon };
}

export function getTerminatorLat(lonDeg, subsolarLat, subsolarLon) {
    const H = (lonDeg - subsolarLon) * Math.PI / 180;
    const d = subsolarLat * Math.PI / 180;
    const tanD = Math.tan(d);

    if (Math.abs(tanD) < 1e-10) return 0;

    return Math.atan(-Math.cos(H) / tanD) * 180 / Math.PI;
}

export {getSubsolarPoint}