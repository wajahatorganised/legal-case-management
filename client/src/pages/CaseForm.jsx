import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../utils/api';
import { getCaseTypeLabel } from '../utils/helpers';
import { PageLoader } from '../components/Spinner';
import { ArrowLeft, Save } from 'lucide-react';
import toast from 'react-hot-toast';

export default function CaseForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const [form, setForm] = useState({
    title: '', description: '', status: 'pending', priority: 'medium',
    type: 'civil', client: '', assignedLawyer: '', assistants: [],
    opposingCounsel: '', judge: '', court: '', filingDate: '',
  });
  const [clients, setClients] = useState([]);
  const [lawyers, setLawyers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        const [clientRes, lawyerRes] = await Promise.all([
          api.get('/clients', { params: { limit: 100 } }),
          api.get('/users/lawyers'),
        ]);
        setClients(clientRes.data.clients);
        setLawyers(lawyerRes.data);
        if (isEdit) {
          const { data } = await api.get(`/cases/${id}`);
          setForm({
            title: data.title,
            description: data.description,
            status: data.status,
            priority: data.priority,
            type: data.type,
            client: data.client?._id || '',
            assignedLawyer: data.assignedLawyer?._id || '',
            assistants: data.assistants?.map(a => a._id) || [],
            opposingCounsel: data.opposingCounsel || '',
            judge: data.judge || '',
            court: data.court || '',
            filingDate: data.filingDate ? data.filingDate.substring(0, 10) : '',
          });
        }
      } catch (err) {
        toast.error('Failed to load form data');
      } finally {
        setFetching(false);
      }
    };
    init();
  }, [id, isEdit]);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.client) return toast.error('Please select a client');
    if (!form.assignedLawyer) return toast.error('Please assign a lawyer');
    setLoading(true);
    try {
      if (isEdit) {
        await api.put(`/cases/${id}`, form);
        toast.success('Case updated successfully');
      } else {
        const { data } = await api.post('/cases', form);
        toast.success('Case created successfully');
        navigate(`/cases/${data._id}`);
        return;
      }
      navigate(`/cases/${id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save case');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <PageLoader />;

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
          <ArrowLeft size={18} className="text-slate-600" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{isEdit ? 'Edit Case' : 'New Case'}</h1>
          <p className="text-slate-500 text-sm">{isEdit ? 'Update case details' : 'Create a new legal case'}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-700 border-b border-slate-100 pb-3">Basic Information</h2>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Case Title *</label>
            <input type="text" required value={form.title} onChange={set('title')} className="input" placeholder="e.g., Smith vs. Johnson - Contract Dispute" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
            <textarea rows={4} value={form.description} onChange={set('description')} className="input resize-none" placeholder="Brief description of the case..." />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Case Type *</label>
              <select value={form.type} onChange={set('type')} className="input">
                {['civil','criminal','family','corporate','immigration','real_estate','employment','other'].map(t => (
                  <option key={t} value={t}>{getCaseTypeLabel(t)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
              <select value={form.status} onChange={set('status')} className="input">
                <option value="pending">Pending</option>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Priority</label>
              <select value={form.priority} onChange={set('priority')} className="input">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Filing Date</label>
              <input type="date" value={form.filingDate} onChange={set('filingDate')} className="input" />
            </div>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-700 border-b border-slate-100 pb-3">People</h2>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Client *</label>
            <select value={form.client} onChange={set('client')} className="input" required>
              <option value="">Select a client...</option>
              {clients.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Assigned Lawyer *</label>
            <select value={form.assignedLawyer} onChange={set('assignedLawyer')} className="input" required>
              <option value="">Select a lawyer...</option>
              {lawyers.map(l => <option key={l._id} value={l._id}>{l.name} ({l.role})</option>)}
            </select>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-700 border-b border-slate-100 pb-3">Court Information</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Court Name</label>
              <input type="text" value={form.court} onChange={set('court')} className="input" placeholder="e.g., Superior Court" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Judge</label>
              <input type="text" value={form.judge} onChange={set('judge')} className="input" placeholder="Hon. Jane Smith" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Opposing Counsel</label>
              <input type="text" value={form.opposingCounsel} onChange={set('opposingCounsel')} className="input" placeholder="Opposing law firm or attorney" />
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary flex-1">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary flex-1 flex items-center justify-center gap-2">
            <Save size={16} />
            {loading ? 'Saving...' : isEdit ? 'Update Case' : 'Create Case'}
          </button>
        </div>
      </form>
    </div>
  );
}
