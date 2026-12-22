import { useEffect, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/common/UI';
import { BookingChatPanel } from '../../components/chat/BookingChatPanel';

export const CustomerMessages = () => {
  const [conversations, setConversations] = useState([]);
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    api
      .get('/messages/conversations')
      .then(({ data }) => {
        const list = data.conversations || [];
        setConversations(list);
        if (list.length > 0 && list[0].booking?._id) {
          setSelectedBookingId(list[0].booking._id);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">Concierge Messages</h2>
        <p className="text-sm text-[#6E5A52]">
          Real-time chat with the VELORA event design &amp; concierge team.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-4 space-y-2 h-fit">
          <h4 className="font-serif text-lg font-bold text-[#3D0E1B] px-2 pb-2 border-b border-[#EFE7DA]">
            Threads
          </h4>
          <button
            onClick={() => setSelectedBookingId(null)}
            className={`w-full text-left p-3 rounded-xl text-xs font-semibold cursor-pointer ${
              selectedBookingId === null
                ? 'bg-[#5A1828] text-[#FAF6F0]'
                : 'bg-[#FAF6F0] text-[#3D0E1B] hover:bg-[#EFE7DA]'
            }`}
          >
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4" /> General Concierge Inquiry
            </div>
          </button>

          {conversations
            .filter((c) => c.booking)
            .map((c) => (
              <button
                key={c.conversationKey}
                onClick={() => setSelectedBookingId(c.booking._id)}
                className={`w-full text-left p-3 rounded-xl text-xs cursor-pointer ${
                  selectedBookingId === c.booking._id
                    ? 'bg-[#5A1828] text-[#FAF6F0]'
                    : 'bg-[#FAF6F0] text-[#3D0E1B] hover:bg-[#EFE7DA]'
                }`}
              >
                <div className="font-bold">{c.booking.bookingCode} — {c.booking.occasionName}</div>
                <div className="opacity-80 truncate mt-0.5">{c.lastMessage?.content}</div>
              </button>
            ))}
        </Card>

        <div className="lg:col-span-2">
          <BookingChatPanel
            bookingId={selectedBookingId}
            customerId={user?._id}
            title={selectedBookingId ? 'Booking Conversation' : 'General Concierge Chat'}
          />
        </div>
      </div>
    </div>
  );
};
