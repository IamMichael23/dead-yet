from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import init_db
from .routers import auth_router, user_router, checkin_router, contacts_router
from .services.monitor import start_check_in_monitor, stop_monitor
from .config import get_settings

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    # Startup
    print("💀 Dead Yet? API starting up...")
    init_db()
    start_check_in_monitor()
    yield
    # Shutdown
    print("👋 Shutting down...")
    stop_monitor()


app = FastAPI(
    title="Dead Yet? API",
    description="Safety check-in API for people living alone",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes
app.include_router(auth_router, prefix="/api")
app.include_router(user_router, prefix="/api")
app.include_router(checkin_router, prefix="/api")
app.include_router(contacts_router, prefix="/api")


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    from datetime import datetime
    return {"status": "alive", "timestamp": datetime.now().isoformat()}


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "app": "Dead Yet?",
        "version": "1.0.0",
        "docs": "/docs",
    }
