import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { formatDate, getCaseTypeLabel, getStatusColor, getPriorityColor } from '../utils/helpers';
import { PageLoader } from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { Briefcase, Plus, Search, Filter, ChevronLeft, ChevronRight } from 'lucide-react';

const STATUS_TABS = ['all', 'active', 'pending', 'closed', 'on_hold'];

export default function Cases() {
  const navigate = useNavigate();
  const [cases, setCases] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: 'all', priority: '', type: '', search: '', page: 1 });

  const fetchCases = useCallback(async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const { data } = await api.get('/cases', { params });
      setCases(data.cases);
      setTotal(data.total);
      setPages(data.pages);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchCases(); }, [fetchCases]);

  const setFilter = (key, val) => setFilters(f => ({ ...f, [key]: val, page: 1 }));

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Cases</h1>
          <p className="text-slate-500 text-sm mt-0.5">{total} total cases</p>
        </div>
        <button onClick={() => navigate('/cases/new')} className="btn-primary flex items-center gap-2">
          <Plus size={16} />
          New Case
        </button>
      </div>

      {/* Status Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {STATUS_TABS.map(s => (
          <button
            key={s}
            onClick={() => setFilter('status', s)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all capitalize ${
              filters.status === s ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {s === 'on_hold' ? 'On Hold' : s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search cases..."
            value={filters.search}
            onChange={e => setFilter('search', e.target.value)}
            className="input pl-9 py-2 text-sm"
          />
        </div>
        <select value={filters.priority} onChange={e => setFilter('priority', e.target.value)} className="input py-2 text-sm w-36">
          <option value="">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select value={filters.type} onChange={e => setFilter('type', e.target.value)} className="input py-2 text-sm w-40">
          <option value="">All Types</option>
          {['civil','criminal','family','corporate','immigration','real_estate','employment','other'].map(t => (
            <option key={t} value={t}>{getCaseTypeLabel(t)}</option>
          ))}
        </select>
      </div>

      {/* Cases Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <PageLoader />
        ) : cases.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No cases found"
            description="No cases match your current filters."
            action={<button onClick={() => navigate('/cases/new')} className="btn-primary">Create First Case</button>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50">
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Case</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3 hidden md:table-cell">Client</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3 hidden lg:table-cell">Type</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Status</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3 hidden sm:table-cell">Priority</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3 hidden xl:table-cell">Lawyer</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3 hidden lg:table-cell">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {cases.map(c => (
                    <tr
                      key={c._id}
                      onClick={() => navigate(`/cases/${c._id}`)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-4">
                        <div>
                          <p className="text-sm font-semibold text-slate-800 hover:text-indigo-600 transition-colors">{c.title}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{c.caseNumber}</p>
                        </div>
                      </td>
                      <td className="px-4 py-4 hidden md:table-cell">
                        <span className="text-sm text-slate-600">{c.client?.name || '—'}</span>
                      </td>
                      <td className="px-4 py-4 hidden lg:table-cell">
                        <span className="text-sm text-slate-500">{getCaseTypeLabel(c.type)}</span>
                      </td>
                      <td className="px-4 py-4">
                        <span className={getStatusColor(c.status)}>
                          {c.status === 'on_hold' ? 'On Hold' : c.status.charAt(0).toUpperCase() + c.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-4 py-4 hidden sm:table-cell">
                        <span className={getPriorityColor(c.priority)}>
                          {c.priority.charAt(0).toUpperCase() + c.priority.slice(1)}
                        </span>
                      </td>
                      <td className="px-4 py-4 hidden xl:table-cell">
                        <span className="text-sm text-slate-500">{c.assignedLawyer?.name || '—'}</span>
                      </td>
                      <td className="px-4 py-4 hidden lg:table-cell">
                        <span className="text-sm text-slate-400">{formatDate(c.updatedAt)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pages > 1 && (
              <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Page {filters.page} of {pages} · {total} cases
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))}
                    disabled={filters.page <= 1}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}
                    disabled={filters.page >= pages}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
