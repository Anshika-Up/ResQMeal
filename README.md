# ResQMeal - Surplus Food Rescue Platform

ResQMeal is a full-stack MERN (MongoDB, Express, React, Node.js) web application designed to bridge the gap between food donors (restaurants, wedding halls, individuals) and verified NGOs, ensuring surplus food is safely and efficiently distributed to beneficiaries via tracked volunteers.

---

## 🏗️ Project Architecture

```
ResQMeal/
├── backend/
│   ├── src/
│   │   ├── config/          # DB & storage client connections (MongoDB, Cloudinary)
│   │   ├── controllers/     # API request-response controllers (Auth, Donations, NGO, Volunteers)
│   │   ├── middleware/      # Guards (Auth, Role-Based Access Control, Error handlers)
│   │   ├── models/          # Database schemas (User, Donation, Profiles)
│   │   ├── routes/          # Express API route endpoints
│   │   ├── services/        # Geolocation math, expansions, scheduling logic
│   │   ├── sockets/         # WebSocket listeners & transmitters (Live Tracking updates)
│   │   └── utils/           # Shared utility tools & custom API exceptions
│   ├── .env.example
│   ├── .gitignore
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/      # UI, forms, and live maps tracking components
│   │   ├── context/         # Auth and Socket client state wrappers
│   │   ├── hooks/           # useAuth and useSocket react wrappers
│   │   ├── pages/           # Role-based dashboards (Donor, NGO, Volunteer, Admin)
│   │   ├── services/        # API configurations & helper functions (Axios client)
│   │   ├── App.jsx          # Route routing mappings
│   │   ├── index.css        # Tailwind and styling layers
│   │   └── main.jsx         # React mounting launcher
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
└── README.md
```

---

## 🔐 Role-Based Access Control (RBAC)

1. **Donor**:
   * Creates food donations (images, location coordinates, expiry, volume).
   * Views current donation state in real time.
   * Views volunteer live coordinates on the map during transit.

2. **NGO Admin**:
   * Registers, awaits verification, updates radius settings, toggles accepting state.
   * Sees local donations alerts based on service radius.
   * Locks donations, manages local beneficiary logs, approves local volunteers, and assigns volunteers to routes.

3. **Volunteer**:
   * Registers under specific NGOs.
   * Awaits NGO Admin confirmation.
   * Sets availability, sees assigned deliveries, triggers transit tracking, uploads delivery verification images.

4. **Super Admin**:
   * Verifies registration credentials of NGO applicants.
   * Manages user statuses and monitors dashboard analytics.

---

## 📍 NGO Discovery & Tracking Flow

```
   [Donor posts food]
           │
           ▼
[Search matching NGOs within initial 10km radius]
           │
  ┌────────┴────────┐
  ▼                 ▼
[NGO found?]     [No NGO accepts in 15 mins]
  │                 │
  │                 ▼
  │              [Expand radius: 20km → 50km → City-wide]
  │                 │
  └────────┬────────┘
           ▼
  [NGO requests pickup]
           │
           ▼
 [NGO Assigns Volunteer & Beneficiary]
           │
           ▼
  [Volunteer starts journey]
           │
           ▼
 [Socket.IO emits location updates] ────► [Donor & NGO watch live tracker map]
           │
           ▼
  [Proof images uploaded] ────► [Donation marked Completed]
```

---

## 🚀 Getting Started

### 1. Prerequisites
* [Node.js](https://nodejs.org/) installed.
* [MongoDB](https://www.mongodb.com/) running locally or a MongoDB Atlas connection URI.

### 2. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy environment sample file and fill details:
   ```bash
   cp .env.example .env
   ```
4. Start development server:
   ```bash
   npm run dev
   ```

### 3. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Launch development server:
   ```bash
   npm run dev
   ```
