import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import { SocketProvider } from './context/SocketContext'

import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import CustomerDashboard from './pages/CustomerDashboard'
import CleanerDashboard from './pages/CleanerDashboard'
import BookingFlow from './pages/BookingFlow'
import BookingDetail from './pages/BookingDetail'
import Messages from './pages/Messages'
import CleanerProfile from './pages/CleanerProfile'
import SearchCleaners from './pages/SearchCleaners'
import Profile from './pages/Profile'

function PrivateRoute({ children, role }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
    </div>
  )
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role) return <Navigate to="/dashboard" replace />
  return children
}

function DashboardRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={user.role === 'cleaner' ? '/cleaner/dashboard' : '/customer/dashboard'} replace />
}

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<DashboardRedirect />} />
        <Route path="/cleaners" element={<SearchCleaners />} />
        <Route path="/cleaners/:id" element={<CleanerProfile />} />

        <Route path="/customer/dashboard" element={
          <PrivateRoute role="customer"><CustomerDashboard /></PrivateRoute>
        } />
        <Route path="/cleaner/dashboard" element={
          <PrivateRoute role="cleaner"><CleanerDashboard /></PrivateRoute>
        } />
        <Route path="/book/:cleanerId" element={
          <PrivateRoute role="customer"><BookingFlow /></PrivateRoute>
        } />
        <Route path="/bookings/:id" element={
          <PrivateRoute><BookingDetail /></PrivateRoute>
        } />
        <Route path="/messages" element={
          <PrivateRoute><Messages /></PrivateRoute>
        } />
        <Route path="/messages/:conversationId" element={
          <PrivateRoute><Messages /></PrivateRoute>
        } />
        <Route path="/profile" element={
          <PrivateRoute><Profile /></PrivateRoute>
        } />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster position="top-right" toastOptions={{
        style: { borderRadius: '12px', fontSize: '14px' },
        success: { iconTheme: { primary: '#0d9488', secondary: '#fff' } }
      }} />
    </BrowserRouter>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <AppRoutes />
      </SocketProvider>
    </AuthProvider>
  )
}
