import {
  AreaChart, Area,
  BarChart, Bar,
  LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { useFlights } from "../store/FlightContext";
import "./Charts.css";

// Custom tooltip for consistent styling
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="tooltip-label">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: <strong>{p.value?.toLocaleString()}</strong>
        </p>
      ))}
    </div>
  );
};

// ── Historical Flights per Hour ────────────────────────────────
function HistoricalChart({ data }) {
  return (
    <div className="chart-card">
      <h3 className="chart-title">Flights per Hour (Last 12h)</h3>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="flightGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
          <XAxis dataKey="hour" tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="flights"
            name="Flights"
            stroke="#3b82f6"
            fill="url(#flightGrad)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Average Delay per Hour ─────────────────────────────────────
function DelayChart({ data }) {
  return (
    <div className="chart-card">
      <h3 className="chart-title">Avg Delay by Hour (min)</h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
          <XAxis dataKey="hour" tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <Tooltip content={<CustomTooltip />} />
          <Bar
            dataKey="avg_delay"
            name="Avg Delay"
            fill="#f59e0b"
            radius={[3, 3, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Live Altitude Distribution ─────────────────────────────────
function AltitudeChart({ flights }) {
  // Bucket flights into altitude ranges
  const buckets = {
    "25-28k": 0, "28-31k": 0, "31-34k": 0, "34-37k": 0, "37-40k+": 0,
  };
  flights.forEach(({ altitude }) => {
    if (altitude < 28000) buckets["25-28k"]++;
    else if (altitude < 31000) buckets["28-31k"]++;
    else if (altitude < 34000) buckets["31-34k"]++;
    else if (altitude < 37000) buckets["34-37k"]++;
    else buckets["37-40k+"]++;
  });
  const data = Object.entries(buckets).map(([range, count]) => ({ range, count }));

  return (
    <div className="chart-card">
      <h3 className="chart-title">Altitude Distribution (Live)</h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
          <XAxis dataKey="range" tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="count" name="Flights" fill="#8b5cf6" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Airline Status Breakdown ───────────────────────────────────
function AirlineChart({ flights }) {
  const airlineMap = {};
  flights.forEach(({ airline, status }) => {
    if (!airlineMap[airline]) airlineMap[airline] = { airline, on_time: 0, delayed: 0 };
    if (status === "on_time") airlineMap[airline].on_time++;
    if (status === "delayed") airlineMap[airline].delayed++;
  });
  const data = Object.values(airlineMap).sort((a, b) =>
    b.on_time + b.delayed - (a.on_time + a.delayed)
  );

  return (
    <div className="chart-card">
      <h3 className="chart-title">On-Time vs Delayed by Airline</h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
          <XAxis dataKey="airline" tick={{ fill: "#94a3b8", fontSize: 10 }} />
          <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ color: "#94a3b8", fontSize: 12 }} />
          <Bar dataKey="on_time" name="On Time" fill="#10b981" radius={[3, 3, 0, 0]} />
          <Bar dataKey="delayed" name="Delayed" fill="#f59e0b" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Main Charts Export ─────────────────────────────────────────
export default function Charts() {
  const { allFlights, historical } = useFlights();

  return (
    <div className="charts-grid">
      <HistoricalChart data={historical} />
      <DelayChart data={historical} />
      <AltitudeChart flights={allFlights} />
      <AirlineChart flights={allFlights} />
    </div>
  );
}
