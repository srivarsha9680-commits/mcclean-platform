import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import Navbar from '../components/layout/Navbar'
import { format } from 'date-fns'
import {
  PlusIcon, CalendarIcon, ChatBubbleLeftIcon,
  MagnifyingGlassIcon, ClockIcon, CheckCircleIcon
} from '@heroicons/react/24/outline'

const STATUS_CONFIG = {
  pending: { label: 'Pending', class: 'badge-yellow' },
  confirmed: { label: 'Confirmed', class: 'badge-blue' },
  in_progress: { label: 'In Progress', class: 'badge-green' },
  completed: { label: 'Completed', class: 'badge-gray' },
  cancelled: { label: 'Cancelled', class: 'badge-red' },
}

function BookingCard({ booking }) {
  const s = STATUS_CONFIG[booking.status] || STATUS_CONFIG.pending
  return (
    <Link to={`/bookings/${booking.id}`} className="card hover:shadow-md transition-shadow block">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={s.class}>{s.label}</span>
            <span className="text-xs text-gray-400">{booking.service_name}</span>
          </div>
          <p className="font-semibold text-gray-900 truncate">{booking.cleaner_name}</p>
          <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
            <CalendarIcon className="w-4 h-4 flex-shrink-0" />
            {format(new Date(booking.scheduled_at), 'EEE, MMM d • h:mm a')}
          </p>
          <p className="text-sm text-gray-500 truncate mt-0.5">{booking.address}</p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="font-bold text-gray-900">£{parseFloat(booking.total_price).toFixed(2)}</p>
          <p className="text-xs text-gray-400 mt-0.5">{booking.duration_hours}h</p>
        </div>
      </div>
    </Link>
  )
}

export default function CustomerDashboard() {
  const { user } = useAuth()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    api.get('/bookings').then(r => setBookings(r.data.bookings)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const filtered = filter === 'all' ? bookings : bookings.filter(b => b.status === filter)
  const upcoming = bookings.filter(b => ['pending','confirmed','in_progress'].includes(b.status)).length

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
            <p className="text-gray-500 text-sm mt-0.5">Manage your bookings and cleaners</p>
          </div>
          <Link to="/cleaners" className="btn-primary flex items-center gap-2">
            <PlusIcon className="w-4 h-4" /> Book a Clean
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Upcoming', value: upcoming, icon: ClockIcon, color: 'text-blue-600 bg-blue-50' },
            { label: 'Completed', value: bookings.filter(b => b.status === 'completed').length, icon: CheckCircleIcon, color: 'text-teal-600 bg-teal-50' },
            { label: 'Total Spent', value: `£${bookings.filter(b => b.payment_status === 'paid').reduce((a, b) => a + parseFloat(b.total_price || 0), 0).toFixed(0)}`, icon: CalendarIcon, color: 'text-purple-600 bg-purple-50' },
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

        {/* Quick actions */}
        <div className="grid sm:grid-cols-2 gap-4 mb-8">
          <Link to="/cleaners" className="flex items-center gap-4 p-5 bg-teal-600 rounded-2xl text-white hover:bg-teal-700 transition-colors">
            <MagnifyingGlassIcon className="w-8 h-8 opacity-80" />
            <div>
              <p className="font-display font-semibold text-lg">Find a Cleaner</p>
              <p className="text-teal-100 text-sm">Browse insured professionals near you</p>
            </div>
          </Link>
          <Link to="/messages" className="flex items-center gap-4 p-5 bg-white rounded-2xl border border-gray-200 hover:shadow-md transition-shadow">
            <ChatBubbleLeftIcon className="w-8 h-8 text-teal-600" />
            <div>
              <p className="font-display font-semibold text-lg text-gray-900">Messages</p>
              <p className="text-gray-500 text-sm">Chat with your cleaners</p>
            </div>
          </Link>
        </div>

        {/* Bookings */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-lg text-gray-900">Your Bookings</h2>
            <div className="flex gap-1 bg-gray-100 p-1 rounded-xl text-sm">
              {['all','pending','confirmed','completed'].map(f => (
                <button key={f} onClick={() => setFilter(f)}
                        className={`px-3 py-1.5 rounded-lg font-medium capitalize transition-all ${filter === f ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}>
                  {f}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => <div key={i} className="card animate-pulse h-24 bg-gray-100" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="card text-center py-12">
              <CalendarIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">No bookings yet</p>
              <Link to="/cleaners" className="btn-primary mt-4 inline-block text-sm">Book your first clean</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map(b => <BookingCard key={b.id} booking={b} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
