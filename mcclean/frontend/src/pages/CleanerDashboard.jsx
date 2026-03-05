import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import Navbar from '../components/layout/Navbar'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import {
  CurrencyDollarIcon, StarIcon, BriefcaseIcon,
  ChatBubbleLeftIcon, CheckCircleIcon, ClockIcon, ToggleLeft, ToggleRight
} from '@heroicons/react/24/outline'
import { StarIcon as StarSolid } from '@heroicons/react/24/solid'

const STATUS_CONFIG = {
  pending: { label: 'New Request', class: 'badge-yellow', actions: ['confirmed', 'cancelled'] },
  confirmed: { label: 'Confirmed', class: 'badge-blue', actions: ['in_progress', 'cancelled'] },
  in_progress: { label: 'In Progress', class: 'badge-green', actions: ['completed'] },
  completed: { label: 'Completed', class: 'badge-gray', actions: [] },
  cancelled: { label: 'Cancelled', class: 'badge-red', actions: [] },
}

const ACTION_LABELS = {
  confirmed: 'Accept Job',
  in_progress: 'Start Job',
  completed: 'Mark Complete',
  cancelled: 'Decline'
}

function JobCard({ booking, onStatusChange }) {
  const s = STATUS_CONFIG[booking.status] || {}
  const [updating, setUpdating] = useState(false)

  const handleAction = async (status) => {
    setUpdating(true)
    try {
      await api.patch(`/bookings/${booking.id}/status`, { status })
      onStatusChange(booking.id, status)
      toast.success(`Job ${status.replace('_', ' ')}`)
    } catch { toast.error('Failed to update') } finally { setUpdating(false) }
  }

  return (
    <div className="card">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className={s.class}>{s.label}</span>
            <span className="text-xs text-gray-400">{booking.service_name}</span>
          </div>
          <p className="font-semibold text-gray-900">{booking.customer_name}</p>
          <p className="text-sm text-gray-500 mt-0.5">
            {format(new Date(booking.scheduled_at), 'EEE, MMM d • h:mm a')} · {booking.duration_hours}h
          </p>
          <p className="text-sm text-gray-500 mt-0.5 truncate">{booking.address}</p>
        </div>
        <div className="text-right">
          <p className="font-bold text-gray-900 text-lg">£{parseFloat(booking.total_price).toFixed(2)}</p>
          <Link to={`/messages/${booking.conversation_id || ''}`} className="text-xs text-teal-600 hover:underline flex items-center gap-1 justify-end mt-1">
            <ChatBubbleLeftIcon className="w-3.5 h-3.5" /> Chat
          </Link>
        </div>
      </div>

      {s.actions?.length > 0 && (
        <div className="flex gap-2 pt-3 border-t border-gray-100">
          {s.actions.map(action => (
            <button key={action} disabled={updating}
                    onClick={() => handleAction(action)}
                    className={`text-sm font-medium px-4 py-2 rounded-xl transition-all active:scale-95 ${
                      action === 'cancelled' ? 'border border-gray-200 text-gray-600 hover:bg-gray-50' :
                      'bg-teal-600 text-white hover:bg-teal-700'
                    }`}>
              {ACTION_LABELS[action]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function CleanerDashboard() {
  const { user, updateUser } = useAuth()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [available, setAvailable] = useState(true)

  useEffect(() => {
    api.get('/bookings').then(r => setBookings(r.data.bookings)).catch(() => {}).finally(() => setLoading(false))
    if (user?.is_available !== undefined) setAvailable(user.is_available)
  }, [user])

  const toggleAvailability = async () => {
    try {
      await api.put('/auth/me', { is_available: !available })
      setAvailable(!available)
      updateUser({ is_available: !available })
      toast.success(available ? 'You are now offline' : 'You are now available!')
    } catch { toast.error('Failed to update') }
  }

  const onStatusChange = (id, status) => {
    setBookings(bs => bs.map(b => b.id === id ? { ...b, status } : b))
  }

  const earnings = bookings.filter(b => b.status === 'completed').reduce((s, b) => s + parseFloat(b.total_price || 0), 0)
  const pendingJobs = bookings.filter(b => b.status === 'pending').length

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display font-bold text-2xl text-gray-900">
              Hello, {user?.first_name} 👋
            </h1>
            <p className="text-gray-500 text-sm mt-0.5">Your cleaning business dashboard</p>
          </div>
          <button onClick={toggleAvailability}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                    available ? 'bg-emerald-50 text-emerald-700 border-2 border-emerald-200' :
                    'bg-gray-100 text-gray-500 border-2 border-gray-200'
                  }`}>
            <span className={`w-2.5 h-2.5 rounded-full ${available ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'}`} />
            {available ? 'Available' : 'Unavailable'}
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'New Requests', value: pendingJobs, icon: ClockIcon, color: 'text-amber-600 bg-amber-50' },
            { label: 'Active Jobs', value: bookings.filter(b => ['confirmed','in_progress'].includes(b.status)).length, icon: BriefcaseIcon, color: 'text-blue-600 bg-blue-50' },
            { label: 'Completed', value: bookings.filter(b => b.status === 'completed').length, icon: CheckCircleIcon, color: 'text-teal-600 bg-teal-50' },
            { label: 'Total Earned', value: `£${earnings.toFixed(0)}`, icon: CurrencyDollarIcon, color: 'text-purple-600 bg-purple-50' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card text-center">
              <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mx-auto mb-2`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="font-display font-bold text-xl text-gray-900">{value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Rating summary */}
        {user?.avg_rating > 0 && (
          <div className="card mb-6 flex items-center gap-4">
            <div className="flex gap-0.5">
              {[1,2,3,4,5].map(i => (
                <StarSolid key={i} className={`w-5 h-5 ${i <= Math.round(user.avg_rating) ? 'text-amber-400' : 'text-gray-200'}`} />
              ))}
            </div>
            <p className="font-bold text-gray-900">{user.avg_rating}</p>
            <p className="text-sm text-gray-500">from {user.total_reviews} reviews</p>
            <Link to={`/cleaners/${user.id}`} className="ml-auto text-sm text-teal-600 hover:underline">View public profile →</Link>
          </div>
        )}

        {/* Quick actions */}
        <div className="grid sm:grid-cols-2 gap-4 mb-8">
          <Link to="/messages" className="flex items-center gap-4 p-5 bg-white rounded-2xl border border-gray-200 hover:shadow-md transition-shadow">
            <ChatBubbleLeftIcon className="w-8 h-8 text-teal-600" />
            <div>
              <p className="font-display font-semibold text-lg text-gray-900">Messages</p>
              <p className="text-gray-500 text-sm">Chat with customers</p>
            </div>
          </Link>
          <Link to="/profile" className="flex items-center gap-4 p-5 bg-teal-600 rounded-2xl text-white hover:bg-teal-700 transition-colors">
            <StarIcon className="w-8 h-8 opacity-80" />
            <div>
              <p className="font-display font-semibold text-lg">My Profile</p>
              <p className="text-teal-100 text-sm">Update services & rates</p>
            </div>
          </Link>
        </div>

        {/* Jobs */}
        <div>
          <h2 className="font-display font-bold text-lg text-gray-900 mb-4">All Jobs</h2>
          {loading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => <div key={i} className="card animate-pulse h-28 bg-gray-100" />)}
            </div>
          ) : bookings.length === 0 ? (
            <div className="card text-center py-12">
              <BriefcaseIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">No jobs yet</p>
              <p className="text-gray-400 text-sm mt-1">Make sure your profile is complete and you're set to available</p>
            </div>
          ) : (
            <div className="space-y-3">
              {bookings.map(b => <JobCard key={b.id} booking={b} onStatusChange={onStatusChange} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
