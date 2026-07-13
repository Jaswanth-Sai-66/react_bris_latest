# BRIS Frontend - React Application

Modern React 18 frontend for the Bus Route Information System.

## 🚀 Tech Stack

- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **Ant Design** - Component library
- **React Router v6** - Navigation
- **Axios** - HTTP client
- **React Query** - Data fetching
- **React Hook Form** - Form management

## 📁 Project Structure

```
frontend/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── Auth/
│   │   │   └── ProtectedRoute.jsx
│   │   └── Layout/
│   │       └── MainLayout.jsx
│   ├── context/
│   │   └── AuthContext.jsx
│   ├── pages/
│   │   ├── Login/
│   │   │   └── Login.jsx
│   │   ├── Dashboard/
│   │   │   └── Dashboard.jsx
│   │   ├── Routes/
│   │   │   └── RoutesList.jsx
│   │   ├── Stations/
│   │   │   └── StationsList.jsx
│   │   ├── Displays/
│   │   │   └── Displays.jsx
│   │   ├── Slogans/
│   │   │   └── Slogans.jsx
│   │   ├── Groups/
│   │   │   └── Groups.jsx
│   │   └── Settings/
│   │       └── Settings.jsx
│   ├── services/
│   │   └── api.js
│   ├── utils/
│   │   └── constants.js
│   ├── App.jsx
│   └── index.jsx
├── package.json
├── vite.config.js
└── .env.example
```

## 🛠️ Getting Started

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Configure Environment

```bash
# Copy environment template
copy .env.example .env

# Edit .env file
VITE_API_URL=http://localhost:3000/api/v1
```

### 3. Start Development Server

```bash
npm run dev
```

The application will be available at: `http://localhost:5173`

## 📦 Available Scripts

```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run preview  # Preview production build
npm run lint     # Run ESLint
```

## 🔐 Authentication

The app uses JWT-based authentication:

1. Login with credentials (default: admin / admin123)
2. Token stored in localStorage
3. Protected routes require authentication
4. Auto-logout on 401 errors

## 🎨 Components

### Layout Components
- **MainLayout** - Dashboard layout with sidebar navigation
- **ProtectedRoute** - Route guard for authenticated pages

### Page Components
- **Login** - User authentication
- **Dashboard** - Main dashboard with stats
- **RoutesList** - Bus route management
- **StationsList** - Station management
- **Displays** - Display board configuration
- **Slogans** - Multi-language slogan management
- **Groups** - Route grouping
- **Settings** - Application settings

## 🎯 Features

✅ React 18 with modern hooks
✅ Ant Design component library
✅ Protected routing with auth guard
✅ JWT authentication
✅ API service with Axios interceptors
✅ Responsive layout
✅ Multi-language ready
✅ Form validation with React Hook Form

## 📝 Next Steps

1. Install dependencies: `npm install`
2. Connect to backend API
3. Implement CRUD operations for all modules
4. Add real-time updates
5. Implement hardware integration UI

## 🔗 Related

- Backend: `../backend`
- Database Schema: `../database/postgresql_schema.sql`
- Documentation: `../README.md`