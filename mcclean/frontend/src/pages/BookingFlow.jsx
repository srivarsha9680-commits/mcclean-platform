import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../utils/api'
import Navbar from '../components/layout/Navbar'
import toast from 'react-hot-toast'
import { CalendarIcon, ClockIcon, MapPinIcon, CheckCircleIcon } from '@heroicons/react/24/outline'

const STEPS = ['Service', 'Details', 'Confirm']

export default function BookingFlow() {
  const { cleanerId } = useParams()
  const navigate = useNavigate()
  const [cleaner, setCleaner] = useState(null)
  const [services, setServices] = useState([])
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    service_id: '', scheduled_at: '', duration_hours: 2,
    address: '', city: '', notes: ''
  })

  useEffect(() => {
    api.get(`/cleaners/${cleanerId}`).then(r => {
      setCleaner(r.data)
      setServices(r.data.services || [])
    }).catch(() => toast.error('Cleaner not found'))
  }, [cleanerId])

  const selectedService = services.find(s => s.id === form.service_id)
  const totalPrice = selectedService ? (parseFloat(selectedService.rate || 25) * form.duration_hours).toFixed(2) : '0.00'

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }))

  const handleSubmit = async () => {
    setLoading(true)
    try {
      const booking = await api.post('/bookings', { ...form, cleaner_id: cleanerId })
      toast.success('Booking requested!')
      navigate(`/bookings/${booking.data.id}`)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create booking')
    } finally { setLoading(false) }
  }

  if (!cleaner) return (
    <div className="min-h-screen bg-gray-50"><Navbar />
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="font-display font-bold text-2xl text-gray-900">Book {cleaner.first_name}</h1>

          {/* Steps indicator */}
          <div className="flex items-center gap-2 mt-4">
            {STEPS.map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  i < step ? 'bg-teal-600 text-white' : i === step ? 'bg-teal-600 text-white' : 'bg-gray-200 text-gray-400'
                }`}>
                  {i < step ? <CheckCircleIcon className="w-4 h-4" /> : i + 1}
                </div>
                <span className={`text-sm ${i === step ? 'text-gray-900 font-medium' : 'text-gray-400'}`}>{s}</span>
                {i < STEPS.length - 1 && <div className="w-8 h-0.5 bg-gray-200" />}
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          {/* Step 0: Service selection */}
          {step === 0 && (
            <div>
              <h2 className="font-display font-semibold text-lg mb-4">Choose a service</h2>
              <div className="space-y-3">
                {services.map(s => (
                  <button key={s.id} type="button"
                          onClick={() => setForm(p => ({ ...p, service_id: s.id }))}
                          className={`w-full flex items-center justify-between p-4 rounded-xl border-2 text-left transition-all ${
                            form.service_id === s.id ? 'border-teal-500 bg-teal-50' : 'border-gray-200 hover:border-gray-300'
                          }`}>
                    <span className="font-medium text-gray-900">{s.name}</span>
                    <span className="font-bold text-teal-600">£{s.rate}/hr</span>
                  </button>
                ))}
              </div>
              <button onClick={() => setStep(1)} disabled={!form.service_id}
                      className="btn-primary w-full mt-6">Continue</button>
            </div>
          )}

          {/* Step 1: Details */}
          {step === 1 && (
            <div>
              <h2 className="font-display font-semibold text-lg mb-4">Booking details</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    <CalendarIcon className="w-4 h-4 inline mr-1" /> Date & Time
                  </label>
                  <input type="datetime-local" className="input-field"
                         value={form.scheduled_at} onChange={set('scheduled_at')}
                         min={new Date(Date.now() + 3600000).toISOString().slice(0,16)} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    <ClockIcon className="w-4 h-4 inline mr-1" /> Duration
                  </label>
                  <select className="input-field" value={form.duration_hours} onChange={set('duration_hours')}>
                    {[1,1.5,2,2.5,3,4,5,6,8].map(h => (
                      <option key={h} value={h}>{h} hour{h !== 1 ? 's' : ''}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    <MapPinIcon className="w-4 h-4 inline mr-1" /> Full Address
                  </label>
                  <input type="text" className="input-field" placeholder="123 Main Street, Flat 2"
                         value={form.address} onChange={set('address')} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">City</label>
                  <input type="text" className="input-field" placeholder="London"
                         value={form.city} onChange={set('city')} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Special instructions (optional)</label>
                  <textarea className="input-field resize-none" rows={3} placeholder="Access codes, pets, areas to focus on..."
                            value={form.notes} onChange={set('notes')} />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setStep(0)} className="btn-secondary flex-1">Back</button>
                <button onClick={() => setStep(2)}
                        disabled={!form.scheduled_at || !form.address}
                        className="btn-primary flex-1">Review Booking</button>
              </div>
            </div>
          )}

          {/* Step 2: Confirm */}
          {step === 2 && (
            <div>
              <h2 className="font-display font-semibold text-lg mb-4">Confirm your booking</h2>
              <div className="bg-gray-50 rounded-xl p-4 space-y-3 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Cleaner</span>
                  <span className="font-medium">{cleaner.first_name} {cleaner.last_name}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Service</span>
                  <span className="font-medium">{selectedService?.name}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Date & Time</span>
                  <span className="font-medium">{form.scheduled_at ? new Date(form.scheduled_at).toLocaleString() : '-'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Duration</span>
                  <span className="font-medium">{form.duration_hours} hours</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Address</span>
                  <span className="font-medium text-right max-w-[200px]">{form.address}</span>
                </div>
                <hr className="border-gray-200" />
                <div className="flex justify-between font-bold">
                  <span>Total</span>
                  <span className="text-teal-600 text-lg">£{totalPrice}</span>
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(1)} className="btn-secondary flex-1">Back</button>
                <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1">
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Requesting...
                    </span>
                  ) : 'Confirm Booking'}
                </button>
              </div>
              <p className="text-xs text-gray-400 text-center mt-3">
                The cleaner will confirm your booking. Payment collected after service.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
