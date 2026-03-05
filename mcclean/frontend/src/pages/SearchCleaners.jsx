import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../utils/api'
import Navbar from '../components/layout/Navbar'
import { MagnifyingGlassIcon, StarIcon, ShieldCheckIcon, MapPinIcon, AdjustmentsHorizontalIcon } from '@heroicons/react/24/outline'
import { StarIcon as StarSolid } from '@heroicons/react/24/solid'

function CleanerCard({ cleaner }) {
  return (
    <Link to={`/cleaners/${cleaner.id}`} className="card hover:shadow-lg transition-all group block">
      <div className="flex items-start gap-4">
        {cleaner.avatar_url
          ? <img src={cleaner.avatar_url} className="w-16 h-16 rounded-2xl object-cover flex-shrink-0" alt="" />
          : <div className="w-16 h-16 rounded-2xl bg-teal-100 flex items-center justify-center flex-shrink-0">
              <span className="text-teal-700 text-2xl font-bold font-display">{cleaner.first_name?.[0]}</span>
            </div>
        }
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display font-semibold text-gray-900 group-hover:text-teal-600 transition-colors">
              {cleaner.first_name} {cleaner.last_name}
            </p>
            {cleaner.avg_rating > 0 && (
              <div className="flex items-center gap-1 flex-shrink-0">
                <StarSolid className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-semibold text-gray-900">{cleaner.avg_rating}</span>
                <span className="text-xs text-gray-400">({cleaner.total_reviews})</span>
              </div>
            )}
          </div>

          {cleaner.city && (
            <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
              <MapPinIcon className="w-3.5 h-3.5" /> {cleaner.city}
            </p>
          )}

          <p className="text-sm text-gray-600 mt-1.5 line-clamp-2">{cleaner.bio || 'Professional cleaner ready to help.'}</p>

          <div className="flex items-center gap-3 mt-3">
            {cleaner.is_insured && (
              <span className="flex items-center gap-1 text-xs text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
                <ShieldCheckIcon className="w-3 h-3" /> Insured
              </span>
            )}
            {cleaner.is_background_checked && (
              <span className="flex items-center gap-1 text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                ✓ Verified
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
        <div>
          {cleaner.services?.filter(Boolean).slice(0, 3).map(s => (
            <span key={s} className="inline-block text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full mr-1">{s}</span>
          ))}
        </div>
        <div className="text-right">
          <span className="font-bold text-teal-600">£{cleaner.hourly_rate || '25'}</span>
          <span className="text-gray-400 text-xs">/hr</span>
        </div>
      </div>
    </Link>
  )
}

export default function SearchCleaners() {
  const [params, setParams] = useSearchParams()
  const [cleaners, setCleaners] = useState([])
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [city, setCity] = useState(params.get('city') || '')
  const [serviceId, setServiceId] = useState('')
  const [sort, setSort] = useState('rating')

  useEffect(() => {
    api.get('/cleaners/services/all').then(r => setServices(r.data)).catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    const q = new URLSearchParams({ sort, ...(city && { city }), ...(serviceId && { service_id: serviceId }) })
    api.get(`/cleaners/search?${q}`).then(r => setCleaners(r.data.cleaners)).catch(() => setCleaners([])).finally(() => setLoading(false))
  }, [city, serviceId, sort])

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-8">

        {/* Search header */}
        <div className="mb-8">
          <h1 className="font-display font-bold text-3xl text-gray-900 mb-2">Find a Cleaner</h1>
          <p className="text-gray-500">Browse trusted, insured cleaning professionals near you</p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-6">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text" placeholder="City or area..."
              className="input-field pl-9 w-48"
              value={city} onChange={e => setCity(e.target.value)}
            />
          </div>

          <select className="input-field w-48" value={serviceId} onChange={e => setServiceId(e.target.value)}>
            <option value="">All Services</option>
            {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>

          <select className="input-field w-40" value={sort} onChange={e => setSort(e.target.value)}>
            <option value="rating">Top Rated</option>
            <option value="price">Lowest Price</option>
            <option value="jobs">Most Experienced</option>
          </select>
        </div>

        {/* Results */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <div key={i} className="card animate-pulse h-52 bg-gray-100" />)}
          </div>
        ) : cleaners.length === 0 ? (
          <div className="text-center py-16">
            <MagnifyingGlassIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="font-semibold text-gray-500">No cleaners found</p>
            <p className="text-gray-400 text-sm mt-1">Try adjusting your filters</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-gray-500 mb-4">{cleaners.length} cleaner{cleaners.length !== 1 ? 's' : ''} found</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {cleaners.map(c => <CleanerCard key={c.id} cleaner={c} />)}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
