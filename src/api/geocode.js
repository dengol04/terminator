const URL = "https://nominatim.openstreetmap.org/reverse";

export async function reverseGeocode(lat, lon) {
    const params = new URLSearchParams({
        format: "json",
        lat: lat.toFixed(4),
        lon: lon.toFixed(4),
        zoom: 10,
        addressdetails: 1,
    });

    try {
        const res = await fetch(`${URL}?${params}`, {
            headers: { "Accept-Language": "en" },
        });
        if (!res.ok) throw new Error(`Nominatim ${res.status}`);
        const data = await res.json();
        const a = data.address || {};
        return {
            city: a.city || a.town || a.village || a.municipality || a.county,
            country: a.country,
            displayName: data.display_name,
        };
    } catch (e) {
        console.error("Geocode error:", e);
        return null;
    }
}