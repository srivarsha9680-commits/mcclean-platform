import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  Bars3Icon, XMarkIcon, BellIcon, ChatBubbleLeftIcon,
  UserCircleIcon, ArrowRightOnRectangleIcon, HomeIcon
} from '@heroicons/react/24/outline'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [dropOpen, setDropOpen] = useState(false)

  const dashboardPath = user?.role === 'cleaner' ? '/cleaner/dashboard' : '/customer/dashboard'

  const handleLogout = () => { logout(); navigate('/') }

  return (
    <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-teal-600 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-sm font-display">M</span>
            </div>
            <span className="font-display font-bold text-lg text-gray-900">McClean</span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-6">
            <Link to="/cleaners" className="text-sm font-medium text-gray-600 hover:text-teal-600 transition-colors">Find Cleaners</Link>
            {!user && (
              <>
                <Link to="/register?role=cleaner" className="text-sm font-medium text-gray-600 hover:text-teal-600 transition-colors">Become a Cleaner</Link>
              </>
            )}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <Link to="/messages" className="relative p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-600">
                  <ChatBubbleLeftIcon className="w-5 h-5" />
                </Link>

                {/* User dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setDropOpen(!dropOpen)}
                    className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl hover:bg-gray-100 transition-colors"
                  >
                    {user.avatar_url
                      ? <img src={user.avatar_url} className="w-7 h-7 rounded-full object-cover" alt="" />
                      : <div className="w-7 h-7 rounded-full bg-teal-100 flex items-center justify-center">
                          <span className="text-teal-700 text-xs font-bold">{user.first_name?.[0]}</span>
                        </div>
                    }
                    <span className="text-sm font-medium text-gray-700 hidden sm:block">{user.first_name}</span>
                  </button>

                  {dropOpen && (
                    <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-lg border border-gray-100 py-2 z-50"
                         onMouseLeave={() => setDropOpen(false)}>
                      <Link to={dashboardPath} onClick={() => setDropOpen(false)}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50">
                        <HomeIcon className="w-4 h-4 text-gray-400" /> Dashboard
                      </Link>
                      <Link to="/profile" onClick={() => setDropOpen(false)}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50">
                        <UserCircleIcon className="w-4 h-4 text-gray-400" /> Profile
                      </Link>
                      <hr className="my-1 border-gray-100" />
                      <button onClick={handleLogout}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 w-full">
                        <ArrowRightOnRectangleIcon className="w-4 h-4" /> Sign out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="btn-ghost text-sm">Sign in</Link>
                <Link to="/register" className="btn-primary text-sm py-2 px-4">Get Started</Link>
              </div>
            )}

            {/* Mobile menu btn */}
            <button className="md:hidden p-2 rounded-xl hover:bg-gray-100" onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? <XMarkIcon className="w-5 h-5" /> : <Bars3Icon className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-4 space-y-2">
          <Link to="/cleaners" className="block py-2 text-gray-700 font-medium" onClick={() => setMenuOpen(false)}>Find Cleaners</Link>
          {user ? (
            <>
              <Link to={dashboardPath} className="block py-2 text-gray-700" onClick={() => setMenuOpen(false)}>Dashboard</Link>
              <Link to="/messages" className="block py-2 text-gray-700" onClick={() => setMenuOpen(false)}>Messages</Link>
              <Link to="/profile" className="block py-2 text-gray-700" onClick={() => setMenuOpen(false)}>Profile</Link>
              <button onClick={handleLogout} className="block py-2 text-red-600 font-medium w-full text-left">Sign out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="block py-2 text-gray-700" onClick={() => setMenuOpen(false)}>Sign in</Link>
              <Link to="/register" className="btn-primary text-sm block text-center mt-2" onClick={() => setMenuOpen(false)}>Get Started</Link>
            </>
          )}
        </div>
      )}
    </nav>
  )
}
