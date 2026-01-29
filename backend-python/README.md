# Dead Yet? Backend (Python)

FastAPI backend for the Dead Yet? safety check-in app.

## Stack

- **FastAPI** - Modern async web framework
- **SQLAlchemy** - Database ORM
- **APScheduler** - Background job scheduling
- **Resend** - Email delivery
- **JWT** - Authentication (python-jose)

## Quick Start

```bash
# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # Linux/Mac
# or: venv\Scripts\activate  # Windows

# Install dependencies
pip install -r requirements.txt

# Set up environment
cp .env.example .env
# Edit .env with your settings

# Run development server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## API Docs

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Project Structure

```
backend-python/
├── app/
│   ├── main.py           # FastAPI app entry point
│   ├── config.py         # Settings from env
│   ├── database.py       # SQLAlchemy setup
│   ├── schemas.py        # Pydantic models
│   ├── models/           # SQLAlchemy models
│   │   └── user.py       # User, Contact, CheckIn
│   ├── routers/          # API routes
│   │   ├── auth.py       # Register, login
│   │   ├── user.py       # Profile, settings
│   │   ├── checkin.py    # Check-ins, panic
│   │   └── contacts.py   # Emergency contacts
│   └── services/         # Business logic
│       ├── auth.py       # JWT, password hashing
│       ├── alerts.py     # Email sending
│       └── monitor.py    # Background checker
├── requirements.txt
└── .env.example
```

## Environment Variables

```env
DATABASE_URL=sqlite:///./dead_yet.db
JWT_SECRET=your-secret-key
RESEND_API_KEY=re_xxx
FROM_EMAIL=noreply@yourdomain.com
```

## API Endpoints

Same as the Node.js backend:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/register` | POST | Create account |
| `/api/auth/login` | POST | Login, get JWT |
| `/api/user/me` | GET | Get profile |
| `/api/user/settings` | PATCH | Update settings |
| `/api/checkin` | POST | Record check-in |
| `/api/checkin/status` | GET | Get status |
| `/api/checkin/panic` | POST | Trigger panic |
| `/api/contacts` | GET/POST | List/add contacts |
| `/api/contacts/{id}` | PATCH/DELETE | Update/delete |

## Production

```bash
# Run with gunicorn (Linux)
pip install gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker

# Or with uvicorn directly
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

### Database

Switch to PostgreSQL for production:
```env
DATABASE_URL=postgresql://user:pass@localhost/deadyet
```

## License

MIT
