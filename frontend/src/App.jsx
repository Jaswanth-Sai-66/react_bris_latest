import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, App as AntdApp } from 'antd';
import { AuthProvider } from './context/AuthContext';

// Layout
import MainLayout from './components/Layout/MainLayout';

// Pages
import Login from './pages/Login/Login';
import Dashboard from './pages/Dashboard/Dashboard';
import RoutesList from './pages/Routes/RoutesList';
import StationsList from './pages/Stations/StationsList';
import Displays from './pages/Displays/Displays';
import Slogans from './pages/Slogans/Slogans';
import Groups from './pages/Groups/Groups';
import Settings from './pages/Settings/Settings';
import Export from './pages/Export/Export';
import Simulation from './pages/Simulation/Simulation';
import GpsData from './pages/GpsData/GpsData';
import CurNxtArrStop from './pages/Settings/CurNxtArrStop';

// Auth Guard
import ProtectedRoute from './components/Auth/ProtectedRoute';

function App() {
  return (
    <AntdApp>
      <AuthProvider>
        <Routes>
          {/* Public route - Login page */}
          <Route path="/login" element={<Login />} />

          {/* Protected routes - Require authentication */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/login" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="routes" element={<RoutesList />} />
            <Route path="stations" element={<StationsList />} />
            <Route path="displays" element={<Displays />} />
            <Route path="slogans" element={<Slogans />} />
            <Route path="groups" element={<Groups />} />
            <Route path="export" element={<Export />} />
            <Route path="simulation" element={<Simulation />} />
            <Route path="gps-data" element={<GpsData />} />
            <Route path="cur-nxt-arr" element={<CurNxtArrStop />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          {/* Redirect unknown routes to login */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </AntdApp>
  );
}

export default App;