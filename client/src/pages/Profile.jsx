import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { getInitials, getAvatarColor } from '../utils/helpers';
import { User, Mail, Phone, Shield, Scale, Save } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    barNumber: user?.barNumber || '',
    specialization: user?.specialization || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/auth/profile', form);
      updateUser(data);
      toast.success('Profile updated successfully');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const roleConfig = {
    admin: { label: 'Administrator', icon: Shield, color: 'bg-indigo-100 text-indigo-700' },
    lawyer: { label: 'Attorney', icon: Scale, color: 'bg-emerald-100 text-emerald-700' },
    assistant: { label: 'Legal Assistant', icon: User, color: 'bg-amber-100 text-amber-700' },
  };
  const role = roleConfig[user?.role] || roleConfig.assistant;
  const RoleIcon = role.icon;

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">My Profile</h1>

      {/* Profile header */}
      <div className="card p-6">
        <div className="flex items-center gap-5">
          <div className={`w-20 h-20 rounded-full ${getAvatarColor(user?.name)} flex items-center justify-center flex-shrink-0`}>
            <span className="text-white text-2xl font-bold">{getInitials(user?.name)}</span>
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">{user?.name}</h2>
            <p className="text-slate-500 text-sm">{user?.email}</p>
            <div className={`inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-full text-sm font-medium ${role.color}`}>
              <RoleIcon size={14} />
              {role.label}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Form */}
      <div className="card p-6">
        <h3 className="font-semibold text-slate-700 mb-5 flex items-center gap-2">
          <User size={16} /> Edit Profile
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              className="input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                value={user?.email}
                disabled
                className="input pl-9 bg-slate-50 text-slate-500 cursor-not-allowed"
              />
            </div>
            <p className="text-xs text-slate-400 mt-1">Email cannot be changed</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Phone Number</label>
            <div className="relative">
              <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="tel"
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                className="input pl-9"
                placeholder="555-0100"
              />
            </div>
          </div>
          {(user?.role === 'lawyer' || user?.role === 'admin') && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Bar Number</label>
                <input
                  type="text"
                  value={form.barNumber}
                  onChange={e => setForm({ ...form, barNumber: e.target.value })}
                  className="input"
                  placeholder="BAR-001"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Specialization</label>
                <input
                  type="text"
                  value={form.specialization}
                  onChange={e => setForm({ ...form, specialization: e.target.value })}
                  className="input"
                  placeholder="Corporate Law"
                />
              </div>
            </>
          )}
          <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2 mt-2">
            <Save size={15} />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
