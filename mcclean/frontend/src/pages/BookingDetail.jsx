import { useState, useEffect, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../utils/api'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'
import Navbar from '../components/layout/Navbar'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import {
  MapPinIcon, CalendarIcon, CameraIcon, ChatBubbleLeftIcon,
  StarIcon, ArrowUpTrayIcon
} from '@heroicons/react/24/outline'
import { StarIcon as StarSolid } from '@heroicons/react/24/solid'

const STATUS_STEPS = ['pending', 'confirmed', 'in_progress', 'completed']

export default function BookingDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { socket } = useSocket()
  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [reviewLoading, setReviewLoading] = useState(false)
  const [showReview, setShowReview] = useState(false)
  const fileRef = useRef()
  const [photoType, setPhotoType] = useState('before')

  const fetchBooking = () => {
    api.get(`/bookings/${id}`).then(r => setBooking(r.data)).catch(() => {}).finally(() => setLoading(false))
  }

  useEffect(() => { fetchBooking() }, [id])

  useEffect(() => {
    if (!socket || !booking) return
    socket.on('cleaner_location', (data) => {
      if (data.booking_id === id) {
        setBooking(b => ({ ...b, cleaner_lat: data.latitude, cleaner_lng: data.longitude }))
      }
    })
    return () => socket.off('cleaner_location')
  }, [socket, booking, id])

  const submitReview = async () => {
    setReviewLoading(true)
    try {
      await api.post('/reviews', { booking_id: id, rating: reviewRating, comment: reviewComment })
      toast.success('Review submitted!')
      setShowReview(false)
      fetchBooking()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit review')
    } finally { setReviewLoading(false) }
  }

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const fd = new FormData()
    fd.append('photo', file)
    try {
      await api.post(`/uploads/booking/${id}/${photoType}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      toast.success('Photo uploaded!')
      fetchBooking()
    } catch { toast.error('Upload failed') }
  }

  if (loading) return (
    <div className="min-h-screen bg-gray-50"><Navbar />
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    </div>
  )

  if (!booking) return <div className="min-h-screen bg-gray-50"><Navbar /><p className="text-center py-20 text-gray-500">Booking not found</p></div>

  const stepIdx = STATUS_STEPS.indexOf(booking.status)
  const isCustomer = user?.role === 'customer'

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Link to="/dashboard" className="text-sm text-gray-500 hover:text-teal-600">← Dashboard</Link>
          <span className="text-gray-300">/</span>
          <span className="text-sm text-gray-700">Booking Details</span>
        </div>

        {/* Status progress */}
        <div className="card mb-6">
          <div className="flex items-center gap-2 justify-between mb-4">
            {STATUS_STEPS.map((s, i) => (
              <div key={s} className="flex-1 flex items-center">
                <div className="flex flex-col items-center flex-1">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    i <= stepIdx ? 'bg-teal-600 text-white' : 'bg-gray-200 text-gray-400'
                  }`}>{i + 1}</div>
                  <span className="text-xs text-gray-500 mt-1 capitalize hidden sm:block">{s.replace('_', ' ')}</span>
                </div>
                {i < STATUS_STEPS.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-1 ${i < stepIdx ? 'bg-teal-500' : 'bg-gray-200'}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-6">
          {/* Main info */}
          <div className="sm:col-span-2 space-y-4">
            <div className="card">
              <h2 className="font-display font-semibold text-lg mb-4">Booking Summary</h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Service</span>
                  <span className="font-medium">{booking.service_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">{isCustomer ? 'Cleaner' : 'Customer'}</span>
                  <span className="font-medium">{isCustomer ? booking.cleaner_name : booking.customer_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 flex items-center gap-1"><CalendarIcon className="w-4 h-4" /> Date</span>
                  <span className="font-medium">{format(new Date(booking.scheduled_at), 'EEE, MMM d, yyyy • h:mm a')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 flex items-center gap-1"><MapPinIcon className="w-4 h-4" /> Address</span>
                  <span className="font-medium text-right max-w-[180px]">{booking.address}</span>
                </div>
                {booking.notes && (
                  <div className="pt-2 border-t border-gray-100">
                    <p className="text-gray-500 text-xs mb-1">Notes</p>
                    <p className="text-gray-700">{booking.notes}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Photos */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-semibold text-lg">Photos</h2>
                <div className="flex items-center gap-2">
                  <select className="text-sm border border-gray-200 rounded-lg px-2 py-1.5" value={photoType} onChange={e => setPhotoType(e.target.value)}>
                    <option value="before">Before</option>
                    <option value="after">After</option>
                    <option value="issue">Issue</option>
                  </select>
                  <button onClick={() => fileRef.current?.click()} className="flex items-center gap-1.5 text-sm text-teal-600 font-medium hover:text-teal-700">
                    <ArrowUpTrayIcon className="w-4 h-4" /> Upload
                  </button>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                </div>
              </div>
              {booking.photos?.length > 0 ? (
                <div className="grid grid-cols-3 gap-2">
                  {booking.photos.map(p => (
                    <div key={p.id} className="relative aspect-square">
                      <img src={p.url} className="w-full h-full object-cover rounded-xl" alt={p.photo_type} />
                      <span className="absolute top-1.5 left-1.5 text-xs bg-black/50 text-white px-1.5 py-0.5 rounded-full capitalize">{p.photo_type}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-400">
                  <CameraIcon className="w-10 h-10 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No photos yet</p>
                </div>
              )}
            </div>

            {/* Review */}
            {isCustomer && booking.status === 'completed' && (
              <div className="card">
                <h2 className="font-display font-semibold text-lg mb-4">Leave a Review</h2>
                {showReview ? (
                  <div className="space-y-3">
                    <div className="flex gap-1">
                      {[1,2,3,4,5].map(i => (
                        <button key={i} onClick={() => setReviewRating(i)}>
                          <StarSolid className={`w-7 h-7 ${i <= reviewRating ? 'text-amber-400' : 'text-gray-200'}`} />
                        </button>
                      ))}
                    </div>
                    <textarea className="input-field resize-none" rows={3} placeholder="How was your experience?"
                              value={reviewComment} onChange={e => setReviewComment(e.target.value)} />
                    <div className="flex gap-2">
                      <button onClick={() => setShowReview(false)} className="btn-secondary text-sm py-2">Cancel</button>
                      <button onClick={submitReview} disabled={reviewLoading} className="btn-primary text-sm py-2">Submit Review</button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => setShowReview(true)} className="flex items-center gap-2 text-teal-600 font-medium text-sm hover:text-teal-700">
                    <StarIcon className="w-5 h-5" /> Rate this clean
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <div className="card">
              <p className="text-sm text-gray-500 mb-1">Total</p>
              <p className="font-display font-bold text-3xl text-teal-600">£{parseFloat(booking.total_price).toFixed(2)}</p>
              <p className="text-xs text-gray-400 mt-0.5">{booking.duration_hours} hours · {booking.payment_status}</p>
            </div>

            {booking.conversation_id && (
              <Link to={`/messages/${booking.conversation_id}`} className="card flex items-center gap-3 hover:shadow-md transition-shadow">
                <ChatBubbleLeftIcon className="w-6 h-6 text-teal-600" />
                <div>
                  <p className="font-medium text-sm">Chat</p>
                  <p className="text-xs text-gray-400">Message {isCustomer ? 'cleaner' : 'customer'}</p>
                </div>
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
