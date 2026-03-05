import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../utils/api'
import Navbar from '../components/layout/Navbar'
import { useAuth } from '../context/AuthContext'
import { format } from 'date-fns'
import {
  StarIcon, ShieldCheckIcon, MapPinIcon, BriefcaseIcon,
  CheckBadgeIcon, CalendarIcon
} from '@heroicons/react/24/outline'
import { StarIcon as StarSolid } from '@heroicons/react/24/solid'

export default function CleanerProfile() {
  const { id } = useParams()
  const { user } = useAuth()
  const [cleaner, setCleaner] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get(`/cleaners/${id}`).then(r => setCleaner(r.data)).catch(() => {}).finally(() => setLoading(false))
  }, [id])

  if (loading) return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8 animate-pulse space-y-4">
        <div className="h-48 bg-gray-200 rounded-2xl" />
        <div className="h-32 bg-gray-200 rounded-2xl" />
      </div>
    </div>
  )

  if (!cleaner) return (
    <div className="min-h-screen bg-gray-50"><Navbar />
      <div className="text-center py-20"><p className="text-gray-500">Cleaner not found</p></div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">

        {/* Profile header */}
        <div className="card mb-6">
          <div className="flex flex-col sm:flex-row gap-6">
            <div className="flex-shrink-0">
              {cleaner.avatar_url
                ? <img src={cleaner.avatar_url} className="w-24 h-24 rounded-2xl object-cover" alt="" />
                : <div className="w-24 h-24 rounded-2xl bg-teal-100 flex items-center justify-center">
                    <span className="text-teal-700 text-4xl font-bold">{cleaner.first_name?.[0]}</span>
                  </div>
              }
            </div>
            <div className="flex-1">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <h1 className="font-display font-bold text-2xl text-gray-900">
                    {cleaner.first_name} {cleaner.last_name}
                  </h1>
                  {cleaner.city && (
                    <p className="text-gray-500 flex items-center gap-1 mt-1">
                      <MapPinIcon className="w-4 h-4" /> {cleaner.city}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2 mt-2">
                    {cleaner.is_insured && (
                      <span className="flex items-center gap-1 text-sm text-teal-700 bg-teal-50 px-3 py-1 rounded-full border border-teal-200">
                        <ShieldCheckIcon className="w-4 h-4" /> Insured
                      </span>
                    )}
                    {cleaner.is_background_checked && (
                      <span className="flex items-center gap-1 text-sm text-blue-700 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                        <CheckBadgeIcon className="w-4 h-4" /> Background Checked
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-display font-bold text-3xl text-teal-600">£{cleaner.hourly_rate || '25'}</p>
                  <p className="text-sm text-gray-400">per hour</p>
                  {user?.role === 'customer' && (
                    <Link to={`/book/${cleaner.id}`} className="btn-primary mt-3 text-sm inline-block">
                      Book Now
                    </Link>
                  )}
                </div>
              </div>

              {cleaner.avg_rating > 0 && (
                <div className="flex items-center gap-2 mt-3">
                  <div className="flex gap-0.5">
                    {[1,2,3,4,5].map(i => (
                      <StarSolid key={i} className={`w-4 h-4 ${i <= Math.round(cleaner.avg_rating) ? 'text-amber-400' : 'text-gray-200'}`} />
                    ))}
                  </div>
                  <span className="font-semibold text-gray-900">{cleaner.avg_rating}</span>
                  <span className="text-sm text-gray-400">({cleaner.total_reviews} reviews)</span>
                  <span className="text-sm text-gray-400 ml-2">·</span>
                  <BriefcaseIcon className="w-4 h-4 text-gray-400 ml-2" />
                  <span className="text-sm text-gray-400">{cleaner.total_jobs} jobs</span>
                </div>
              )}
            </div>
          </div>

          {cleaner.bio && (
            <p className="text-gray-600 mt-4 pt-4 border-t border-gray-100 leading-relaxed">{cleaner.bio}</p>
          )}
        </div>

        <div className="grid sm:grid-cols-3 gap-6">
          {/* Services */}
          <div className="sm:col-span-2">
            <div className="card mb-6">
              <h2 className="font-display font-semibold text-lg text-gray-900 mb-4">Services Offered</h2>
              {cleaner.services?.length > 0 ? (
                <div className="space-y-3">
                  {cleaner.services.map(s => (
                    <div key={s.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                      <span className="text-gray-700 font-medium">{s.name}</span>
                      <span className="font-bold text-teal-600">£{s.rate}/hr</span>
                    </div>
                  ))}
                </div>
              ) : <p className="text-gray-400 text-sm">Contact for service rates</p>}

              {user?.role === 'customer' && (
                <Link to={`/book/${cleaner.id}`} className="btn-primary w-full text-center mt-4 block">
                  Book {cleaner.first_name}
                </Link>
              )}
            </div>

            {/* Reviews */}
            <div className="card">
              <h2 className="font-display font-semibold text-lg text-gray-900 mb-4">
                Reviews ({cleaner.total_reviews})
              </h2>
              {cleaner.reviews?.length > 0 ? (
                <div className="space-y-4">
                  {cleaner.reviews.map((r, i) => (
                    <div key={i} className="pb-4 border-b border-gray-100 last:border-0">
                      <div className="flex items-center gap-3 mb-2">
                        {r.avatar_url
                          ? <img src={r.avatar_url} className="w-8 h-8 rounded-full object-cover" alt="" />
                          : <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                              <span className="text-xs font-bold text-gray-500">{r.first_name?.[0]}</span>
                            </div>
                        }
                        <div>
                          <p className="font-medium text-sm text-gray-900">{r.first_name} {r.last_name?.[0]}.</p>
                          <p className="text-xs text-gray-400">{format(new Date(r.created_at), 'MMM d, yyyy')}</p>
                        </div>
                        <div className="ml-auto flex gap-0.5">
                          {[1,2,3,4,5].map(i => (
                            <StarSolid key={i} className={`w-3.5 h-3.5 ${i <= r.rating ? 'text-amber-400' : 'text-gray-200'}`} />
                          ))}
                        </div>
                      </div>
                      {r.comment && <p className="text-sm text-gray-600">{r.comment}</p>}
                    </div>
                  ))}
                </div>
              ) : <p className="text-gray-400 text-sm">No reviews yet — be the first to book!</p>}
            </div>
          </div>

          {/* Sidebar */}
          <div>
            <div className="card mb-4">
              <h3 className="font-semibold text-gray-900 mb-3">About</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Member since</span>
                  <span className="text-gray-700">{format(new Date(cleaner.member_since), 'MMM yyyy')}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Service radius</span>
                  <span className="text-gray-700">{cleaner.service_radius_km || 20}km</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Availability</span>
                  <span className={cleaner.is_available ? 'text-emerald-600 font-medium' : 'text-gray-400'}>
                    {cleaner.is_available ? '● Available' : '○ Busy'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
