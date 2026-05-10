import { useFlights } from "../store/FlightContext";
import "./StatsBar.css";

const statConfigs = [
  { key: "total_flights", label: "Live Flights", icon: "✈", color: "blue" },
  { key: "on_time", label: "On Time", icon: "✓", color: "green" },
  { key: "delayed", label: "Delayed", icon: "⏱", color: "amber" },
  { key: "avg_altitude", label: "Avg Altitude (ft)", icon: "↑", color: "purple", format: (v) => v?.toLocaleString() },
  { key: "avg_speed", label: "Avg Speed (kts)", icon: "⚡", color: "teal", format: (v) => v?.toLocaleString() },
];

export default function StatsBar() {
  const { stats, isConnected, lastUpdated } = useFlights();

  return (
    <div className="stats-bar">
      <div className="stats-connection">
        <span className={`conn-dot ${isConnected ? "live" : "offline"}`} />
        <span className="conn-label">
          {isConnected ? "LIVE" : "RECONNECTING..."}
        </span>
        {lastUpdated && (
          <span className="conn-time">
            Updated {lastUpdated.toLocaleTimeString()}
          </span>
        )}
      </div>

      <div className="stats-grid">
        {statConfigs.map(({ key, label, icon, color, format }) => (
          <div key={key} className={`stat-card stat-${color}`}>
            <div className="stat-icon">{icon}</div>
            <div className="stat-body">
              <div className="stat-value">
                {stats ? (format ? format(stats[key]) : stats[key]) : "—"}
              </div>
              <div className="stat-label">{label}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
