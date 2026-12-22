import { useEffect, useRef, useState } from 'react';
import { Send, MessageSquare } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../utils/format';

export const BookingChatPanel = ({ bookingId, customerId, title = 'Concierge Conversation' }) => {
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const { user } = useAuth();
  const { socket } = useSocket();
  const toast = useToast();
  const listRef = useRef(null);

  const effectiveCustomerId = customerId || user?._id;
  const conversationKey = effectiveCustomerId
    ? bookingId
      ? `cust_${effectiveCustomerId}_bk_${bookingId}`
      : `cust_${effectiveCustomerId}_general`
    : null;

  useEffect(() => {
    if (!conversationKey) return;
    api
      .get(`/messages/conversations/${conversationKey}`)
      .then(({ data }) => setMessages(data.messages || []))
      .catch(() => {});
  }, [conversationKey]);

  useEffect(() => {
    if (!socket || !conversationKey) return undefined;
    socket.emit('conversation:join', conversationKey);

    const onNewMessage = (msg) => {
      if (msg.conversationKey === conversationKey) {
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      }
    };

    socket.on('message:new', onNewMessage);
    return () => {
      socket.off('message:new', onNewMessage);
    };
  }, [socket, conversationKey]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!content.trim() || sending) return;
    setSending(true);
    try {
      const { data } = await api.post('/messages', {
        bookingId: bookingId || undefined,
        recipientId: user?.role === 'admin' ? effectiveCustomerId : undefined,
        content: content.trim(),
      });
      setMessages((prev) => (prev.some((m) => m._id === data.message._id) ? prev : [...prev, data.message]));
      setContent('');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to send message.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#EFE7DA] luxury-shadow flex flex-col h-[420px] overflow-hidden">
      <div className="px-5 py-3.5 bg-[#FAF6F0] border-b border-[#EFE7DA] flex items-center gap-2.5">
        <MessageSquare className="w-4 h-4 text-[#5A1828]" />
        <h4 className="font-serif text-lg font-semibold text-[#3D0E1B]">{title}</h4>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF6F0]/40">
        {messages.length === 0 ? (
          <div className="text-center text-xs text-[#6E5A52] py-12">
            Start a real-time conversation regarding decoration preferences, budget updates, or event logistics.
          </div>
        ) : (
          messages.map((m) => {
            const isMine = m.sender?._id === user?._id || m.sender === user?._id;
            return (
              <div key={m._id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                <span className="text-[10px] text-[#6E5A52] mb-1 px-1">
                  {m.sender?.fullName || (m.senderRole === 'admin' ? 'VELORA Concierge' : 'Customer')} •{' '}
                  {formatDateTime(m.createdAt)}
                </span>
                <div
                  className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    isMine
                      ? 'bg-[#5A1828] text-[#FAF6F0] rounded-br-xs'
                      : 'bg-white text-[#2B211E] border border-[#EFE7DA] rounded-bl-xs'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSend} className="p-3 bg-white border-t border-[#EFE7DA] flex items-center gap-2">
        <input
          type="text"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write a message..."
          className="flex-1 bg-[#FAF6F0] border border-[#EFE7DA] focus:border-[#5A1828] rounded-xl px-3.5 py-2 text-sm outline-none"
        />
        <button
          type="submit"
          disabled={sending || !content.trim()}
          className="px-4 py-2 rounded-xl bg-[#5A1828] hover:bg-[#3D0E1B] text-[#FAF6F0] text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-4 h-4" /> Send
        </button>
      </form>
    </div>
  );
};
