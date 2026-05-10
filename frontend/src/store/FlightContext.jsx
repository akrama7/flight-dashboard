import { createContext, useContext, useState, useEffect } from "react";
import { useFlightWebSocket } from "../hooks/useFlightWebSocket";

/**
 * FlightContext — Global State Management (Context API)
 *
 * Wraps the app and provides:
 *   - Live flight data (from WebSocket)
 *   - Aggregate stats
 *   - Historical data (from REST API)
 *   - Selected flight state
 *   - Filter controls
 */

const FlightContext = createContext(null);
const API_BASE = "http://localhost:8000";

export function FlightProvider({ children }) {
  // Live data from WebSocket
  const { flights, stats, isConnected, lastUpdated } = useFlightWebSocket();

  // Additional state
  const [historical, setHistorical] = useState([]);
  const [airports, setAirports] = useState([]);
  const [selectedFlight, setSelectedFlight] = useState(null);
  const [filterAirline, setFilterAirline] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");

  // Fetch historical data and airports once on mount
  useEffect(() => {
    fetch(`${API_BASE}/api/historical`)
      .then((r) => r.json())
      .then(setHistorical)
      .catch(console.error);

    fetch(`${API_BASE}/api/airports`)
      .then((r) => r.json())
      .then(setAirports)
      .catch(console.error);
  }, []);

  // Derive filtered flights based on active filters
  const filteredFlights = flights.filter((f) => {
    const airlineOk = filterAirline === "All" || f.airline === filterAirline;
    const statusOk = filterStatus === "All" || f.status === filterStatus;
    return airlineOk && statusOk;
  });

  // Get unique airlines from live data for the filter dropdown
  const airlines = ["All", ...new Set(flights.map((f) => f.airline))].sort();

  const value = {
    flights: filteredFlights,
    allFlights: flights,
    stats,
    historical,
    airports,
    isConnected,
    lastUpdated,
    selectedFlight,
    setSelectedFlight,
    filterAirline,
    setFilterAirline,
    filterStatus,
    setFilterStatus,
    airlines,
  };

  return (
    <FlightContext.Provider value={value}>{children}</FlightContext.Provider>
  );
}

// Custom hook for consuming the context
export function useFlights() {
  const ctx = useContext(FlightContext);
  if (!ctx) throw new Error("useFlights must be used inside <FlightProvider>");
  return ctx;
}
