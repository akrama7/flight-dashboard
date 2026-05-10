# ✈ FlightDeck — Real-Time Flight Data Dashboard

A full-stack portfolio project demonstrating React, FastAPI, WebSockets, and PostgreSQL.

<img width="1896" height="882" alt="Screenshot 2026-05-10 193329" src="https://github.com/user-attachments/assets/8371fdb1-fd1d-48a3-9e4c-879ac16e3ffe" />
<img width="1903" height="632" alt="Screenshot 2026-05-10 193339" src="https://github.com/user-attachments/assets/16831979-2872-4e55-a79a-13afa03e3ff2" />

## Contents

```
flight-dashboard/
├── backend/
│   ├── main.py          ← FastAPI app with REST + WebSocket endpoints
│   ├── schema.sql       ← PostgreSQL schema
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── App.jsx                    ← Root layout
    │   ├── store/FlightContext.jsx    ← Global state (Context API)
    │   ├── hooks/useFlightWebSocket.js ← Custom WS hook (auto-reconnect)
    │   └── components/
    │       ├── StatsBar.jsx           ← Live KPI cards
    │       ├── FlightMap.jsx          ← Interactive SVG map
    │       ├── FlightTable.jsx        ← Sortable/filterable data table
    │       └── Charts.jsx             ← 4 Recharts visualizations
    ├── package.json
    └── vite.config.js
```

---

## How to Quick Start

### 1. Start the Backend

```bash
cd backend

# Install Python dependencies
pip install -r requirements.txt

# (Optional) Set up PostgreSQL
# If you skip this, the app runs in demo mode without a database
psql -U postgres -c "CREATE DATABASE flightdb;"
psql -U postgres -d flightdb -f schema.sql

# Start the server
python main.py
# → Runs on http://localhost:8000
# → API docs: http://localhost:8000/docs
```

### 2. Start the Frontend

```bash
cd frontend

# Install Node dependencies
npm install

# Start the dev server
npm run dev
# → Opens on http://localhost:3000
```

---

### WebSockets
The backend runs a background task that calls `asyncio.create_task(broadcast_flight_updates())`.
Every 2 seconds it pushes updated flight positions to **all** connected clients simultaneously.
The React side uses a custom hook `useFlightWebSocket` that auto-reconnects if the server restarts.

### FastAPI + Async Python
FastAPI uses `async def` for all route handlers — these are non-blocking, so one slow request
doesn't block others. `asyncpg` is used for async PostgreSQL access.

### React Context API
`FlightContext.jsx` wraps the entire app and holds global state: live flights, filters, selection.
Components call `useFlights()` to subscribe — no prop-drilling required.

### PostgreSQL Schema
`flight_snapshots` stores every telemetry record. A materialized view `hourly_stats` pre-aggregates
data per hour so the historical chart query is fast even with millions of rows.

---

## API Endpoints

| Method | URL | Description |
|--------|-----|-------------|
| GET | `/api/flights` | All current flights |
| GET | `/api/flights/{id}` | Single flight details |
| GET | `/api/stats` | Aggregate statistics |
| GET | `/api/historical` | Last 12h hourly data |
| GET | `/api/airports` | Airport coordinates |
| WS | `/ws/flights` | Live WebSocket stream |

Interactive docs: **http://localhost:8000/docs**

---

## Future Implementations

- **Real data**: Add the [AviationStack](https://aviationstack.com) free API (100 req/month free)
- **Auth**: Add JWT authentication for user accounts using `python-jose`
- **Caching**: Add Redis to cache frequent API responses
- **Deployment**: Dockerize and deploy to Railway.app (free tier)
- **Testing**: Add pytest tests for the FastAPI routes
