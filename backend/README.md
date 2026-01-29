# Dead Yet? Backend API

REST API for the Dead Yet? safety check-in app.

## Stack

- **Express.js** - Web framework
- **Prisma** - Database ORM (SQLite for dev, can switch to Postgres)
- **Resend** - Email delivery
- **JWT** - Authentication
- **node-cron** - Background job scheduling

## Quick Start

```bash
# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env with your settings

# Initialize database
npx prisma generate
npx prisma db push

# Run development server
npm run dev
```

## Environment Variables

```env
DATABASE_URL="file:./dev.db"       # SQLite (dev) or Postgres URL
JWT_SECRET="your-secret-key"       # Change this!
RESEND_API_KEY="re_xxx"            # Get from resend.com
FROM_EMAIL="noreply@yourdomain.com"
PORT=3000
```

## API Endpoints

### Auth
- `POST /api/auth/register` - Create account
- `POST /api/auth/login` - Login, get JWT

### User
- `GET /api/user/me` - Get profile
- `PATCH /api/user/settings` - Update settings
- `POST /api/user/push-token` - Register push token

### Check-ins
- `POST /api/checkin` - Record check-in
- `GET /api/checkin/status` - Get current status
- `GET /api/checkin/history` - Get check-in history
- `POST /api/checkin/panic` - Trigger panic alert

### Contacts
- `GET /api/contacts` - List emergency contacts
- `POST /api/contacts` - Add contact
- `PATCH /api/contacts/:id` - Update contact
- `DELETE /api/contacts/:id` - Delete contact

## How It Works

1. **User sets schedule**: Choose check-in time (e.g., 9 AM) and grace period (e.g., 60 min)
2. **Daily reminder**: App sends push notification at check-in time
3. **User checks in**: Tap the button, check-in recorded
4. **Missed check-in**: If grace period expires without check-in, monitor triggers alerts
5. **Emergency emails**: All contacts receive email notification

## Production Deployment

### Database
Switch to Postgres for production:

```prisma
// prisma/schema.prisma
datasource db {
  provider = "postgresql"
}

// prisma.config.ts
datasource: {
  url: process.env.DATABASE_URL,  // postgres://...
}
```

### Hosting Options
- **Railway** - Easy Prisma support
- **Render** - Free tier available
- **Fly.io** - Good for global deployment
- **AWS/GCP** - Full control

### Email Setup
1. Sign up at [resend.com](https://resend.com)
2. Add your domain
3. Get API key
4. Update `RESEND_API_KEY` and `FROM_EMAIL`

## License

MIT
