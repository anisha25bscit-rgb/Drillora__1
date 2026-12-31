# Drillora — Disaster Management Platform

A modern, responsive full-stack Disaster Management web application built with **Node.js, Express, MongoDB (Mongoose)**, and a **blue, white & teal** animated frontend.

## Features
- **Landing Page** with custom SVG illustrations, floating animations, and rounded cards
- **Authentication** — Registration & Login with `bcryptjs` password hashing and JWT sessions
- **Dashboard** — Command Overview with KPI cards, animated SVG readiness donut chart, and preparedness checklist
- **Alerts Management** — Create, view, resolve, and delete disaster alerts
- **Emergency Drills** — Schedule drills, track participants, mark complete, and remove
- **Incident Reports** — Log hazards with severity, location, and dispatch/resolve workflows
- **Resource Inventory** — Track water, medical kits, shelter supplies, and power units with auto low-stock status

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment (optional):**
   Copy `.env.example` to `.env` and update `MONGO_URI` and `JWT_SECRET` as needed.

3. **Seed sample data (requires MongoDB running):**
   ```bash
   npm run seed
   ```
   Demo login: `demo@drillora.app` / `drillora123`

4. **Start the server:**
   ```bash
   npm start
   ```
   Open **http://localhost:5000** in your browser.
