# TaskFlow

> **Organize your tasks. Own your time.**

TaskFlow is a modern, responsive full-stack task management web application built with **React**, **Node.js**, **Express.js**, and **MongoDB**. It enables multiple users to securely register, sign in, manage tasks with full CRUD functionality, filter and prioritize work, and track completion through an intuitive analytics dashboard.

---

## Features

- **Authentication & Authorization**
  - User registration and login with inline validation and server-side validation (`express-validator`).
  - Passwords securely hashed with **bcrypt** (`bcryptjs`).
  - **JWT** authentication with protected routes and persistent login sessions verified via `GET /api/auth/me`.
  - Strict user-level isolation — users can only view, create, edit, and delete their own tasks.
  - Profile management (update name/email) and secure password change in Settings.

- **Interactive Dashboard**
  - Personalized welcome message with live daily status summary.
  - Real-time KPI stat cards: **Total Tasks**, **Completed**, **Pending**, **In Progress**, and **Overdue** (clickable for quick navigation).
  - Visual task statistics powered by **Recharts**:
    - Status Distribution Donut chart with live completion percentage.
    - Priority Breakdown Bar chart (Low / Medium / High).
  - Recent tasks feed with one-click completion toggle, quick status change, edit, and delete actions.

- **Complete Task Management (CRUD)**
  - Create tasks with **title**, **description**, **category**, **priority** (`Low`, `Medium`, `High`), **due date**, and **status** (`To Do`, `In Progress`, `Completed`).
  - Edit any task detail through a clean modal dialog.
  - Delete tasks with a confirmation dialog to prevent accidental loss.
  - Quick status switcher and completion checkmark directly on each task card.

- **Task Organization & Filtering**
  - Dedicated sidebar views: **Dashboard**, **All Tasks**, **Today**, **Upcoming**, **Completed**, **Settings**, and **Logout**.
  - Live debounced **search** by title, description, or category.
  - Filter by **status** and **priority**.
  - Sort by **creation date** (newest/oldest), **due date** (soonest/latest), or **priority** (high/low).

- **Responsive UI/UX**
  - Minimal white and soft lavender/blue palette with subtle shadows and rounded cards.
  - Fixed desktop sidebar that adapts into a slide-over navigation drawer on tablets and mobile phones.
  - Loading indicators, empty states, clear error messages, and toast notifications.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, React Router DOM 6, Tailwind CSS, Axios, Lucide React, Recharts |
| **Backend** | Node.js, Express.js, Mongoose, bcryptjs, jsonwebtoken, express-validator, Helmet, CORS, express-rate-limit, Morgan |
| **Database** | MongoDB (Local or MongoDB Atlas) |

---

## Screenshots

> Add your own screenshots after running the app locally:
> - `docs/dashboard.png` — Dashboard overview with KPI cards and task analytics charts
> - `docs/tasks.png` — Task management view with search, filters, and status badges
> - `docs/login.png` — Clean split-screen authentication page

---

## Project Structure

```text
TaskFlow/
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/db.js
│       ├── controllers/
│       │   ├── authController.js
│       │   └── taskController.js
│       ├── middleware/
│       │   ├── authMiddleware.js
│       │   ├── errorMiddleware.js
│       │   └── validateMiddleware.js
│       ├── models/
│       │   ├── Task.js
│       │   └── User.js
│       ├── routes/
│       │   ├── authRoutes.js
│       │   └── taskRoutes.js
│       ├── utils/generateToken.js
│       ├── app.js
│       └── server.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── components/
        │   ├── common/
        │   ├── dashboard/
        │   ├── layout/
        │   └── tasks/
        ├── context/
        │   ├── AuthContext.jsx
        │   ├── TaskContext.jsx
        │   └── ToastContext.jsx
        ├── pages/
        │   ├── DashboardPage.jsx
        │   ├── LoginPage.jsx
        │   ├── NotFoundPage.jsx
        │   ├── RegisterPage.jsx
        │   ├── SettingsPage.jsx
        │   └── TasksPage.jsx
        ├── services/
        │   ├── api.js
        │   ├── authService.js
        │   └── taskService.js
        └── utils/
            ├── dateUtils.js
            └── taskConstants.js
```

---

## Getting Started

### Prerequisites

- **Node.js** v18+ and **npm**
- **MongoDB** (either [MongoDB Community Server](https://www.mongodb.com/try/download/community) running locally or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)

### 1. Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment Variables

Copy the example environment files and update values for your machine:

```bash
# Backend
cp backend/.env.example backend/.env

# Frontend
cp frontend/.env.example frontend/.env
```

On Windows PowerShell:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

**`backend/.env`**

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/taskflow
JWT_SECRET=your_strong_random_jwt_secret_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

**`frontend/.env`**

```env
VITE_API_URL=http://localhost:5000/api
```

> **Security Note:** Never commit `.env` files or expose `MONGODB_URI` or `JWT_SECRET` in frontend code.

### 3. Run the Application

Open two terminals:

**Terminal 1 — Backend API (`http://localhost:5000`)**

```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend App (`http://localhost:5173`)**

```bash
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser, register an account, and start organizing your tasks!

### 4. Production Build

```bash
cd frontend
npm run build
```

---

## API Overview

### Health Check

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server and MongoDB connection status |

### Authentication

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Private | Fetch currently authenticated user |
| `PUT` | `/api/auth/me` | Private | Update user name or email |
| `PUT` | `/api/auth/password` | Private | Change user password |

### Tasks

All task endpoints require `Authorization: Bearer <JWT_TOKEN>` header.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/tasks` | Private | Create a new task |
| `GET` | `/api/tasks` | Private | List user's tasks + live statistics |
| `GET` | `/api/tasks/stats` | Private | Get user's task statistics summary |
| `GET` | `/api/tasks/:id` | Private | Get a single task by ID |
| `PUT` | `/api/tasks/:id` | Private | Update task fields |
| `DELETE` | `/api/tasks/:id` | Private | Delete a task by ID |

**Supported query parameters for `GET /api/tasks`:**
- `search` — case-insensitive search across title, description, and category
- `status` — `To Do` | `In Progress` | `Completed`
- `priority` — `Low` | `Medium` | `High`
- `category` — filter by category name
- `view` — `today` | `upcoming` | `completed` | `overdue`
- `sortBy` — `createdAt` | `dueDate` | `priority` | `title`
- `order` — `asc` | `desc`

---

## License

MIT License
