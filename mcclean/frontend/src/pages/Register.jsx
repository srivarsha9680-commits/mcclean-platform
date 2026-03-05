import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const [form, setForm] = useState({
    role: params.get('role') || 'customer',
    first_name: '', last_name: '', email: '', password: '', phone: ''
  })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password.length < 8) { toast.error('Password must be at least 8 characters'); return }
    setLoading(true)
    try {
      const user = await register(form)
      toast.success('Account created!')
      navigate(user.role === 'cleaner' ? '/cleaner/dashboard' : '/customer/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-white flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center gap-2 justify-center mb-8">
          <div className="w-9 h-9 bg-teal-600 rounded-xl flex items-center justify-center">
            <span className="text-white font-bold font-display">M</span>
          </div>
          <span className="font-display font-bold text-xl text-gray-900">McClean</span>
        </Link>

        <div className="card">
          <h1 className="font-display font-bold text-2xl text-gray-900 mb-1">Create your account</h1>
          <p className="text-gray-500 text-sm mb-6">Join the cleaning marketplace</p>

          {/* Role toggle */}
          <div className="flex rounded-xl bg-gray-100 p-1 mb-6">
            {['customer', 'cleaner'].map(r => (
              <button key={r} type="button" onClick={() => setForm(p => ({ ...p, role: r }))}
                      className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${form.role === r ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500'}`}>
                {r === 'customer' ? '🏠 I need cleaning' : '🧹 I clean homes'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">First name</label>
                <input className="input-field" placeholder="Jane" value={form.first_name} onChange={set('first_name')} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Last name</label>
                <input className="input-field" placeholder="Smith" value={form.last_name} onChange={set('last_name')} required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
              <input type="email" className="input-field" placeholder="you@example.com" value={form.email} onChange={set('email')} required autoComplete="email" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone (optional)</label>
              <input type="tel" className="input-field" placeholder="+44 7xxx xxxxxx" value={form.phone} onChange={set('phone')} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} className="input-field pr-11" placeholder="Min. 8 characters"
                       value={form.password} onChange={set('password')} required autoComplete="new-password" minLength={8} />
                <button type="button" onClick={() => setShowPass(!showPass)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeSlashIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Creating account...
                </span>
              ) : 'Create account'}
            </button>
          </form>

          <p className="text-center text-xs text-gray-400 mt-4">
            By signing up you agree to our{' '}
            <a href="#" className="text-teal-600 hover:underline">Terms</a> &{' '}
            <a href="#" className="text-teal-600 hover:underline">Privacy Policy</a>
          </p>
          <p className="text-center text-sm text-gray-500 mt-4">
            Already have an account?{' '}
            <Link to="/login" className="text-teal-600 font-medium hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
