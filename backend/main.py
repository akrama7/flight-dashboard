"""
Flight Data Dashboard - FastAPI Backend
Features: REST API + WebSockets + PostgreSQL + Live Simulated Flight Data
"""

import asyncio
import json
import random
import math
from datetime import datetime, timedelta
from typing import List, Optional
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import asyncpg

# ─── Database Configuration ───────────────────────────────────────────────────

DATABASE_URL = "postgresql://postgres:password@localhost:5432/flightdb"

# Global connection pool (set during startup)
db_pool = None


async def get_db():
    """Dependency: yields a database connection from the pool."""
    async with db_pool.acquire() as conn:
        yield conn


# ─── Pydantic Models ───────────────────────────────────────────────────────────

class Flight(BaseModel):
    flight_id: str
    airline: str
    origin: str
    destination: str
    altitude: float       # feet
    speed: float          # knots
    heading: float        # degrees
    latitude: float
    longitude: float
    status: str           # "on_time" | "delayed" | "landed" | "boarding"
    delay_minutes: int
    timestamp: str


class FlightStats(BaseModel):
    total_flights: int
    on_time: int
    delayed: int
    landed: int
    avg_altitude: float
    avg_speed: float


class HistoricalDataPoint(BaseModel):
    hour: str
    flights: int
    avg_delay: float
    avg_altitude: float


# ─── WebSocket Connection Manager ─────────────────────────────────────────────

class ConnectionManager:
    """Manages all active WebSocket connections."""

    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        print(f"[WS] Client connected. Total: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)
        print(f"[WS] Client disconnected. Total: {len(self.active_connections)}")

    async def broadcast(self, data: dict):
        """Send data to ALL connected clients simultaneously."""
        if not self.active_connections:
            return
        message = json.dumps(data)
        # Use asyncio.gather for concurrent broadcasting
        await asyncio.gather(
            *[conn.send_text(message) for conn in self.active_connections],
            return_exceptions=True
        )


manager = ConnectionManager()


# ─── Flight Data Simulator ────────────────────────────────────────────────────

AIRLINES = ["Delta", "United", "American", "Southwest", "JetBlue", "Alaska", "Spirit", "Frontier"]
AIRPORTS = {
    "JFK": (40.6413, -73.7781),
    "LAX": (33.9425, -118.4081),
    "ORD": (41.9742, -87.9073),
    "ATL": (33.6407, -84.4277),
    "DFW": (32.8998, -97.0403),
    "DEN": (39.8561, -104.6737),
    "SFO": (37.6213, -122.3790),
    "SEA": (47.4502, -122.3088),
    "MIA": (25.7959, -80.2870),
    "BOS": (42.3656, -71.0096),
}

# Simulated flights that "fly" across the map
simulated_flights = {}


def initialize_flights():
    """Create initial set of simulated flights."""
    airport_list = list(AIRPORTS.keys())
    for i in range(15):
        flight_id = f"FL{1000 + i}"
        origin = random.choice(airport_list)
        destination = random.choice([a for a in airport_list if a != origin])
        origin_coords = AIRPORTS[origin]
        dest_coords = AIRPORTS[destination]

        simulated_flights[flight_id] = {
            "flight_id": flight_id,
            "airline": random.choice(AIRLINES),
            "origin": origin,
            "destination": destination,
            "lat": origin_coords[0] + random.uniform(-2, 2),
            "lon": origin_coords[1] + random.uniform(-2, 2),
            "dest_lat": dest_coords[0],
            "dest_lon": dest_coords[1],
            "altitude": random.uniform(28000, 40000),
            "speed": random.uniform(420, 580),
            "status": random.choice(["on_time", "on_time", "on_time", "delayed"]),
            "delay_minutes": random.randint(0, 45) if random.random() > 0.7 else 0,
            "progress": random.uniform(0.1, 0.9),
        }


def update_and_get_flights() -> List[dict]:
    """Move each flight slightly toward its destination and return updated data."""
    results = []
    for fid, f in simulated_flights.items():
        # Move flight 0.5% closer to destination each tick
        f["progress"] = min(f["progress"] + 0.005, 1.0)

        # Interpolate position
        t = f["progress"]
        lat = f["lat"] + (f["dest_lat"] - f["lat"]) * 0.005 + random.uniform(-0.05, 0.05)
        lon = f["lon"] + (f["dest_lon"] - f["lon"]) * 0.005 + random.uniform(-0.05, 0.05)
        f["lat"] = lat
        f["lon"] = lon

        # Add small random variations for realism
        f["altitude"] += random.uniform(-200, 200)
        f["altitude"] = max(25000, min(42000, f["altitude"]))
        f["speed"] += random.uniform(-5, 5)
        f["speed"] = max(380, min(620, f["speed"]))

        # Calculate heading (simplified)
        dx = f["dest_lon"] - lon
        dy = f["dest_lat"] - lat
        heading = (math.degrees(math.atan2(dx, dy)) + 360) % 360

        # Reset flight if it "lands"
        if f["progress"] >= 1.0:
            airport_list = list(AIRPORTS.keys())
            new_origin = f["destination"]
            new_dest = random.choice([a for a in airport_list if a != new_origin])
            f["origin"] = new_origin
            f["destination"] = new_dest
            f["dest_lat"] = AIRPORTS[new_dest][0]
            f["dest_lon"] = AIRPORTS[new_dest][1]
            f["progress"] = 0.0
            f["status"] = random.choice(["on_time", "on_time", "delayed"])
            f["delay_minutes"] = random.randint(10, 60) if f["status"] == "delayed" else 0

        results.append({
            "flight_id": fid,
            "airline": f["airline"],
            "origin": f["origin"],
            "destination": f["destination"],
            "altitude": round(f["altitude"]),
            "speed": round(f["speed"]),
            "heading": round(heading),
            "latitude": round(lat, 4),
            "longitude": round(lon, 4),
            "status": f["status"],
            "delay_minutes": f["delay_minutes"],
            "timestamp": datetime.utcnow().isoformat(),
        })

    return results


def compute_stats(flights: List[dict]) -> dict:
    """Compute aggregate statistics from current flight data."""
    if not flights:
        return {}
    return {
        "total_flights": len(flights),
        "on_time": sum(1 for f in flights if f["status"] == "on_time"),
        "delayed": sum(1 for f in flights if f["status"] == "delayed"),
        "landed": sum(1 for f in flights if f["status"] == "landed"),
        "avg_altitude": round(sum(f["altitude"] for f in flights) / len(flights)),
        "avg_speed": round(sum(f["speed"] for f in flights) / len(flights)),
    }


# ─── Background WebSocket Broadcaster ─────────────────────────────────────────

async def broadcast_flight_updates():
    """Runs forever in the background, pushing flight updates every 2 seconds."""
    while True:
        await asyncio.sleep(2)
        if manager.active_connections:
            flights = update_and_get_flights()
            stats = compute_stats(flights)
            await manager.broadcast({
                "type": "flight_update",
                "flights": flights,
                "stats": stats,
                "timestamp": datetime.utcnow().isoformat(),
            })


# ─── App Lifespan (startup/shutdown) ──────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize resources on startup, clean up on shutdown."""
    global db_pool

    # Initialize simulated flight data
    initialize_flights()
    print("[INFO] Flight simulator initialized with 15 flights")

    # Try to connect to PostgreSQL (graceful fallback if not available)
    try:
        db_pool = await asyncpg.create_pool(DATABASE_URL, min_size=2, max_size=10)
        print("[INFO] PostgreSQL connected successfully")
    except Exception as e:
        print(f"[WARN] PostgreSQL unavailable ({e}). Running without DB (demo mode).")
        db_pool = None

    # Start background broadcaster
    broadcaster = asyncio.create_task(broadcast_flight_updates())
    print("[INFO] WebSocket broadcaster started")

    yield  # App runs here

    # Cleanup
    broadcaster.cancel()
    if db_pool:
        await db_pool.close()
    print("[INFO] Shutdown complete")


# ─── FastAPI App ───────────────────────────────────────────────────────────────

app = FastAPI(
    title="Flight Data Dashboard API",
    description="Real-time flight tracking with WebSockets and PostgreSQL",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── REST Endpoints ────────────────────────────────────────────────────────────

@app.get("/")
async def root():
    return {"message": "Flight Dashboard API is running!", "docs": "/docs"}


@app.get("/api/flights", response_model=List[Flight])
async def get_flights():
    """Get current snapshot of all tracked flights."""
    return update_and_get_flights()


@app.get("/api/flights/{flight_id}")
async def get_flight(flight_id: str):
    """Get details for a specific flight."""
    if flight_id not in simulated_flights:
        raise HTTPException(status_code=404, detail=f"Flight {flight_id} not found")
    flights = update_and_get_flights()
    flight = next((f for f in flights if f["flight_id"] == flight_id), None)
    return flight


@app.get("/api/stats", response_model=FlightStats)
async def get_stats():
    """Get aggregate statistics for all current flights."""
    flights = update_and_get_flights()
    return compute_stats(flights)


@app.get("/api/historical")
async def get_historical():
    """
    Returns simulated historical data for the past 12 hours.
    In production, this would query PostgreSQL.
    """
    data = []
    base_time = datetime.utcnow() - timedelta(hours=12)
    for i in range(12):
        hour = base_time + timedelta(hours=i)
        data.append({
            "hour": hour.strftime("%H:00"),
            "flights": random.randint(120, 280),
            "avg_delay": round(random.uniform(5, 35), 1),
            "avg_altitude": random.randint(32000, 38000),
        })
    return data


@app.get("/api/airports")
async def get_airports():
    """Return airport coordinates for map rendering."""
    return [
        {"code": code, "lat": coords[0], "lon": coords[1]}
        for code, coords in AIRPORTS.items()
    ]


# ─── WebSocket Endpoint ────────────────────────────────────────────────────────

@app.websocket("/ws/flights")
async def websocket_flights(websocket: WebSocket):
    """
    WebSocket endpoint — clients connect here to receive live flight updates.
    The background task broadcasts to ALL connected clients every 2 seconds.
    """
    await manager.connect(websocket)

    # Send initial snapshot immediately on connect
    flights = update_and_get_flights()
    await websocket.send_text(json.dumps({
        "type": "initial_data",
        "flights": flights,
        "stats": compute_stats(flights),
        "timestamp": datetime.utcnow().isoformat(),
    }))

    try:
        while True:
            # Keep connection alive; actual updates come from the broadcaster
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)


# ─── Entry Point ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
