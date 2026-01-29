# Dead Yet? 💀

A safety check-in app for people living alone. Inspired by Demumu (你死了吗).

## Features

- **Daily Check-Ins**: Set a time to check in every day
- **Emergency Contacts**: Add people who'll be notified if you miss a check-in
- **Grace Period**: Configurable buffer before alerts are sent
- **Panic Button**: Instantly alert your contacts in an emergency
- **Push Notifications**: Reminders to check in

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- Expo Go app on your phone (for testing)

### Installation

```bash
cd dead-yet
npm install
```

### Running the App

```bash
# Start development server
npx expo start

# Run on specific platform
npx expo start --android
npx expo start --ios
npx expo start --web
```

Scan the QR code with Expo Go (Android) or Camera app (iOS) to test on your phone.

### Building for Production

```bash
# Build for Android
npx expo build:android

# Build for iOS
npx expo build:ios

# Or use EAS Build (recommended)
npm install -g eas-cli
eas build --platform android
eas build --platform ios
```

## Project Structure

```
dead-yet/
├── app/                    # Expo Router screens
│   ├── _layout.tsx        # Tab navigation layout
│   ├── index.tsx          # Home/Check-in screen
│   ├── contacts.tsx       # Emergency contacts
│   └── settings.tsx       # Settings screen
├── src/
│   ├── components/        # Reusable components
│   ├── hooks/             # Custom React hooks
│   ├── services/          # Business logic
│   │   ├── notifications.ts  # Push notifications
│   │   └── alertService.ts   # Emergency alerts
│   ├── types/             # TypeScript types
│   └── utils/             # Utilities
│       └── storage.ts     # AsyncStorage helpers
├── assets/                # Images, fonts, etc.
└── app.json              # Expo config
```

## Backend (TODO)

The app currently stores data locally. For a production deployment, you'll want:

1. **Backend API** (Node.js/Express, or serverless):
   - User authentication
   - Store check-in schedules
   - Cron job to check for missed check-ins
   - Send email/SMS alerts via SendGrid, Twilio, etc.

2. **Database**:
   - PostgreSQL or MongoDB
   - Store users, contacts, check-in history

3. **Alert Service**:
   - Email: SendGrid, Resend, AWS SES
   - SMS: Twilio, Vonage

## Customization

### Colors

Edit the color scheme in each screen's `StyleSheet`:
- Primary: `#e94560` (red/pink)
- Background: `#1a1a2e` (dark blue)
- Card: `#16213e` (lighter blue)

### Notifications

Customize notification content in `src/services/notifications.ts`.

## License

MIT - Do whatever you want with it.

---

Stay alive out there 💀
