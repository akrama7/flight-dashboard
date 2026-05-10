import { FlightProvider } from "./store/FlightContext";
import StatsBar from "./components/StatsBar";
import FlightMap from "./components/FlightMap";
import FlightTable from "./components/FlightTable";
import Charts from "./components/Charts";
import "./App.css";

export default function App() {
  return (
    <FlightProvider>
      <div className="app">
        {/* Header */}
        <header className="app-header">
          <div className="header-left">
            <span className="header-logo">✈</span>
            <div>
              <h1 className="header-title">FlightDeck</h1>
              <p className="header-sub">Real-Time Flight Data Dashboard</p>
            </div>
          </div>
          <div className="header-right">
            <span className="header-tech">React · FastAPI · WebSockets · PostgreSQL</span>
          </div>
        </header>

        <main className="app-main">
          {/* Top: Key Stats */}
          <StatsBar />

          {/* Middle: Map + Table side by side */}
          <div className="map-table-row">
            <FlightMap />
            <FlightTable />
          </div>

          {/* Bottom: Charts */}
          <Charts />
        </main>

        <footer className="app-footer">
          Built with React + FastAPI + WebSockets — Live simulated data updates every 2s
        </footer>
      </div>
    </FlightProvider>
  );
}
