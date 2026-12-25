async function getTimezone(lat, lon) {
    const params = new URLSearchParams({
        latitude: lat.toFixed(4),
        longitude: lon.toFixed(4),
        timezone: "auto",
        current: "temperature_2m",
        forecast_days: 1,
    });

    try {
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
        if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
        const data = await res.json();
        return {
            timezone: data.timezone,
            utcOffsetSeconds: data.utc_offset_seconds,
            abbreviation: data.timezone_abbreviation,
        };
    } catch (e) {
        console.error("Timezone error:", e);
        return null;
    }
}

export { getTimezone }