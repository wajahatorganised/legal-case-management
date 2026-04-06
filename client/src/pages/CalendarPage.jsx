import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { formatDate } from '../utils/helpers';
import { PageLoader } from '../components/Spinner';
import { ChevronLeft, ChevronRight, Calendar, Clock, MapPin, Gavel } from 'lucide-react';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function CalendarPage() {
  const navigate = useNavigate();
  const [today] = useState(new Date());
  const [current, setCurrent] = useState({ month: today.getMonth(), year: today.getFullYear() });
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    setLoading(true);
    api.get('/cases/calendar', { params: { month: current.month, year: current.year } })
      .then(r => setEvents(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [current]);

  const prevMonth = () => setCurrent(c => {
    if (c.month === 0) return { month: 11, year: c.year - 1 };
    return { month: c.month - 1, year: c.year };
  });
  const nextMonth = () => setCurrent(c => {
    if (c.month === 11) return { month: 0, year: c.year + 1 };
    return { month: c.month + 1, year: c.year };
  });

  const daysInMonth = new Date(current.year, current.month + 1, 0).getDate();
  const firstDay = new Date(current.year, current.month, 1).getDay();

  const getEventsForDay = (day) => {
    return events.filter(e => {
      const d = new Date(e.date);
      return d.getDate() === day && d.getMonth() === current.month && d.getFullYear() === current.year;
    });
  };

  const selectedEvents = selected ? getEventsForDay(selected) : [];

  const upcomingEvents = events
    .filter(e => new Date(e.date) >= new Date())
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 8);

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Calendar</h1>
          <p className="text-slate-500 text-sm mt-0.5">Court dates and deadlines</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Calendar Grid */}
        <div className="xl:col-span-2 card p-5">
          {/* Month Navigation */}
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-slate-800">
              {MONTHS[current.month]} {current.year}
            </h2>
            <div className="flex gap-2">
              <button onClick={prevMonth} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                <ChevronLeft size={18} className="text-slate-600" />
              </button>
              <button onClick={() => setCurrent({ month: today.getMonth(), year: today.getFullYear() })} className="px-3 py-1.5 text-sm hover:bg-slate-100 rounded-lg text-slate-600 transition-colors">
                Today
              </button>
              <button onClick={nextMonth} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                <ChevronRight size={18} className="text-slate-600" />
              </button>
            </div>
          </div>

          {/* Day Headers */}
          <div className="grid grid-cols-7 mb-2">
            {DAYS.map(d => (
              <div key={d} className="text-center text-xs font-semibold text-slate-400 py-2 uppercase tracking-wider">{d}</div>
            ))}
          </div>

          {/* Calendar Days */}
          {loading ? <PageLoader /> : (
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`empty-${i}`} className="aspect-square" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const dayEvents = getEventsForDay(day);
                const isToday = day === today.getDate() && current.month === today.getMonth() && current.year === today.getFullYear();
                const isSelected = day === selected;
                return (
                  <div
                    key={day}
                    onClick={() => setSelected(day === selected ? null : day)}
                    className={`aspect-square flex flex-col items-center justify-start pt-1.5 rounded-xl cursor-pointer transition-all relative ${
                      isSelected ? 'bg-indigo-600 text-white' :
                      isToday ? 'bg-indigo-50 text-indigo-700 font-bold' :
                      'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className={`text-sm font-medium ${isToday && !isSelected ? 'text-indigo-600' : ''}`}>{day}</span>
                    {dayEvents.length > 0 && (
                      <div className="flex gap-0.5 mt-1 flex-wrap justify-center">
                        {dayEvents.slice(0, 3).map((e, idx) => (
                          <div
                            key={idx}
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSelected ? 'bg-white/70' :
                              e.type === 'court' ? 'bg-blue-500' : 'bg-amber-500'
                            }`}
                          />
                        ))}
                        {dayEvents.length > 3 && (
                          <span className={`text-[9px] leading-none ${isSelected ? 'text-white/70' : 'text-slate-400'}`}>+{dayEvents.length - 3}</span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Legend */}
          <div className="flex gap-4 mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <div className="w-3 h-3 rounded-full bg-blue-500" /> Court Date
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <div className="w-3 h-3 rounded-full bg-amber-500" /> Deadline
            </div>
          </div>

          {/* Selected Day Events */}
          {selected && selectedEvents.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <h3 className="text-sm font-semibold text-slate-700 mb-3">
                Events on {MONTHS[current.month]} {selected}
              </h3>
              <div className="space-y-2">
                {selectedEvents.map((e, idx) => (
                  <EventCard key={idx} event={e} onClick={() => navigate(`/cases`)} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Upcoming Events Sidebar */}
        <div className="card p-5">
          <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <Clock size={16} className="text-indigo-500" />
            Upcoming Events
          </h3>
          {upcomingEvents.length === 0 ? (
            <div className="text-center py-8">
              <Calendar size={32} className="text-slate-200 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No upcoming events</p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingEvents.map((e, idx) => (
                <EventCard key={idx} event={e} showDate />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function EventCard({ event, showDate = false }) {
  const isCourtDate = event.type === 'court';
  return (
    <div className={`p-3 rounded-xl border ${isCourtDate ? 'bg-blue-50 border-blue-100' : 'bg-amber-50 border-amber-100'}`}>
      <div className="flex items-start gap-2.5">
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${isCourtDate ? 'bg-blue-100' : 'bg-amber-100'}`}>
          {isCourtDate ? <Gavel size={13} className="text-blue-600" /> : <Clock size={13} className="text-amber-600" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-xs font-semibold truncate ${isCourtDate ? 'text-blue-800' : 'text-amber-800'}`}>{event.title}</p>
          <p className="text-xs text-slate-500 truncate">{event.caseNumber} · {event.caseTitle}</p>
          {showDate && <p className={`text-xs font-medium mt-0.5 ${isCourtDate ? 'text-blue-600' : 'text-amber-600'}`}>{formatDate(event.date)}</p>}
          {event.location && <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5"><MapPin size={10} /> {event.location}</p>}
        </div>
      </div>
    </div>
  );
}
