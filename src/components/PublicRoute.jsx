// src/components/PublicRoute.jsx
import { Navigate, Outlet } from 'react-router-dom';

export default function PublicRoute() {
  const isAuthenticated = !!sessionStorage.getItem('token');
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Outlet />;
}