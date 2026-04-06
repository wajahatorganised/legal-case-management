import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { getInitials, getAvatarColor, formatDate } from '../utils/helpers';
import { PageLoader } from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import { Users, Plus, Search, Mail, Phone, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Clients() {
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [lawyers, setLawyers] = useState([]);
  const [form, setForm] = useState({
    name: '', email: '', phone: '', occupation: '', notes: '',
    address: { street: '', city: '', state: '', zip: '' },
    assignedLawyer: '',
  });
  const [saving, setSaving] = useState(false);

  const fetchClients = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/clients', { params: { search, limit: 30 } });
      setClients(data.clients);
      setTotal(data.total);
    } catch { console.error('Failed to fetch clients'); }
    finally { setLoading(false); }
  }, [search]);

  useEffect(() => { fetchClients(); }, [fetchClients]);
  useEffect(() => { api.get('/users/lawyers').then(r => setLawyers(r.data)); }, []);

  const setAddr = (field) => (e) => setForm(f => ({ ...f, address: { ...f.address, [field]: e.target.value } }));

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post('/clients', form);
      setClients(prev => [data, ...prev]);
      setTotal(prev => prev + 1);
      setModal(false);
      setForm({ name: '', email: '', phone: '', occupation: '', notes: '', address: { street: '', city: '', state: '', zip: '' }, assignedLawyer: '' });
      toast.success('Client created');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create client');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Clients</h1>
          <p className="text-slate-500 text-sm mt-0.5">{total} total clients</p>
        </div>
        <button onClick={() => setModal(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Add Client
        </button>
      </div>

      <div className="relative max-w-md">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search clients by name or email..."
          className="input pl-9 py-2 text-sm"
        />
      </div>

      {loading ? (
        <PageLoader />
      ) : clients.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No clients found"
          description="Add your first client to get started."
          action={<button onClick={() => setModal(true)} className="btn-primary">Add Client</button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {clients.map(client => (
            <div
              key={client._id}
              onClick={() => navigate(`/clients/${client._id}`)}
              className="card p-5 cursor-pointer hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-3 mb-4">
                <div className={`w-11 h-11 rounded-full ${getAvatarColor(client.name)} flex items-center justify-center flex-shrink-0`}>
                  <span className="text-white font-semibold text-sm">{getInitials(client.name)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-800 truncate">{client.name}</h3>
                  {client.occupation && <p className="text-xs text-slate-500">{client.occupation}</p>}
                </div>
              </div>
              <div className="space-y-1.5 text-sm">
                <div className="flex items-center gap-2 text-slate-600">
                  <Mail size={13} className="text-slate-400 flex-shrink-0" />
                  <span className="truncate">{client.email}</span>
                </div>
                {client.phone && (
                  <div className="flex items-center gap-2 text-slate-600">
                    <Phone size={13} className="text-slate-400" />
                    {client.phone}
                  </div>
                )}
                {client.address?.city && (
                  <div className="flex items-center gap-2 text-slate-600">
                    <MapPin size={13} className="text-slate-400" />
                    {[client.address.city, client.address.state].filter(Boolean).join(', ')}
                  </div>
                )}
              </div>
              <div className="mt-3 pt-3 border-t border-slate-50">
                <p className="text-xs text-slate-400">Added {formatDate(client.createdAt)}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modal} onClose={() => setModal(false)} title="Add New Client" size="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name *</label>
              <input required type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="input" placeholder="John Smith" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email *</label>
              <input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Phone</label>
              <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Occupation</label>
              <input type="text" value={form.occupation} onChange={e => setForm({ ...form, occupation: e.target.value })} className="input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Assigned Lawyer</label>
              <select value={form.assignedLawyer} onChange={e => setForm({ ...form, assignedLawyer: e.target.value })} className="input">
                <option value="">Select lawyer...</option>
                {lawyers.map(l => <option key={l._id} value={l._id}>{l.name}</option>)}
              </select>
            </div>
            <div className="col-span-2 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">City</label>
                <input type="text" value={form.address.city} onChange={setAddr('city')} className="input" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">State</label>
                <input type="text" value={form.address.state} onChange={setAddr('state')} className="input" />
              </div>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes</label>
              <textarea rows={3} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="input resize-none" />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">{saving ? 'Creating...' : 'Create Client'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
