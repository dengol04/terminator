import * as d3 from "d3";
import * as Geo from "../geo.json";
import { useRef, useEffect, useState, useCallback } from "react";
import { getSubsolarPoint, getTerminatorLat } from "../utils/sun";
import { reverseGeocode } from "../api/geocode";

const WIDTH = 1000;
const HEIGHT = 600;
const MARGIN = { top: 20, right: 20, bottom: 20, left: 20 };

const clamp = (lat, max = 88) => Math.max(-max, Math.min(max, lat));

function Map() {
    const containerRef = useRef(null);
    const drawRef = useRef(null);
    const [time, setTime] = useState(() => new Date());
    const [cityInfo, setCityInfo] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const id = setInterval(() => setTime(new Date()), 60_000);
        return () => clearInterval(id);
    }, []);

    const handleClick = useCallback(async (lon, lat) => {
        if (lat < -85 || lat > 85) return;
        setLoading(true);
        const info = await reverseGeocode(lat, lon);
        setCityInfo(info);
        setLoading(false);
    }, []);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const svg = d3
            .select(container)
            .append("svg")
            .attr("width", WIDTH + MARGIN.left + MARGIN.right)
            .attr("height", HEIGHT + MARGIN.top + MARGIN.bottom)
            .attr("viewBox", `0 0 ${WIDTH + MARGIN.left + MARGIN.right} ${HEIGHT + MARGIN.top + MARGIN.bottom}`);

        const defs = svg.append("defs");
        const glow = defs.append("filter").attr("id", "glow");
        glow.append("feGaussianBlur").attr("stdDeviation", "4").attr("result", "blur");
        const merge = glow.append("feMerge");
        merge.append("feMergeNode").attr("in", "blur");
        merge.append("feMergeNode").attr("in", "SourceGraphic");

        const g = svg
            .append("g")
            .attr("transform", `translate(${MARGIN.left},${MARGIN.top})`);

        const projection = d3
            .geoMercator()
            .scale(70)
            .center([0, 20])
            .translate([WIDTH / 2, HEIGHT / 2]);

        const path = d3.geoPath().projection(projection);

        g.selectAll("path.country")
            .data(Geo.features)
            .enter()
            .append("path")
            .attr("class", "country")
            .attr("d", path);

        const nightLayer = g.append("path").attr("class", "night");
        const terminator = g.append("path").attr("class", "terminator");
        const sun = g.append("circle").attr("class", "sun-marker");
        const pin = g.append("circle").attr("class", "pin").attr("r", 5).style("display", "none");

        const lineGen = d3
            .line()
            .x((d) => projection([d.lon, clamp(d.lat)])[0])
            .y((d) => projection([d.lon, clamp(d.lat)])[1])
            .curve(d3.curveLinear);

        const draw = (date) => {
            const { lat: sLat, lon: sLon } = getSubsolarPoint(date);

            const termPts = [];
            for (let lon = -180; lon <= 180; lon += 2) {
                termPts.push({ lon, lat: getTerminatorLat(lon, sLat, sLon) });
            }

            terminator.datum(termPts).attr("d", lineGen);

            const nightPts = termPts.map((p) => ({ lon: p.lon, lat: clamp(p.lat, 85) }));
            if (sLat >= 0) {
                nightPts.push({ lon: 180, lat: -85 });
                nightPts.push({ lon: -180, lat: -85 });
            } else {
                nightPts.push({ lon: 180, lat: 85 });
                nightPts.push({ lon: -180, lat: 85 });
            }
            nightLayer.attr("d", lineGen(nightPts) + "Z");

            const [sx, sy] = projection([sLon, clamp(sLat)]);
            sun.attr("cx", sx).attr("cy", sy).attr("r", 9);
        };

        drawRef.current = draw;
        draw(time);

        svg.on("click", (event) => {
            const [x, y] = d3.pointer(event);
            const px = x - MARGIN.left;
            const py = y - MARGIN.top;
            const inverted = projection.invert([px, py]);
            if (!inverted) return;
            const [lon, lat] = inverted;
            if (lat < -85 || lat > 85) return;
            pin.attr("cx", px).attr("cy", py).style("display", "block");
            handleClick(lon, lat);
        });

        return () => {
            svg.remove();
            drawRef.current = null;
        };
    }, []);

    useEffect(() => {
        if (drawRef.current) drawRef.current(time);
    }, [time]);

    return (
        <div className="mapContainer">
            <div className="map" ref={containerRef} />
            <div className="info-panel">
                <div className="time">
                    UTC: {time.toISOString().replace("T", " ").slice(0, 19)}
                </div>
                <div className="city">
                    {loading
                        ? "Searching…"
                        : cityInfo
                        ? `${cityInfo.city || "—"}, ${cityInfo.country || ""}`
                        : "Click anywhere on the map"}
                </div>
            </div>
        </div>
    );
}

export { Map };