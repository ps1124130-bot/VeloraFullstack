import { useCallback, useEffect, useState } from 'react';
import { Mail, MessageSquare } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';
import { Badge, Card } from '../../components/common/UI';
import { BookingChatPanel } from '../../components/chat/BookingChatPanel';

export const AdminMessages = () => {
  const [tab, setTab] = useState('chats'); // 'chats' | 'inquiries'
  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [inquiries, setInquiries] = useState([]);
  const toast = useToast();

  const loadData = useCallback(() => {
    api
      .get('/messages/conversations')
      .then(({ data }) => {
        const list = data.conversations || [];
        setConversations(list);
        if (!selectedConv && list.length > 0) setSelectedConv(list[0]);
      })
      .catch(() => {});

    api
      .get('/admin/inquiries')
      .then(({ data }) => setInquiries(data.inquiries || []))
      .catch(() => {});
  }, [selectedConv]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateInquiryStatus = async (id, status) => {
    try {
      await api.patch(`/admin/inquiries/${id}`, { status });
      toast.success(`Inquiry marked ${status}.`);
      setInquiries((prev) => prev.map((inq) => (inq._id === id ? { ...inq, status } : inq)));
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">Customer Messages &amp; Inquiries</h2>
          <p className="text-sm text-[#6E5A52]">
            Real-time customer conversations and public Contact Us inquiries.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setTab('chats')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
              tab === 'chats'
                ? 'bg-[#5A1828] text-[#FAF6F0] border-[#C8A253]'
                : 'bg-white text-[#3D0E1B] border-[#EFE7DA]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 inline mr-1.5" />
            Live Chats ({conversations.length})
          </button>
          <button
            onClick={() => setTab('inquiries')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
              tab === 'inquiries'
                ? 'bg-[#5A1828] text-[#FAF6F0] border-[#C8A253]'
                : 'bg-white text-[#3D0E1B] border-[#EFE7DA]'
            }`}
          >
            <Mail className="w-3.5 h-3.5 inline mr-1.5" />
            Contact Inquiries ({inquiries.length})
          </button>
        </div>
      </div>

      {tab === 'chats' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="p-4 space-y-2 h-[420px] overflow-y-auto">
            <h4 className="font-serif text-lg font-bold text-[#3D0E1B] px-2 pb-2 border-b border-[#EFE7DA]">
              Conversations
            </h4>
            {conversations.length === 0 ? (
              <p className="text-xs text-[#6E5A52] py-8 text-center">No customer conversations yet.</p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.conversationKey}
                  onClick={() => setSelectedConv(c)}
                  className={`w-full text-left p-3 rounded-xl text-xs cursor-pointer ${
                    selectedConv?.conversationKey === c.conversationKey
                      ? 'bg-[#5A1828] text-[#FAF6F0]'
                      : 'bg-[#FAF6F0] text-[#3D0E1B] hover:bg-[#EFE7DA]'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <strong className="truncate">{c.participant?.fullName || 'Customer'}</strong>
                    {c.unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#C8A253] text-[#2B211E] text-[10px] font-bold">
                        {c.unreadCount}
                      </span>
                    )}
                  </div>
                  {c.booking && (
                    <div className="text-[11px] opacity-80">
                      {c.booking.bookingCode} • {c.booking.occasionName}
                    </div>
                  )}
                  <div className="opacity-75 truncate mt-0.5">{c.lastMessage?.content}</div>
                </button>
              ))
            )}
          </Card>

          <div className="lg:col-span-2">
            {selectedConv ? (
              <BookingChatPanel
                bookingId={selectedConv.booking?._id || null}
                customerId={selectedConv.participant?._id}
                title={`Chat with ${selectedConv.participant?.fullName}${
                  selectedConv.booking ? ` (${selectedConv.booking.bookingCode})` : ''
                }`}
              />
            ) : (
              <Card className="h-[420px] flex items-center justify-center text-sm text-[#6E5A52]">
                Select a conversation from the left to reply.
              </Card>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {inquiries.length === 0 ? (
            <Card className="p-8 text-center text-sm text-[#6E5A52]">No contact inquiries yet.</Card>
          ) : (
            inquiries.map((inq) => (
              <Card key={inq._id} className="p-5 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="font-serif text-xl font-bold text-[#3D0E1B]">
                      {inq.name} — {inq.occasionType}
                    </h4>
                    <div className="text-xs text-[#6E5A52]">
                      {inq.email} • {inq.phone} • Event: {formatDate(inq.eventDate)} • Location:{' '}
                      {inq.eventLocation || 'TBD'} • Budget: {inq.budgetRange || 'Flexible'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge status={inq.status === 'resolved' ? 'Completed' : inq.status === 'contacted' ? 'Accepted' : 'Pending'} />
                    <select
                      value={inq.status}
                      onChange={(e) => updateInquiryStatus(inq._id, e.target.value)}
                      className="bg-[#FAF6F0] border border-[#EFE7DA] rounded-lg px-2.5 py-1 text-xs"
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>
                </div>
                <p className="text-sm text-[#2B211E] bg-[#FAF6F0] p-3 rounded-xl border border-[#EFE7DA]">
                  {inq.message}
                </p>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
};
