import { useState } from "react";
import { useFlights } from "../store/FlightContext";
import "./FlightTable.css";

const STATUS_BADGE = {
  on_time: { label: "On Time", cls: "badge-green" },
  delayed: { label: "Delayed", cls: "badge-amber" },
  landed: { label: "Landed", cls: "badge-gray" },
  boarding: { label: "Boarding", cls: "badge-blue" },
};

export default function FlightTable() {
  const {
    flights,
    selectedFlight,
    setSelectedFlight,
    filterAirline,
    setFilterAirline,
    filterStatus,
    setFilterStatus,
    airlines,
  } = useFlights();

  const [sortKey, setSortKey] = useState("flight_id");
  const [sortDir, setSortDir] = useState("asc");

  const handleSort = (key) => {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const sorted = [...flights].sort((a, b) => {
    let av = a[sortKey], bv = b[sortKey];
    if (typeof av === "string") av = av.toLowerCase();
    if (typeof bv === "string") bv = bv.toLowerCase();
    if (av < bv) return sortDir === "asc" ? -1 : 1;
    if (av > bv) return sortDir === "asc" ? 1 : -1;
    return 0;
  });

  const SortIcon = ({ k }) =>
    sortKey === k ? (sortDir === "asc" ? " ↑" : " ↓") : " ↕";

  return (
    <div className="flight-table-container">
      <div className="table-header">
        <h2 className="table-title">Live Flight Feed</h2>
        <div className="table-filters">
          <select
            value={filterAirline}
            onChange={(e) => setFilterAirline(e.target.value)}
            className="filter-select"
          >
            {airlines.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="filter-select"
          >
            {["All", "on_time", "delayed", "landed", "boarding"].map((s) => (
              <option key={s} value={s}>
                {s === "All" ? "All Statuses" : STATUS_BADGE[s]?.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="table-scroll">
        <table className="flight-table">
          <thead>
            <tr>
              {[
                ["flight_id", "Flight"],
                ["airline", "Airline"],
                ["origin", "From"],
                ["destination", "To"],
                ["altitude", "Alt (ft)"],
                ["speed", "Speed (kts)"],
                ["delay_minutes", "Delay"],
                ["status", "Status"],
              ].map(([key, label]) => (
                <th key={key} onClick={() => handleSort(key)}>
                  {label}
                  <SortIcon k={key} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((flight) => {
              const badge = STATUS_BADGE[flight.status] || {};
              const isSelected = selectedFlight?.flight_id === flight.flight_id;
              return (
                <tr
                  key={flight.flight_id}
                  className={isSelected ? "selected-row" : ""}
                  onClick={() =>
                    setSelectedFlight(isSelected ? null : flight)
                  }
                >
                  <td className="flight-id">{flight.flight_id}</td>
                  <td>{flight.airline}</td>
                  <td className="airport-code">{flight.origin}</td>
                  <td className="airport-code">{flight.destination}</td>
                  <td>{flight.altitude.toLocaleString()}</td>
                  <td>{flight.speed}</td>
                  <td className={flight.delay_minutes > 0 ? "delay-red" : ""}>
                    {flight.delay_minutes > 0 ? `+${flight.delay_minutes}m` : "—"}
                  </td>
                  <td>
                    <span className={`badge ${badge.cls}`}>{badge.label}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        Showing {sorted.length} flights
      </div>
    </div>
  );
}
