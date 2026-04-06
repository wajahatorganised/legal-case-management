import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { getInitials, getAvatarColor, formatDate, getStatusColor, getPriorityColor, getCaseTypeLabel } from '../utils/helpers';
import { PageLoader } from '../components/Spinner';
import { ArrowLeft, Mail, Phone, MapPin, Briefcase, Edit, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ClientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState(null);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get(`/clients/${id}`).then(r => {
      setClient(r.data.client);
      setCases(r.data.cases);
      setForm(r.data.client);
    }).catch(() => toast.error('Client not found'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put(`/clients/${id}`, form);
      setClient(data);
      setEditMode(false);
      toast.success('Client updated');
    } catch { toast.error('Update failed'); }
    finally { setSaving(false); }
  };

  if (loading) return <PageLoader />;
  if (!client) return <div className="p-6 text-slate-500">Client not found</div>;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/clients')} className="p-2 hover:bg-slate-100 rounded-lg">
          <ArrowLeft size={18} className="text-slate-600" />
        </button>
        <h1 className="text-2xl font-bold text-slate-800">Client Profile</h1>
        <button onClick={() => setEditMode(!editMode)} className="ml-auto btn-secondary flex items-center gap-2">
          <Edit size={15} /> {editMode ? 'Cancel Edit' : 'Edit'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="card p-6">
          <div className="text-center mb-5">
            <div className={`w-20 h-20 rounded-full ${getAvatarColor(client.name)} flex items-center justify-center mx-auto mb-3`}>
              <span className="text-white text-2xl font-bold">{getInitials(client.name)}</span>
            </div>
            <h2 className="text-xl font-bold text-slate-800">{client.name}</h2>
            {client.occupation && <p className="text-slate-500 text-sm mt-1">{client.occupation}</p>}
          </div>

          {!editMode ? (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3 text-slate-600">
                <Mail size={15} className="text-slate-400" />
                <span className="truncate">{client.email}</span>
              </div>
              {client.phone && (
                <div className="flex items-center gap-3 text-slate-600">
                  <Phone size={15} className="text-slate-400" />
                  {client.phone}
                </div>
              )}
              {client.address?.city && (
                <div className="flex items-center gap-3 text-slate-600">
                  <MapPin size={15} className="text-slate-400" />
                  {[client.address.street, client.address.city, client.address.state].filter(Boolean).join(', ')}
                </div>
              )}
              {client.notes && (
                <div className="pt-3 border-t border-slate-100">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Notes</p>
                  <p className="text-slate-600 text-sm leading-relaxed">{client.notes}</p>
                </div>
              )}
              <div className="pt-3 border-t border-slate-100 text-xs text-slate-400">
                <Calendar size={12} className="inline mr-1" />
                Client since {formatDate(client.createdAt)}
              </div>
            </div>
          ) : (
            <form onSubmit={handleUpdate} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Name</label>
                <input className="input text-sm py-1.5" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
                <input type="email" className="input text-sm py-1.5" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Phone</label>
                <input className="input text-sm py-1.5" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Occupation</label>
                <input className="input text-sm py-1.5" value={form.occupation || ''} onChange={e => setForm({ ...form, occupation: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">City</label>
                <input className="input text-sm py-1.5" value={form.address?.city || ''} onChange={e => setForm({ ...form, address: { ...form.address, city: e.target.value } })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Notes</label>
                <textarea rows={3} className="input text-sm py-1.5 resize-none" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
              <button type="submit" disabled={saving} className="btn-primary w-full py-1.5 text-sm">
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          )}
        </div>

        {/* Cases */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-700 flex items-center gap-2">
              <Briefcase size={16} /> Cases ({cases.length})
            </h3>
            <button onClick={() => navigate('/cases/new')} className="text-sm text-indigo-600 hover:underline">
              + New Case
            </button>
          </div>
          {cases.length === 0 ? (
            <div className="card text-center py-12">
              <Briefcase size={32} className="text-slate-200 mx-auto mb-2" />
              <p className="text-slate-500 text-sm">No cases for this client yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {cases.map(c => (
                <div
                  key={c._id}
                  onClick={() => navigate(`/cases/${c._id}`)}
                  className="card p-5 cursor-pointer hover:shadow-md transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-800">{c.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{c.caseNumber}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={getStatusColor(c.status)}>
                        {c.status === 'on_hold' ? 'On Hold' : c.status.charAt(0).toUpperCase() + c.status.slice(1)}
                      </span>
                      <span className={getPriorityColor(c.priority)}>
                        {c.priority.charAt(0).toUpperCase() + c.priority.slice(1)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                    <span>{getCaseTypeLabel(c.type)}</span>
                    <span>·</span>
                    <span>{formatDate(c.createdAt)}</span>
                    {c.assignedLawyer && <><span>·</span><span>{c.assignedLawyer.name}</span></>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
