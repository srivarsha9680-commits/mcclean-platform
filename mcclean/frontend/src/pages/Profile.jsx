import { useState, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import Navbar from '../components/layout/Navbar'
import toast from 'react-hot-toast'
import { CameraIcon } from '@heroicons/react/24/outline'

export default function Profile() {
  const { user, updateUser, fetchMe } = useAuth()
  const [form, setForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    phone: user?.phone || '',
    language: user?.language || 'en',
    bio: user?.bio || '',
    hourly_rate: user?.hourly_rate || '',
    city: user?.city || '',
  })
  const [passForm, setPassForm] = useState({ current_password: '', new_password: '', confirm: '' })
  const [saving, setSaving] = useState(false)
  const [passSaving, setPassSaving] = useState(false)
  const avatarRef = useRef()

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }))
  const setPass = (k) => (e) => setPassForm(p => ({ ...p, [k]: e.target.value }))

  const saveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.put('/auth/me', form)
      await fetchMe()
      toast.success('Profile saved!')
    } catch { toast.error('Failed to save') } finally { setSaving(false) }
  }

  const changePassword = async (e) => {
    e.preventDefault()
    if (passForm.new_password !== passForm.confirm) { toast.error("Passwords don't match"); return }
    if (passForm.new_password.length < 8) { toast.error('Password must be at least 8 characters'); return }
    setPassSaving(true)
    try {
      await api.put('/auth/change-password', { current_password: passForm.current_password, new_password: passForm.new_password })
      toast.success('Password changed!')
      setPassForm({ current_password: '', new_password: '', confirm: '' })
    } catch (err) { toast.error(err.response?.data?.error || 'Failed') } finally { setPassSaving(false) }
  }

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const fd = new FormData()
    fd.append('avatar', file)
    try {
      const res = await api.post('/uploads/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      updateUser({ avatar_url: res.data.url })
      toast.success('Avatar updated!')
    } catch { toast.error('Upload failed') }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="font-display font-bold text-2xl text-gray-900 mb-6">Profile Settings</h1>

        {/* Avatar */}
        <div className="card mb-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              {user?.avatar_url
                ? <img src={user.avatar_url} className="w-20 h-20 rounded-2xl object-cover" alt="" />
                : <div className="w-20 h-20 rounded-2xl bg-teal-100 flex items-center justify-center">
                    <span className="text-teal-700 text-3xl font-bold">{user?.first_name?.[0]}</span>
                  </div>
              }
              <button onClick={() => avatarRef.current?.click()}
                      className="absolute -bottom-1 -right-1 w-7 h-7 bg-teal-600 rounded-full flex items-center justify-center hover:bg-teal-700 transition-colors shadow-md">
                <CameraIcon className="w-3.5 h-3.5 text-white" />
              </button>
              <input ref={avatarRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
            </div>
            <div>
              <p className="font-semibold text-gray-900">{user?.first_name} {user?.last_name}</p>
              <p className="text-sm text-gray-500 capitalize">{user?.role}</p>
              <p className="text-sm text-gray-400">{user?.email}</p>
            </div>
          </div>
        </div>

        {/* Profile form */}
        <form onSubmit={saveProfile} className="card mb-6 space-y-4">
          <h2 className="font-display font-semibold text-lg text-gray-900">Personal Information</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">First name</label>
              <input className="input-field" value={form.first_name} onChange={set('first_name')} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Last name</label>
              <input className="input-field" value={form.last_name} onChange={set('last_name')} required />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone</label>
            <input type="tel" className="input-field" value={form.phone} onChange={set('phone')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Language</label>
            <select className="input-field" value={form.language} onChange={set('language')}>
              <option value="en">English</option>
              <option value="fr">Français</option>
              <option value="es">Español</option>
              <option value="de">Deutsch</option>
              <option value="pt">Português</option>
              <option value="pl">Polski</option>
              <option value="ro">Română</option>
            </select>
          </div>

          {user?.role === 'cleaner' && (
            <>
              <hr className="border-gray-100" />
              <h3 className="font-semibold text-gray-800">Cleaner Profile</h3>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Bio</label>
                <textarea className="input-field resize-none" rows={3} value={form.bio} onChange={set('bio')}
                          placeholder="Tell customers about yourself..." />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Hourly Rate (£)</label>
                  <input type="number" min="10" max="200" step="0.5" className="input-field"
                         value={form.hourly_rate} onChange={set('hourly_rate')} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">City</label>
                  <input className="input-field" value={form.city} onChange={set('city')} placeholder="London" />
                </div>
              </div>
            </>
          )}

          <button type="submit" disabled={saving} className="btn-primary w-full">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        {/* Change password */}
        <form onSubmit={changePassword} className="card space-y-4">
          <h2 className="font-display font-semibold text-lg text-gray-900">Change Password</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Current password</label>
            <input type="password" className="input-field" value={passForm.current_password} onChange={setPass('current_password')} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">New password</label>
            <input type="password" className="input-field" value={passForm.new_password} onChange={setPass('new_password')} minLength={8} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm new password</label>
            <input type="password" className="input-field" value={passForm.confirm} onChange={setPass('confirm')} required />
          </div>
          <button type="submit" disabled={passSaving} className="btn-secondary w-full">
            {passSaving ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  )
}
