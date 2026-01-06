# Hotel Management System - Frontend

Production-ready admin UI for Hotel Check-In & Reservation Management System.

## Tech Stack

- **Framework**: React 19 + TypeScript
- **Build Tool**: Vite
- **HTTP Client**: Axios
- **Routing**: React Router v6
- **Styling**: Plain CSS

## Project Structure

```
src/
├── api/                    # API layer
│   ├── http.ts            # Axios configuration
│   ├── room.api.ts        # Room endpoints
│   ├── guest.api.ts       # Guest endpoints
│   └── reservation.api.ts # Reservation endpoints
│
├── types/                  # TypeScript interfaces
│   ├── room.ts
│   ├── guest.ts
│   └── reservation.ts
│
├── pages/                  # Page components
│   ├── Dashboard.tsx      # Dashboard with stats
│   ├── Rooms.tsx          # Room management
│   ├── Guests.tsx         # Guest management
│   └── Reservations.tsx   # Reservation management
│
├── components/             # Shared components
│   ├── Layout.tsx         # Main layout wrapper
│   └── Navbar.tsx         # Navigation bar
│
├── App.tsx                # Routes configuration
├── main.tsx               # App entry point
└── index.css              # Global styles
```

## Environment Configuration

Create a `.env` file in the root directory:

```env
VITE_API_BASE_URL=http://localhost:8000
```

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```

The application will start at `http://localhost:5173`

## Features

### Dashboard
- Total rooms count
- Available rooms count
- Checked-in reservations count

### Room Management
- View all rooms in a table
- Add new rooms with form
- Display room status (AVAILABLE/OCCUPIED)
- Room types: STANDARD, DELUXE, SUITE

### Guest Management
- View all guests in a table
- Add new guests with form
- Store guest information (name, email, phone, ID proof)

### Reservation Management
- Create new reservations (select guest, room, dates)
- Walk-in check-in functionality
- Check-in action for booked reservations
- Check-out action for checked-in reservations
- Status badges (BOOKED, CHECKED_IN, CHECKED_OUT)

## API Integration

All API calls use Axios with a centralized configuration. The base URL is configured via environment variables.

### API Endpoints Expected

- `GET /rooms` - Get all rooms
- `POST /rooms` - Create a room
- `GET /guests` - Get all guests
- `POST /guests` - Create a guest
- `GET /reservations` - Get all reservations
- `POST /reservations` - Create a reservation
- `POST /reservations/walk-in` - Walk-in check-in
- `POST /reservations/:id/check-in` - Check-in
- `POST /reservations/:id/check-out` - Check-out

## Build

```bash
npm run build
```

## Architecture

- **Domain-based separation**: API, types, pages, and components are organized by domain
- **Type-safe**: Full TypeScript coverage with strict interfaces
- **Centralized HTTP client**: Single Axios instance with interceptors for future auth
- **Clean separation**: UI logic is separate from API logic
- **Production-ready**: No mock data, no placeholder TODOs

## Notes

- Ensure the backend API is running at the configured `VITE_API_BASE_URL`
- The application expects the backend to follow the API contract defined in the types

import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
