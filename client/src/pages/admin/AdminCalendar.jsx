import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, Send } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';
import { Badge, Button, Card, Modal } from '../../components/common/UI';

const STATUS_DOT = {
  Pending: 'bg-amber-500',
  Accepted: 'bg-emerald-600',
  Confirmed: 'bg-teal-600',
  'In Progress': 'bg-indigo-600',
  Completed: 'bg-[#5A1828]',
  Rejected: 'bg-rose-600',
  'Payment Pending': 'bg-orange-500',
};

export const AdminCalendar = () => {
  const [viewMode, setViewMode] = useState('monthly'); // 'monthly' | 'weekly'
  const [cursorDate, setCursorDate] = useState(new Date());
  const [bookings, setBookings] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [remForm, setRemForm] = useState({
    title: '',
    description: '',
    bookingId: '',
    reminderDate: '',
  });
  const toast = useToast();

  const loadCalendar = useCallback(() => {
    api
      .get('/admin/calendar')
      .then(({ data }) => {
        setBookings(data.bookings || []);
        setReminders(data.reminders || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  const calendarDays = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();

    if (viewMode === 'weekly') {
      const start = new Date(cursorDate);
      start.setDate(cursorDate.getDate() - cursorDate.getDay());
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        return d;
      });
    }

    const firstDay = new Date(year, month, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startOffset; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(new Date(year, month, d));
    return cells;
  }, [cursorDate, viewMode]);

  const shiftPeriod = (dir) => {
    const next = new Date(cursorDate);
    if (viewMode === 'weekly') next.setDate(next.getDate() + dir * 7);
    else next.setMonth(next.getMonth() + dir);
    setCursorDate(next);
  };

  const handleCreateReminder = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/reminders', remForm);
      toast.success('Internal reminder scheduled.');
      setModalOpen(false);
      setRemForm({ title: '', description: '', bookingId: '', reminderDate: '' });
      loadCalendar();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDispatchDue = async () => {
    setDispatching(true);
    try {
      const { data } = await api.post('/admin/reminders/dispatch');
      toast.success(`Processed due reminders: ${data.dispatchedCount} notification(s) dispatched.`);
      loadCalendar();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setDispatching(false);
    }
  };

  const isSameDay = (a, b) => {
    const da = new Date(a);
    const db = new Date(b);
    return (
      da.getFullYear() === db.getFullYear() &&
      da.getMonth() === db.getMonth() &&
      da.getDate() === db.getDate()
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">Calendar &amp; Reminders</h2>
          <p className="text-sm text-[#6E5A52]">
            Track occasion dates, payment deadlines, and automated 7-day &amp; 1-day customer reminders.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" loading={dispatching} onClick={handleDispatchDue}>
            <Send className="w-3.5 h-3.5" /> Dispatch Due Reminders
          </Button>
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> Add Reminder
          </Button>
        </div>
      </div>

      {/* Calendar Controls */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => shiftPeriod(-1)}
              className="p-2 rounded-lg bg-[#FAF6F0] border border-[#EFE7DA] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h3 className="font-serif text-2xl font-bold text-[#3D0E1B] px-2">
              {cursorDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </h3>
            <button
              onClick={() => shiftPeriod(1)}
              className="p-2 rounded-lg bg-[#FAF6F0] border border-[#EFE7DA] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex gap-2">
            {['monthly', 'weekly'].map((m) => (
              <button
                key={m}
                onClick={() => setViewMode(m)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize border cursor-pointer ${
                  viewMode === m
                    ? 'bg-[#5A1828] text-[#FAF6F0] border-[#C8A253]'
                    : 'bg-[#FAF6F0] text-[#3D0E1B] border-[#EFE7DA]'
                }`}
              >
                {m} View
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-[#6E5A52] border-b border-[#EFE7DA] pb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {calendarDays.map((day, idx) => {
            if (!day) return <div key={`empty-${idx}`} className="min-h-[96px] bg-[#FAF6F0]/40 rounded-xl" />;
            const dayBookings = bookings.filter((b) => isSameDay(b.eventDate, day));
            const dayDeadlines = bookings.filter((b) => b.paymentDeadline && isSameDay(b.paymentDeadline, day));
            const dayReminders = reminders.filter((r) => isSameDay(r.reminderDate, day));

            return (
              <div
                key={day.toISOString()}
                className={`min-h-[96px] p-2 rounded-xl border text-left ${
                  isSameDay(day, new Date())
                    ? 'bg-[#EFE7DA]/50 border-[#C8A253]'
                    : 'bg-[#FAF6F0] border-[#EFE7DA]'
                }`}
              >
                <div className="text-xs font-bold text-[#3D0E1B] mb-1">{day.getDate()}</div>
                <div className="space-y-1">
                  {dayBookings.map((b) => (
                    <Link
                      key={b._id}
                      to={`/admin/bookings/${b._id}`}
                      className="block px-1.5 py-0.5 rounded text-[10px] bg-white border border-[#EFE7DA] truncate hover:border-[#5A1828]"
                    >
                      <span
                        className={`inline-block w-1.5 h-1.5 rounded-full mr-1 ${
                          STATUS_DOT[b.status] || 'bg-stone-500'
                        }`}
                      />
                      {b.occasionName}
                    </Link>
                  ))}
                  {dayDeadlines.map((b) => (
                    <div
                      key={`dl-${b._id}`}
                      className="px-1.5 py-0.5 rounded text-[10px] bg-orange-100 text-orange-900 truncate"
                    >
                      Pay Due: {b.bookingCode}
                    </div>
                  ))}
                  {dayReminders.map((r) => (
                    <div
                      key={r._id}
                      className="px-1.5 py-0.5 rounded text-[10px] bg-[#5A1828] text-[#FAF6F0] truncate"
                    >
                      {r.title}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Reminders List */}
      <Card className="p-6 space-y-3">
        <div className="flex items-center gap-2">
          <BellRing className="w-5 h-5 text-[#5A1828]" />
          <h3 className="font-serif text-2xl font-bold text-[#3D0E1B]">Scheduled Reminders</h3>
        </div>
        {reminders.length === 0 ? (
          <p className="text-xs text-[#6E5A52]">No reminders scheduled yet.</p>
        ) : (
          <div className="divide-y divide-[#EFE7DA]">
            {reminders.map((r) => (
              <div key={r._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-[#3D0E1B]">{r.title}</div>
                  <div className="text-[#6E5A52]">
                    <CalendarIcon className="w-3 h-3 inline mr-1" />
                    {formatDate(r.reminderDate)} • {r.type.replace('_', ' ')} {r.description ? `• ${r.description}` : ''}
                  </div>
                </div>
                <Badge status={r.status === 'sent' ? 'Completed' : 'Pending'} />
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Internal Reminder" maxWidth="max-w-md">
        <form onSubmit={handleCreateReminder} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Title *</label>
            <input
              required
              value={remForm.title}
              onChange={(e) => setRemForm({ ...remForm, title: e.target.value })}
              placeholder="e.g., Confirm floral vendor dispatch"
              className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Reminder Date *</label>
            <input
              type="date"
              required
              value={remForm.reminderDate}
              onChange={(e) => setRemForm({ ...remForm, reminderDate: e.target.value })}
              className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Link to Booking (optional)</label>
            <select
              value={remForm.bookingId}
              onChange={(e) => setRemForm({ ...remForm, bookingId: e.target.value })}
              className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
            >
              <option value="">None</option>
              {bookings.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.bookingCode} — {b.occasionName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Notes</label>
            <textarea
              rows={2}
              value={remForm.description}
              onChange={(e) => setRemForm({ ...remForm, description: e.target.value })}
              className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Reminder</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
