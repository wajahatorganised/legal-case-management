import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatDateTime, timeAgo, getStatusColor, getPriorityColor, getCaseTypeLabel, getInitials, getAvatarColor, isOverdue, isDueSoon, formatFileSize } from '../utils/helpers';
import { PageLoader } from '../components/Spinner';
import Modal from '../components/Modal';
import {
  ArrowLeft, Edit, Trash2, Plus, FileText, Calendar, Clock,
  CheckCircle2, Circle, Upload, Bot, Scale, Building, Gavel,
  User, Mail, Phone, AlertTriangle, Sparkles, Send, X, File,
  Download, Lock
} from 'lucide-react';
import toast from 'react-hot-toast';

const TABS = ['Overview', 'Notes', 'Documents', 'Deadlines', 'Court Dates'];

export default function CaseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [caseData, setCaseData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('Overview');
  const [aiLoading, setAiLoading] = useState(false);

  // Modals
  const [noteModal, setNoteModal] = useState(false);
  const [deadlineModal, setDeadlineModal] = useState(false);
  const [courtModal, setCourtModal] = useState(false);

  // Forms
  const [noteForm, setNoteForm] = useState({ content: '', isPrivate: false });
  const [deadlineForm, setDeadlineForm] = useState({ title: '', dueDate: '', description: '' });
  const [courtForm, setCourtForm] = useState({ title: '', date: '', time: '', location: '', type: 'hearing', notes: '' });
  const [docFile, setDocFile] = useState(null);
  const [docName, setDocName] = useState('');
  const [docLoading, setDocLoading] = useState(false);

  const fetchCase = async () => {
    try {
      const { data } = await api.get(`/cases/${id}`);
      setCaseData(data);
    } catch {
      toast.error('Failed to load case');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCase(); }, [id]);

  const generateAISummary = async () => {
    setAiLoading(true);
    try {
      const { data } = await api.post(`/cases/${id}/ai-summary`);
      setCaseData(prev => ({ ...prev, aiSummary: data.summary, aiSummaryGeneratedAt: data.generatedAt }));
      toast.success('AI summary generated!');
    } catch {
      toast.error('Failed to generate summary');
    } finally {
      setAiLoading(false);
    }
  };

  const addNote = async () => {
    if (!noteForm.content.trim()) return;
    try {
      await api.post(`/cases/${id}/notes`, noteForm);
      await fetchCase();
      setNoteModal(false);
      setNoteForm({ content: '', isPrivate: false });
      toast.success('Note added');
    } catch { toast.error('Failed to add note'); }
  };

  const deleteNote = async (noteId) => {
    if (!confirm('Delete this note?')) return;
    try {
      await api.delete(`/cases/${id}/notes/${noteId}`);
      setCaseData(prev => ({ ...prev, notes: prev.notes.filter(n => n._id !== noteId) }));
      toast.success('Note deleted');
    } catch { toast.error('Failed to delete note'); }
  };

  const addDeadline = async () => {
    if (!deadlineForm.title || !deadlineForm.dueDate) return toast.error('Fill required fields');
    try {
      await api.post(`/cases/${id}/deadlines`, deadlineForm);
      await fetchCase();
      setDeadlineModal(false);
      setDeadlineForm({ title: '', dueDate: '', description: '' });
      toast.success('Deadline added');
    } catch { toast.error('Failed to add deadline'); }
  };

  const toggleDeadline = async (deadlineId, current) => {
    try {
      await api.patch(`/cases/${id}/deadlines/${deadlineId}`, { isCompleted: !current });
      await fetchCase();
    } catch { toast.error('Failed to update deadline'); }
  };

  const addCourtDate = async () => {
    if (!courtForm.title || !courtForm.date) return toast.error('Fill required fields');
    try {
      await api.post(`/cases/${id}/court-dates`, courtForm);
      await fetchCase();
      setCourtModal(false);
      setCourtForm({ title: '', date: '', time: '', location: '', type: 'hearing', notes: '' });
      toast.success('Court date added');
    } catch { toast.error('Failed to add court date'); }
  };

  const uploadDoc = async () => {
    if (!docFile) return toast.error('Select a file first');
    setDocLoading(true);
    try {
      const fd = new FormData();
      fd.append('document', docFile);
      fd.append('name', docName || docFile.name);
      await api.post(`/cases/${id}/documents`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      await fetchCase();
      setDocFile(null);
      setDocName('');
      toast.success('Document uploaded');
    } catch { toast.error('Upload failed'); }
    finally { setDocLoading(false); }
  };

  const deleteCase = async () => {
    if (!confirm('Are you sure you want to delete this case? This action cannot be undone.')) return;
    try {
      await api.delete(`/cases/${id}`);
      toast.success('Case deleted');
      navigate('/cases');
    } catch { toast.error('Failed to delete case'); }
  };

  const updateStatus = async (status) => {
    try {
      const { data } = await api.put(`/cases/${id}`, { ...caseData, client: caseData.client._id, assignedLawyer: caseData.assignedLawyer._id, status });
      setCaseData(prev => ({ ...prev, status: data.status }));
      toast.success('Status updated');
    } catch { toast.error('Failed to update status'); }
  };

  if (loading) return <PageLoader />;
  if (!caseData) return <div className="p-6 text-slate-500">Case not found</div>;

  const c = caseData;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/cases')} className="p-2 hover:bg-slate-100 rounded-lg">
            <ArrowLeft size={18} className="text-slate-600" />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-slate-800">{c.title}</h1>
              <span className={getStatusColor(c.status)}>
                {c.status === 'on_hold' ? 'On Hold' : c.status.charAt(0).toUpperCase() + c.status.slice(1)}
              </span>
              <span className={getPriorityColor(c.priority)}>
                {c.priority.charAt(0).toUpperCase() + c.priority.slice(1)}
              </span>
            </div>
            <p className="text-slate-500 text-sm mt-0.5">{c.caseNumber} · {getCaseTypeLabel(c.type)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={c.status}
            onChange={e => updateStatus(e.target.value)}
            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="pending">Pending</option>
            <option value="active">Active</option>
            <option value="on_hold">On Hold</option>
            <option value="closed">Closed</option>
          </select>
          <button onClick={() => navigate(`/cases/${id}/edit`)} className="btn-secondary flex items-center gap-1.5 py-1.5">
            <Edit size={15} /> Edit
          </button>
          {user?.role === 'admin' && (
            <button onClick={deleteCase} className="btn-danger flex items-center gap-1.5 py-1.5">
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-200">
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'Overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Details */}
          <div className="lg:col-span-2 space-y-5">
            {/* Description */}
            <div className="card p-5">
              <h3 className="font-semibold text-slate-700 mb-3">Description</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{c.description || 'No description provided.'}</p>
            </div>

            {/* AI Summary */}
            <div className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                  <Sparkles size={18} className="text-violet-500" />
                  AI Case Summary
                </h3>
                <button
                  onClick={generateAISummary}
                  disabled={aiLoading}
                  className="flex items-center gap-1.5 text-sm bg-violet-50 hover:bg-violet-100 text-violet-700 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <Bot size={14} />
                  {aiLoading ? 'Generating...' : c.aiSummary ? 'Regenerate' : 'Generate'}
                </button>
              </div>
              {c.aiSummary ? (
                <div className="bg-violet-50 rounded-xl p-4 border border-violet-100">
                  <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{c.aiSummary}</p>
                  {c.aiSummaryGeneratedAt && (
                    <p className="text-xs text-slate-400 mt-2">Generated {timeAgo(c.aiSummaryGeneratedAt)}</p>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                  <Bot size={32} className="text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-500">Click "Generate" to create an AI summary based on notes and case details.</p>
                </div>
              )}
            </div>

            {/* Deadlines preview */}
            {c.deadlines?.length > 0 && (
              <div className="card p-5">
                <h3 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
                  <Clock size={16} className="text-amber-500" /> Upcoming Deadlines
                </h3>
                <div className="space-y-2">
                  {c.deadlines.filter(d => !d.isCompleted).slice(0, 3).map(d => (
                    <div key={d._id} className={`flex items-center gap-3 p-3 rounded-lg ${isOverdue(d.dueDate) ? 'bg-red-50 border border-red-100' : isDueSoon(d.dueDate) ? 'bg-amber-50 border border-amber-100' : 'bg-slate-50'}`}>
                      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isOverdue(d.dueDate) ? 'bg-red-500' : isDueSoon(d.dueDate) ? 'bg-amber-500' : 'bg-slate-300'}`} />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-slate-700">{d.title}</p>
                      </div>
                      <span className={`text-xs font-medium ${isOverdue(d.dueDate) ? 'text-red-600' : isDueSoon(d.dueDate) ? 'text-amber-600' : 'text-slate-500'}`}>
                        {formatDate(d.dueDate)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Sidebar */}
          <div className="space-y-5">
            {/* Client */}
            <div className="card p-5">
              <h3 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
                <User size={16} /> Client
              </h3>
              <div
                className="flex items-center gap-3 cursor-pointer hover:bg-slate-50 rounded-lg p-2 -mx-2 transition-colors"
                onClick={() => navigate(`/clients/${c.client?._id}`)}
              >
                <div className={`w-10 h-10 rounded-full ${getAvatarColor(c.client?.name)} flex items-center justify-center`}>
                  <span className="text-white text-sm font-semibold">{getInitials(c.client?.name)}</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800">{c.client?.name}</p>
                  <p className="text-xs text-slate-500">{c.client?.email}</p>
                </div>
              </div>
              {c.client?.phone && (
                <div className="flex items-center gap-2 text-xs text-slate-500 mt-2 px-2">
                  <Phone size={12} /> {c.client.phone}
                </div>
              )}
            </div>

            {/* Assigned Lawyer */}
            <div className="card p-5">
              <h3 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
                <Scale size={16} /> Legal Team
              </h3>
              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className={`w-8 h-8 rounded-full ${getAvatarColor(c.assignedLawyer?.name)} flex items-center justify-center`}>
                    <span className="text-white text-xs font-semibold">{getInitials(c.assignedLawyer?.name)}</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-700">{c.assignedLawyer?.name}</p>
                    <p className="text-xs text-slate-400">Lead Attorney</p>
                  </div>
                </div>
                {c.assistants?.map(a => (
                  <div key={a._id} className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-full ${getAvatarColor(a.name)} flex items-center justify-center`}>
                      <span className="text-white text-xs font-semibold">{getInitials(a.name)}</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-700">{a.name}</p>
                      <p className="text-xs text-slate-400">Assistant</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Court Info */}
            <div className="card p-5">
              <h3 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
                <Building size={16} /> Court Info
              </h3>
              <div className="space-y-2 text-sm">
                {c.court && <div className="flex gap-2"><span className="text-slate-400 w-20 shrink-0">Court:</span><span className="text-slate-700">{c.court}</span></div>}
                {c.judge && <div className="flex gap-2"><span className="text-slate-400 w-20 shrink-0">Judge:</span><span className="text-slate-700">{c.judge}</span></div>}
                {c.opposingCounsel && <div className="flex gap-2"><span className="text-slate-400 w-20 shrink-0">Opposing:</span><span className="text-slate-700">{c.opposingCounsel}</span></div>}
                {c.filingDate && <div className="flex gap-2"><span className="text-slate-400 w-20 shrink-0">Filed:</span><span className="text-slate-700">{formatDate(c.filingDate)}</span></div>}
                {!c.court && !c.judge && !c.opposingCounsel && <p className="text-slate-400 text-sm">No court info yet.</p>}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'Notes' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-slate-500">{c.notes?.length || 0} notes</p>
            <button onClick={() => setNoteModal(true)} className="btn-primary flex items-center gap-2 py-2">
              <Plus size={15} /> Add Note
            </button>
          </div>
          {c.notes?.length === 0 ? (
            <div className="card text-center py-16">
              <FileText size={40} className="text-slate-200 mx-auto mb-3" />
              <p className="text-slate-500">No notes yet. Add your first case note.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {[...c.notes].reverse().map(note => (
                <div key={note._id} className="card p-5">
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-full ${getAvatarColor(note.author?.name)} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                      <span className="text-white text-xs font-semibold">{getInitials(note.author?.name)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-sm font-semibold text-slate-700">{note.author?.name}</span>
                        {note.isPrivate && (
                          <span className="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                            <Lock size={10} /> Private
                          </span>
                        )}
                        <span className="text-xs text-slate-400 ml-auto">{timeAgo(note.createdAt)}</span>
                      </div>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{note.content}</p>
                    </div>
                    {(user?._id === note.author?._id || user?.role === 'admin') && (
                      <button onClick={() => deleteNote(note._id)} className="p-1.5 hover:bg-red-50 rounded-lg text-slate-400 hover:text-red-600 transition-colors">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <Modal isOpen={noteModal} onClose={() => setNoteModal(false)} title="Add Case Note">
            <div className="space-y-4">
              <textarea
                rows={6}
                value={noteForm.content}
                onChange={e => setNoteForm({ ...noteForm, content: e.target.value })}
                className="input resize-none"
                placeholder="Enter your case note here..."
                autoFocus
              />
              <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                <input type="checkbox" checked={noteForm.isPrivate} onChange={e => setNoteForm({ ...noteForm, isPrivate: e.target.checked })} className="rounded" />
                <Lock size={14} /> Mark as private (only visible to you)
              </label>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setNoteModal(false)} className="btn-secondary flex-1">Cancel</button>
                <button onClick={addNote} className="btn-primary flex-1 flex items-center justify-center gap-2">
                  <Send size={14} /> Add Note
                </button>
              </div>
            </div>
          </Modal>
        </div>
      )}

      {activeTab === 'Documents' && (
        <div className="space-y-4">
          {/* Upload Zone */}
          <div className="card p-5">
            <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <Upload size={16} /> Upload Document
            </h3>
            <div className="space-y-3">
              <input
                type="file"
                id="doc-upload"
                className="hidden"
                onChange={e => { setDocFile(e.target.files[0]); setDocName(e.target.files[0]?.name || ''); }}
              />
              <label
                htmlFor="doc-upload"
                className="flex items-center justify-center gap-3 p-6 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer hover:border-indigo-300 hover:bg-indigo-50 transition-all"
              >
                {docFile ? (
                  <div className="flex items-center gap-3">
                    <File size={24} className="text-indigo-500" />
                    <div>
                      <p className="text-sm font-medium text-slate-700">{docFile.name}</p>
                      <p className="text-xs text-slate-500">{formatFileSize(docFile.size)}</p>
                    </div>
                    <button onClick={(e) => { e.preventDefault(); setDocFile(null); setDocName(''); }} className="ml-2 text-slate-400 hover:text-red-500">
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="text-center">
                    <Upload size={28} className="text-slate-300 mx-auto mb-2" />
                    <p className="text-sm text-slate-600">Click to select a file</p>
                    <p className="text-xs text-slate-400">PDF, DOC, DOCX, XLS, JPG up to 10MB</p>
                  </div>
                )}
              </label>
              {docFile && (
                <div className="flex gap-3">
                  <input type="text" value={docName} onChange={e => setDocName(e.target.value)} className="input flex-1" placeholder="Document name (optional)" />
                  <button onClick={uploadDoc} disabled={docLoading} className="btn-primary whitespace-nowrap">
                    {docLoading ? 'Uploading...' : 'Upload'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Document List */}
          {c.documents?.length === 0 ? (
            <div className="card text-center py-12">
              <FileText size={36} className="text-slate-200 mx-auto mb-2" />
              <p className="text-slate-500 text-sm">No documents uploaded yet.</p>
            </div>
          ) : (
            <div className="card divide-y divide-slate-50">
              {c.documents.map(doc => (
                <div key={doc._id} className="flex items-center gap-3 p-4 hover:bg-slate-50 transition-colors">
                  <div className="w-10 h-10 bg-indigo-50 rounded-lg flex items-center justify-center flex-shrink-0">
                    <File size={18} className="text-indigo-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 truncate">{doc.name}</p>
                    <p className="text-xs text-slate-400">{formatFileSize(doc.size)} · {formatDate(doc.createdAt)}</p>
                  </div>
                  <a href={`/uploads/${doc.path}`} target="_blank" rel="noreferrer" className="p-2 hover:bg-indigo-50 rounded-lg text-slate-400 hover:text-indigo-600 transition-colors">
                    <Download size={16} />
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'Deadlines' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-slate-500">{c.deadlines?.length || 0} deadlines · {c.deadlines?.filter(d => d.isCompleted).length || 0} completed</p>
            <button onClick={() => setDeadlineModal(true)} className="btn-primary flex items-center gap-2 py-2">
              <Plus size={15} /> Add Deadline
            </button>
          </div>

          {c.deadlines?.length === 0 ? (
            <div className="card text-center py-12">
              <Clock size={36} className="text-slate-200 mx-auto mb-2" />
              <p className="text-slate-500 text-sm">No deadlines set.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {c.deadlines.map(d => (
                <div key={d._id} className={`card p-4 flex items-start gap-3 ${d.isCompleted ? 'opacity-60' : isOverdue(d.dueDate) ? 'border-red-200 bg-red-50' : isDueSoon(d.dueDate) ? 'border-amber-200 bg-amber-50' : ''}`}>
                  <button onClick={() => toggleDeadline(d._id, d.isCompleted)} className="mt-0.5 flex-shrink-0">
                    {d.isCompleted
                      ? <CheckCircle2 size={20} className="text-emerald-500" />
                      : <Circle size={20} className={isOverdue(d.dueDate) ? 'text-red-400' : 'text-slate-300'} />
                    }
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold ${d.isCompleted ? 'line-through text-slate-400' : 'text-slate-700'}`}>{d.title}</p>
                    {d.description && <p className="text-xs text-slate-500 mt-0.5">{d.description}</p>}
                  </div>
                  <span className={`text-xs font-medium flex-shrink-0 ${d.isCompleted ? 'text-slate-400' : isOverdue(d.dueDate) ? 'text-red-600' : isDueSoon(d.dueDate) ? 'text-amber-600' : 'text-slate-500'}`}>
                    {isOverdue(d.dueDate) && !d.isCompleted && <AlertTriangle size={12} className="inline mr-1" />}
                    {formatDate(d.dueDate)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <Modal isOpen={deadlineModal} onClose={() => setDeadlineModal(false)} title="Add Deadline">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Title *</label>
                <input type="text" value={deadlineForm.title} onChange={e => setDeadlineForm({ ...deadlineForm, title: e.target.value })} className="input" placeholder="e.g., File motion for summary judgment" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Due Date *</label>
                <input type="date" value={deadlineForm.dueDate} onChange={e => setDeadlineForm({ ...deadlineForm, dueDate: e.target.value })} className="input" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
                <textarea rows={3} value={deadlineForm.description} onChange={e => setDeadlineForm({ ...deadlineForm, description: e.target.value })} className="input resize-none" />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setDeadlineModal(false)} className="btn-secondary flex-1">Cancel</button>
                <button onClick={addDeadline} className="btn-primary flex-1">Add Deadline</button>
              </div>
            </div>
          </Modal>
        </div>
      )}

      {activeTab === 'Court Dates' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-slate-500">{c.courtDates?.length || 0} court dates</p>
            <button onClick={() => setCourtModal(true)} className="btn-primary flex items-center gap-2 py-2">
              <Plus size={15} /> Add Court Date
            </button>
          </div>

          {c.courtDates?.length === 0 ? (
            <div className="card text-center py-12">
              <Calendar size={36} className="text-slate-200 mx-auto mb-2" />
              <p className="text-slate-500 text-sm">No court dates scheduled.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {c.courtDates.sort((a, b) => new Date(a.date) - new Date(b.date)).map(cd => (
                <div key={cd._id} className={`card p-5 ${cd.isCompleted ? 'opacity-60' : ''}`}>
                  <div className="flex items-start gap-4">
                    <div className="bg-indigo-50 rounded-xl p-3 text-center flex-shrink-0 w-14">
                      <p className="text-xs font-semibold text-indigo-500 uppercase">{new Date(cd.date).toLocaleString('default', { month: 'short' })}</p>
                      <p className="text-2xl font-bold text-indigo-700">{new Date(cd.date).getDate()}</p>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-slate-800">{cd.title}</p>
                        <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full capitalize">{cd.type}</span>
                      </div>
                      <div className="flex gap-4 mt-1.5 flex-wrap">
                        {cd.time && <span className="text-xs text-slate-500 flex items-center gap-1"><Clock size={11} /> {cd.time}</span>}
                        {cd.location && <span className="text-xs text-slate-500 flex items-center gap-1"><Building size={11} /> {cd.location}</span>}
                      </div>
                      {cd.notes && <p className="text-xs text-slate-500 mt-1.5">{cd.notes}</p>}
                    </div>
                    <div className="flex-shrink-0">
                      <span className="text-xs text-slate-400">{formatDate(cd.date)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <Modal isOpen={courtModal} onClose={() => setCourtModal(false)} title="Add Court Date">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Event Title *</label>
                <input type="text" value={courtForm.title} onChange={e => setCourtForm({ ...courtForm, title: e.target.value })} className="input" placeholder="e.g., Preliminary Hearing" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Date *</label>
                  <input type="date" value={courtForm.date} onChange={e => setCourtForm({ ...courtForm, date: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Time</label>
                  <input type="time" value={courtForm.time} onChange={e => setCourtForm({ ...courtForm, time: e.target.value })} className="input" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Type</label>
                <select value={courtForm.type} onChange={e => setCourtForm({ ...courtForm, type: e.target.value })} className="input">
                  <option value="hearing">Hearing</option>
                  <option value="trial">Trial</option>
                  <option value="deposition">Deposition</option>
                  <option value="mediation">Mediation</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Location</label>
                <input type="text" value={courtForm.location} onChange={e => setCourtForm({ ...courtForm, location: e.target.value })} className="input" placeholder="Courtroom 4B, 450 Golden Gate Ave" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes</label>
                <textarea rows={3} value={courtForm.notes} onChange={e => setCourtForm({ ...courtForm, notes: e.target.value })} className="input resize-none" />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setCourtModal(false)} className="btn-secondary flex-1">Cancel</button>
                <button onClick={addCourtDate} className="btn-primary flex-1">Add Court Date</button>
              </div>
            </div>
          </Modal>
        </div>
      )}
    </div>
  );
}
