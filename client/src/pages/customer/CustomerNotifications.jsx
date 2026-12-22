import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useSocket } from '../../context/SocketContext';
import { formatDateTime } from '../../utils/format';
import { Button, Card, EmptyState } from '../../components/common/UI';

export const CustomerNotifications = () => {
  const { notifications, unreadCount, markRead, markAllRead } = useSocket();
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">Notifications</h2>
          <p className="text-sm text-[#6E5A52]">
            Booking approvals, revised proposals, payment receipts, and event reminders.
          </p>
        </div>
        {unreadCount > 0 && (
          <Button size="sm" variant="outline" onClick={markAllRead}>
            <CheckCheck className="w-4 h-4" /> Mark All Read
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="All caught up"
          description="Important updates about your bookings and payments will appear here."
        />
      ) : (
        <Card className="divide-y divide-[#EFE7DA] overflow-hidden">
          {notifications.map((n) => (
            <div
              key={n._id}
              onClick={() => {
                if (!n.isRead) markRead(n._id);
                if (n.link) navigate(n.link);
              }}
              className={`p-5 cursor-pointer hover:bg-[#FAF6F0] transition-colors flex items-start justify-between gap-4 ${
                !n.isRead ? 'bg-[#EFE7DA]/35' : ''
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#5A1828]" />}
                  <h4 className="text-sm font-bold text-[#3D0E1B]">{n.title}</h4>
                </div>
                <p className="text-sm text-[#6E5A52] mt-1">{n.message}</p>
                <span className="text-[11px] text-[#6E5A52]/80 mt-1.5 block">
                  {formatDateTime(n.createdAt)}
                </span>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
};
