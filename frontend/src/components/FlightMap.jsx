import { useFlights } from "../store/FlightContext";
import "./FlightMap.css";

// Simple US bounding box projection
const MAP_BOUNDS = {
  minLat: 24, maxLat: 50,
  minLon: -125, maxLon: -65,
};
const W = 700, H = 380;

function project(lat, lon) {
  const x = ((lon - MAP_BOUNDS.minLon) / (MAP_BOUNDS.maxLon - MAP_BOUNDS.minLon)) * W;
  const y = ((MAP_BOUNDS.maxLat - lat) / (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat)) * H;
  return { x, y };
}

// Airport markers
const AIRPORTS = {
  JFK: [40.6413, -73.7781], LAX: [33.9425, -118.4081],
  ORD: [41.9742, -87.9073], ATL: [33.6407, -84.4277],
  DFW: [32.8998, -97.0403], DEN: [39.8561, -104.6737],
  SFO: [37.6213, -122.379], SEA: [47.4502, -122.3088],
  MIA: [25.7959, -80.287],  BOS: [42.3656, -71.0096],
};

const STATUS_COLORS = {
  on_time: "#10b981",
  delayed:  "#f59e0b",
  landed:   "#6b7280",
  boarding: "#3b82f6",
};

// Rotate an SVG plane icon based on heading
function PlaneIcon({ x, y, heading, color, size = 14 }) {
  return (
    <g transform={`translate(${x},${y}) rotate(${heading})`}>
      <polygon
        points={`0,${-size / 2} ${size / 3},${size / 2} 0,${size / 3} ${-size / 3},${size / 2}`}
        fill={color}
        opacity={0.9}
      />
    </g>
  );
}

export default function FlightMap() {
  const { flights, selectedFlight, setSelectedFlight } = useFlights();

  // Only show flights within US bounds
  const visibleFlights = flights.filter(
    (f) =>
      f.latitude >= MAP_BOUNDS.minLat &&
      f.latitude <= MAP_BOUNDS.maxLat &&
      f.longitude >= MAP_BOUNDS.minLon &&
      f.longitude <= MAP_BOUNDS.maxLon
  );

  return (
    <div className="map-container">
      <div className="map-header">
        <h2 className="map-title">Live Flight Map — Continental US</h2>
        <span className="map-count">{visibleFlights.length} flights visible</span>
      </div>

      <div className="map-svg-wrapper">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="map-svg"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Background grid */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width={W} height={H} fill="#0f172a" rx="8" />
          <rect width={W} height={H} fill="url(#grid)" rx="8" />

          {/* Route lines for selected flight */}
          {selectedFlight && (() => {
            const origin = AIRPORTS[selectedFlight.origin];
            const dest   = AIRPORTS[selectedFlight.destination];
            if (!origin || !dest) return null;
            const o = project(origin[0], origin[1]);
            const d = project(dest[0], dest[1]);
            return (
              <line
                x1={o.x} y1={o.y}
                x2={d.x} y2={d.y}
                stroke="#3b82f6"
                strokeWidth={1.5}
                strokeDasharray="6 3"
                opacity={0.6}
              />
            );
          })()}

          {/* Airport markers */}
          {Object.entries(AIRPORTS).map(([code, [lat, lon]]) => {
            const { x, y } = project(lat, lon);
            return (
              <g key={code}>
                <circle cx={x} cy={y} r={5} fill="#1e3a5f" stroke="#3b82f6" strokeWidth={1.5} />
                <circle cx={x} cy={y} r={2} fill="#3b82f6" />
                <text
                  x={x}
                  y={y - 9}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize={9}
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  {code}
                </text>
              </g>
            );
          })}

          {/* Flight markers */}
          {visibleFlights.map((f) => {
            const { x, y } = project(f.latitude, f.longitude);
            const color = STATUS_COLORS[f.status] || "#94a3b8";
            const isSelected = selectedFlight?.flight_id === f.flight_id;

            return (
              <g
                key={f.flight_id}
                onClick={() => setSelectedFlight(isSelected ? null : f)}
                className="flight-marker"
              >
                {isSelected && (
                  <circle cx={x} cy={y} r={18} fill={color} opacity={0.15} />
                )}
                <PlaneIcon x={x} y={y} heading={f.heading} color={color} size={isSelected ? 18 : 14} />
                {isSelected && (
                  <text
                    x={x}
                    y={y + 22}
                    textAnchor="middle"
                    fill={color}
                    fontSize={10}
                    fontFamily="monospace"
                    fontWeight="bold"
                  >
                    {f.flight_id}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div className="map-legend">
        {Object.entries(STATUS_COLORS).map(([status, color]) => (
          <span key={status} className="legend-item">
            <span className="legend-dot" style={{ background: color }} />
            {status.replace("_", " ")}
          </span>
        ))}
      </div>

      {/* Selected flight detail panel */}
      {selectedFlight && (
        <div className="flight-detail-panel">
          <div className="detail-header">
            <span className="detail-id">{selectedFlight.flight_id}</span>
            <button onClick={() => setSelectedFlight(null)} className="detail-close">✕</button>
          </div>
          <div className="detail-grid">
            <div><label>Airline</label><span>{selectedFlight.airline}</span></div>
            <div><label>Route</label><span>{selectedFlight.origin} → {selectedFlight.destination}</span></div>
            <div><label>Altitude</label><span>{selectedFlight.altitude.toLocaleString()} ft</span></div>
            <div><label>Speed</label><span>{selectedFlight.speed} kts</span></div>
            <div><label>Heading</label><span>{selectedFlight.heading}°</span></div>
            <div><label>Status</label>
              <span style={{ color: STATUS_COLORS[selectedFlight.status] }}>
                {selectedFlight.status.replace("_", " ")}
                {selectedFlight.delay_minutes > 0 && ` (+${selectedFlight.delay_minutes}m)`}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
