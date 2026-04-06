import { useState, useEffect } from 'react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { getInitials, getAvatarColor, formatDate } from '../utils/helpers';
import { PageLoader } from '../components/Spinner';
import Modal from '../components/Modal';
import { Users, Plus, Trash2, Shield, Scale, User } from 'lucide-react';
import toast from 'react-hot-toast';

const ROLE_ICONS = { admin: Shield, lawyer: Scale, assistant: User };
const ROLE_COLORS = { admin: 'bg-indigo-50 text-indigo-700', lawyer: 'bg-emerald-50 text-emerald-700', assistant: 'bg-amber-50 text-amber-700' };

export default function Team() {
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: 'password123', role: 'lawyer', phone: '', barNumber: '', specialization: '' });
  const [saving, setSaving] = useState(false);

  const fetchTeam = () => {
    api.get('/users').then(r => setMembers(r.data)).catch(console.error).finally(() => setLoading(false));
  };
  useEffect(fetchTeam, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/auth/register', form);
      toast.success('Team member added');
      setModal(false);
      setForm({ name: '', email: '', password: 'password123', role: 'lawyer', phone: '', barNumber: '', specialization: '' });
      fetchTeam();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add member');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Remove ${name} from the team?`)) return;
    try {
      await api.delete(`/users/${id}`);
      setMembers(prev => prev.filter(m => m._id !== id));
      toast.success('Member removed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove member');
    }
  };

  const handleRoleChange = async (id, role) => {
    try {
      await api.put(`/users/${id}`, { role });
      setMembers(prev => prev.map(m => m._id === id ? { ...m, role } : m));
      toast.success('Role updated');
    } catch { toast.error('Failed to update role'); }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Team & Settings</h1>
          <p className="text-slate-500 text-sm mt-0.5">{members.length} team members</p>
        </div>
        <button onClick={() => setModal(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Add Member
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-2">
        {['admin', 'lawyer', 'assistant'].map(role => {
          const count = members.filter(m => m.role === role).length;
          const Icon = ROLE_ICONS[role];
          return (
            <div key={role} className="card p-4">
              <div className={`w-9 h-9 rounded-xl ${ROLE_COLORS[role]} flex items-center justify-center mb-2`}>
                <Icon size={18} />
              </div>
              <p className="text-2xl font-bold text-slate-800">{count}</p>
              <p className="text-sm text-slate-500 capitalize">{role}s</p>
            </div>
          );
        })}
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 bg-slate-50">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Team Members</p>
        </div>
        <div className="divide-y divide-slate-50">
          {members.map(member => {
            const Icon = ROLE_ICONS[member.role] || User;
            return (
              <div key={member._id} className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50 transition-colors">
                <div className={`w-10 h-10 rounded-full ${getAvatarColor(member.name)} flex items-center justify-center flex-shrink-0`}>
                  <span className="text-white text-sm font-semibold">{getInitials(member.name)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-800">{member.name}</p>
                    {member._id === user._id && <span className="text-xs bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded">You</span>}
                  </div>
                  <p className="text-xs text-slate-500">{member.email}</p>
                  {member.barNumber && <p className="text-xs text-slate-400">Bar: {member.barNumber}</p>}
                </div>
                <div className="flex items-center gap-3">
                  {member.specialization && (
                    <span className="text-xs text-slate-500 hidden lg:block">{member.specialization}</span>
                  )}
                  <select
                    value={member.role}
                    onChange={e => handleRoleChange(member._id, e.target.value)}
                    disabled={member._id === user._id}
                    className={`text-xs font-medium px-2.5 py-1.5 rounded-lg border-0 ${ROLE_COLORS[member.role]} cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed`}
                  >
                    <option value="admin">Admin</option>
                    <option value="lawyer">Lawyer</option>
                    <option value="assistant">Assistant</option>
                  </select>
                  {member._id !== user._id && (
                    <button
                      onClick={() => handleDelete(member._id, member.name)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Modal isOpen={modal} onClose={() => setModal(false)} title="Add Team Member">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name *</label>
              <input required type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="input" placeholder="Jane Smith" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email *</label>
              <input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Role</label>
              <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className="input">
                <option value="lawyer">Lawyer</option>
                <option value="assistant">Assistant</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Phone</label>
              <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="input" />
            </div>
            {(form.role === 'lawyer' || form.role === 'admin') && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Bar Number</label>
                  <input value={form.barNumber} onChange={e => setForm({ ...form, barNumber: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Specialization</label>
                  <input value={form.specialization} onChange={e => setForm({ ...form, specialization: e.target.value })} className="input" />
                </div>
              </>
            )}
          </div>
          <p className="text-xs text-slate-500">Default password: <code className="bg-slate-100 px-1.5 py-0.5 rounded">password123</code> (user should change it)</p>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">{saving ? 'Adding...' : 'Add Member'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
