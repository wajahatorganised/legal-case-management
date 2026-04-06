import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { formatDate, isOverdue, isDueSoon, getCaseTypeLabel } from '../utils/helpers';
import { PageLoader } from '../components/Spinner';
import {
  Briefcase, Users, Clock, CheckCircle2, AlertTriangle,
  Calendar, TrendingUp, ArrowRight, Scale
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

const COLORS = ['#6366f1', '#f59e0b', '#64748b', '#3b82f6'];
const TYPE_COLORS = ['#6366f1', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#64748b'];

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/cases/stats').then(r => setStats(r.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  const pieData = [
    { name: 'Active', value: stats?.active || 0 },
    { name: 'Pending', value: stats?.pending || 0 },
    { name: 'Closed', value: stats?.closed || 0 },
    { name: 'On Hold', value: stats?.onHold || 0 },
  ].filter(d => d.value > 0);

  const typeData = (stats?.typeBreakdown || []).map(t => ({
    name: getCaseTypeLabel(t._id),
    value: t.count,
  }));

  const statCards = [
    { label: 'Total Cases', value: stats?.total || 0, icon: Briefcase, color: 'bg-indigo-50 text-indigo-600', change: null },
    { label: 'Active Cases', value: stats?.active || 0, icon: Scale, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Pending', value: stats?.pending || 0, icon: Clock, color: 'bg-amber-50 text-amber-600' },
    { label: 'Closed', value: stats?.closed || 0, icon: CheckCircle2, color: 'bg-slate-100 text-slate-600' },
  ];

  const upcomingAll = [
    ...(stats?.upcomingDeadlines || []).map(d => ({ ...d, kind: 'deadline' })),
    ...(stats?.upcomingCourtDates || []).map(d => ({ ...d, kind: 'court', dueDate: d.date })),
  ].sort((a, b) => new Date(a.dueDate || a.date) - new Date(b.dueDate || b.date));

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Good {getTimeOfDay()}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-slate-500 mt-0.5">Here's what's happening with your cases today.</p>
        </div>
        <button onClick={() => navigate('/cases/new')} className="btn-primary flex items-center gap-2 hidden sm:flex">
          <Briefcase size={16} />
          New Case
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-5">
            <div className="flex items-start justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center`}>
                <Icon size={20} />
              </div>
            </div>
            <p className="text-3xl font-bold text-slate-800">{value}</p>
            <p className="text-sm text-slate-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie Chart */}
        <div className="card p-5">
          <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <TrendingUp size={18} className="text-indigo-500" />
            Case Status Distribution
          </h3>
          {pieData.length > 0 ? (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value">
                    {pieData.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v, n) => [v, n]} contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {pieData.map((d, idx) => (
                  <div key={d.name} className="flex items-center gap-2 text-sm">
                    <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[idx] }} />
                    <span className="text-slate-600">{d.name}</span>
                    <span className="font-semibold text-slate-800 ml-auto pl-3">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-40 text-slate-400 text-sm">No case data yet</div>
          )}
        </div>

        {/* Bar Chart */}
        <div className="card p-5">
          <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <Briefcase size={18} className="text-indigo-500" />
            Cases by Type
          </h3>
          {typeData.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={typeData} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {typeData.map((_, idx) => <Cell key={idx} fill={TYPE_COLORS[idx % TYPE_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-40 text-slate-400 text-sm">No case data yet</div>
          )}
        </div>
      </div>

      {/* Upcoming + Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming This Week */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-700 flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-500" />
              Upcoming This Week
            </h3>
            <button onClick={() => navigate('/calendar')} className="text-xs text-indigo-600 hover:underline flex items-center gap-1">
              View calendar <ArrowRight size={12} />
            </button>
          </div>
          {upcomingAll.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm">No upcoming events this week</div>
          ) : (
            <div className="space-y-2.5">
              {upcomingAll.slice(0, 5).map((item, idx) => {
                const date = item.dueDate || item.date;
                const overdue = isOverdue(date);
                const soon = isDueSoon(date, 3);
                return (
                  <div key={idx} className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 transition-colors">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      item.kind === 'court' ? 'bg-blue-100 text-blue-600' : overdue ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'
                    }`}>
                      {item.kind === 'court' ? <Calendar size={15} /> : <Clock size={15} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-700 truncate">{item.title}</p>
                      <p className="text-xs text-slate-500">{item.caseNumber} · {item.caseTitle}</p>
                    </div>
                    <span className={`text-xs font-medium flex-shrink-0 ${overdue ? 'text-red-600' : soon ? 'text-amber-600' : 'text-slate-500'}`}>
                      {formatDate(date)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="card p-5">
          <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <Users size={18} className="text-indigo-500" />
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'New Case', icon: Briefcase, color: 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100', to: '/cases/new' },
              { label: 'Add Client', icon: Users, color: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100', to: '/clients/new' },
              { label: 'View Calendar', icon: Calendar, color: 'bg-blue-50 text-blue-700 hover:bg-blue-100', to: '/calendar' },
              { label: 'All Cases', icon: Scale, color: 'bg-violet-50 text-violet-700 hover:bg-violet-100', to: '/cases' },
            ].map(({ label, icon: Icon, color, to }) => (
              <button
                key={label}
                onClick={() => navigate(to)}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl border border-transparent transition-all ${color}`}
              >
                <Icon size={22} />
                <span className="text-sm font-medium">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
