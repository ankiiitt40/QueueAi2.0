# 🎨 QueueAI Frontend - Neural Interface

The professional, high-performance UI for the QueueAI platform. Built with **React 18**, **Vite**, and **TailwindCSS**, it provides a premium "Neural" experience for AI-driven Twitter management.

---

## 🏗️ Design System & Philosophy

QueueAI uses a custom design system characterized by:
- **Serif Typography:** For a premium, sophisticated feel.
- **Glassmorphism:** Subtle blur and transparency effects.
- **Micro-Animations:** Smooth transitions using **Framer Motion**.
- **Responsive Layouts:** Pixel-perfect performance on Desktop, Tablet, and Mobile.

---

## 📂 Folder Structure

```text
/src
  /assets         # Static images, icons, and svgs
  /components     # Reusable UI components (Schedulers, Avatars, Skeletons)
  /hooks          # Custom React hooks (useSocketSync, useAuth)
  /layouts        # Page containers (Navigation & Sidebar structure)
  /pages          # Main view components (Dashboard, Analytics, Content)
  /services       # API & Socket.io client logic (Axios instances)
  /store          # State Management (Zustand: Auth, Accounts, UI)
  /styles         # Global CSS and Tailwind configurations
```

### 📄 Key Files Explanation

- **`services/api.js`**: Centralized Axios instance with automatic **Bearer Token** injection and error interceptors.
- **`store/useAuthStore.js`**: Manages user sessions, JWT persistence, and auth state.
- **`pages/Dashboard.jsx`**: The command center. Displays stats, upcoming posts, and real-time neural logs.
- **`pages/TwitterCallback.jsx`**: The secure landing zone for the Twitter OAuth 2.0 PKCE flow.
- **`components/ProtectedRoute.jsx`**: Logic-layer that guards the dashboard from unauthorized access.

---

## 🛠️ Technology Stack

- **Framework:** React 18 (Vite)
- **Styling:** Tailwind CSS + Vanilla CSS
- **Animations:** Framer Motion
- **State Management:** Zustand
- **Data Fetching:** TanStack Query (React Query)
- **Icons:** Lucide React
- **Real-time:** Socket.io-client

---

## 🚀 Setup & Deployment

### Environment Variables
Create a `.env` file for production:
- `VITE_API_BASE_URL`: `https://your-backend.onrender.com/api`

### Deployment (Vercel)
The project is optimized for **Vercel**:
1. Build Command: `npm run build`
2. Output Directory: `dist`
3. Add `vercel.json` for Single Page Application (SPA) routing support.

---

## 🛰️ Real-time Synchronization
The frontend features a **Neural Uplink** (Socket.io) that listens for:
- `agent:status`: Real-time browser automation logs.
- `post:success`: Notifications when a tweet is successfully deployed.
- `post:failed`: Alerts for failed executions with retry options.

---
© 2026 QueueAI Engineering. All rights reserved.