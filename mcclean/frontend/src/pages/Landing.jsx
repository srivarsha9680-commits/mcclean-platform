import { Link } from 'react-router-dom'
import Navbar from '../components/layout/Navbar'
import {
  BoltIcon, CalendarDaysIcon, MapPinIcon, CameraIcon,
  ChatBubbleLeftRightIcon, GlobeAltIcon, BriefcaseIcon,
  CurrencyDollarIcon, ShieldCheckIcon, StarIcon, UsersIcon,
  HomeModernIcon, BuildingOfficeIcon, SparklesIcon
} from '@heroicons/react/24/outline'
import { StarIcon as StarSolid } from '@heroicons/react/24/solid'

const customerFeatures = [
  { icon: BoltIcon, title: 'Book in 30 Seconds', desc: 'Find and book trusted cleaners instantly' },
  { icon: CalendarDaysIcon, title: 'Auto-Scheduling', desc: 'Sync calendars, automate recurring bookings' },
  { icon: MapPinIcon, title: 'Real-Time Tracking', desc: "Track your cleaner's arrival live" },
  { icon: CameraIcon, title: 'Photo Verification', desc: 'Before & after photos of every clean' },
  { icon: ChatBubbleLeftRightIcon, title: 'In-App Messaging', desc: 'Communicate directly with cleaners' },
  { icon: GlobeAltIcon, title: 'Auto-Translation', desc: 'Multi-language support built-in' },
]

const cleanerFeatures = [
  { icon: BriefcaseIcon, title: 'Flexible Work', desc: 'Choose your own hours and clients' },
  { icon: CurrencyDollarIcon, title: 'Competitive Pay', desc: 'Keep more of what you earn' },
  { icon: CalendarDaysIcon, title: 'Smart Scheduling', desc: 'AI-powered job matching nearby' },
  { icon: ShieldCheckIcon, title: 'Insurance Coverage', desc: 'Work with peace of mind' },
  { icon: StarIcon, title: 'Build Your Reputation', desc: 'Ratings & reviews grow your business' },
  { icon: UsersIcon, title: 'Growing Marketplace', desc: 'Access thousands of customers' },
]

const services = [
  { icon: HomeModernIcon, label: 'Home Cleaning', slug: 'home-cleaning' },
  { icon: BuildingOfficeIcon, label: 'Office Cleaning', slug: 'office-cleaning' },
  { icon: BoltIcon, label: 'Airbnb Turnover', slug: 'airbnb-turnover' },
  { icon: SparklesIcon, label: 'Deep Cleaning', slug: 'deep-cleaning' },
  { icon: BriefcaseIcon, label: 'Move In/Out', slug: 'move-in-out' },
]

const testimonials = [
  { name: 'Sarah M.', city: 'London', rating: 5, text: 'Booked in under a minute. The cleaner was professional and left my flat spotless.' },
  { name: 'James T.', city: 'Manchester', rating: 5, text: 'As a cleaner, McClean has doubled my client base in just two months.' },
  { name: 'Priya K.', city: 'Birmingham', rating: 5, text: 'The photo verification feature gives me so much peace of mind.' },
]

function FeatureCard({ icon: Icon, title, desc, color = 'teal' }) {
  return (
    <div className="flex items-start gap-4 p-5 bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
      <div className={`w-12 h-12 rounded-2xl bg-teal-600 flex items-center justify-center flex-shrink-0`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div>
        <h3 className="font-display font-semibold text-gray-900 text-base">{title}</h3>
        <p className="text-gray-500 text-sm mt-0.5">{desc}</p>
      </div>
    </div>
  )
}

export default function Landing() {
  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Hero */}
      <section className="bg-gradient-to-br from-teal-50 via-white to-emerald-50 pt-20 pb-24 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-teal-100 text-teal-700 text-sm font-medium px-4 py-1.5 rounded-full mb-6">
            <span className="w-2 h-2 bg-teal-500 rounded-full animate-pulse" />
            Now live in your city
          </div>
          <h1 className="font-display font-extrabold text-5xl sm:text-6xl text-gray-900 leading-tight mb-6">
            The Cleaning Marketplace{' '}
            <span className="text-teal-600">You've Been Waiting For</span>
          </h1>
          <p className="text-xl text-gray-500 max-w-2xl mx-auto mb-10 leading-relaxed">
            McClean connects customers with trusted, insured professional cleaners.
            Whether you need a clean or want to grow your cleaning business — we're building it for you.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register?role=customer" className="btn-primary text-base py-3.5 px-8">
              Book a Cleaner
            </Link>
            <Link to="/register?role=cleaner" className="btn-secondary text-base py-3.5 px-8">
              Become a Cleaner
            </Link>
          </div>

          {/* Trust badges */}
          <div className="flex flex-wrap justify-center gap-6 mt-12 text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <ShieldCheckIcon className="w-5 h-5 text-teal-500" />
              <span>Insured Cleaners</span>
            </div>
            <div className="flex items-center gap-2">
              <StarSolid className="w-5 h-5 text-amber-400" />
              <span>Verified Reviews</span>
            </div>
            <div className="flex items-center gap-2">
              <UsersIcon className="w-5 h-5 text-teal-500" />
              <span>Background Checked</span>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="py-20 px-4 bg-teal-50/50">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-display font-bold text-3xl text-center text-gray-900 mb-3">Services Available</h2>
          <p className="text-center text-gray-500 mb-10">Whatever you need cleaned, we've got a pro for it</p>
          <div className="flex flex-wrap justify-center gap-4">
            {services.map(({ icon: Icon, label, slug }) => (
              <Link
                key={slug}
                to={`/cleaners?service=${slug}`}
                className="flex items-center gap-3 bg-white border border-gray-200 rounded-2xl px-6 py-4 font-semibold text-gray-800 hover:border-teal-400 hover:text-teal-700 hover:shadow-md transition-all active:scale-95"
              >
                <Icon className="w-6 h-6 text-teal-500" />
                {label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* For Customers */}
      <section className="py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-teal-600 font-semibold text-sm uppercase tracking-wider">Customers</span>
            <h2 className="font-display font-bold text-3xl text-gray-900 mt-2">Everything you need to book with confidence</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {customerFeatures.map((f) => <FeatureCard key={f.title} {...f} />)}
          </div>
        </div>
      </section>

      {/* For Cleaners */}
      <section className="py-20 px-4 bg-gray-950">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-teal-400 font-semibold text-sm uppercase tracking-wider">Cleaners</span>
            <h2 className="font-display font-bold text-3xl text-white mt-2">Build your business on McClean</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {cleanerFeatures.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-4 p-5 bg-gray-900 rounded-2xl border border-gray-800">
                <div className="w-12 h-12 rounded-2xl bg-teal-600 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-white">{title}</h3>
                  <p className="text-gray-400 text-sm mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="text-center mt-10">
            <Link to="/register?role=cleaner" className="inline-block bg-teal-600 text-white font-semibold px-8 py-3.5 rounded-2xl hover:bg-teal-500 transition-colors">
              Start Earning Today
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-display font-bold text-3xl text-center text-gray-900 mb-12">Loved by cleaners & customers</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div key={t.name} className="card">
                <div className="flex gap-0.5 mb-3">
                  {[...Array(t.rating)].map((_, i) => <StarSolid key={i} className="w-4 h-4 text-amber-400" />)}
                </div>
                <p className="text-gray-700 text-sm leading-relaxed mb-4">"{t.text}"</p>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center">
                    <span className="text-teal-700 text-xs font-bold">{t.name[0]}</span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.city}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-teal-600">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="font-display font-extrabold text-4xl text-white mb-4">Ready to get started?</h2>
          <p className="text-teal-100 text-lg mb-8">Join thousands of happy customers and cleaners on McClean.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="bg-white text-teal-700 font-semibold px-8 py-3.5 rounded-2xl hover:bg-teal-50 transition-colors">
              Create Free Account
            </Link>
            <Link to="/cleaners" className="border-2 border-white/40 text-white font-semibold px-8 py-3.5 rounded-2xl hover:border-white/80 transition-colors">
              Browse Cleaners
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-950 py-12 px-4 text-gray-400 text-sm">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 bg-teal-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xs">M</span>
              </div>
              <span className="text-white font-display font-bold">McClean</span>
            </div>
            <p className="text-gray-500 max-w-xs">The cleaning marketplace you've been waiting for.</p>
          </div>
          <div className="flex gap-12">
            <div>
              <p className="text-white font-semibold mb-3">Platform</p>
              <ul className="space-y-2">
                <li><Link to="/cleaners" className="hover:text-white transition-colors">Find Cleaners</Link></li>
                <li><Link to="/register?role=cleaner" className="hover:text-white transition-colors">For Cleaners</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-white font-semibold mb-3">Company</p>
              <ul className="space-y-2">
                <li><a href="#" className="hover:text-white transition-colors">About</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Privacy</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Terms</a></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="max-w-5xl mx-auto mt-8 pt-6 border-t border-gray-800 text-center text-gray-600">
          © {new Date().getFullYear()} McClean. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
