import { useEffect, useState } from 'react';
import axios from 'axios';
import { useSocket } from '../context/SocketContext';
import { Loader, AlertCircle } from 'lucide-react';

export default function ConversationsList({ onSelectConversation }) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { activeUsers, on, off } = useSocket();

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

  useEffect(() => {
    fetchConversations();
    // subscribe to live conversation updates
    const handleConversationUpdated = (update) => {
      setConversations(prev => prev.map(c => c._id === update.conversationId ? { ...c, unreadCount: typeof update.unreadCount === 'number' ? update.unreadCount : c.unreadCount, lastMessage: update.lastMessage || c.lastMessage } : c));
    };

    on && on('conversationUpdated', handleConversationUpdated);

    return () => {
      off && off('conversationUpdated', handleConversationUpdated);
    };
  }, []);

  const fetchConversations = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`${API_URL}/api/chat/conversations`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      setConversations(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch conversations');
      console.error('Error fetching conversations:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-4 flex items-center justify-center">
        <Loader size={24} className="animate-spin text-blue-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4">
        <div className="flex gap-2 text-red-600 text-sm">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500">
        <p>No conversations yet. Start a new chat!</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-gray-200">
      {conversations.map((conv) => {
        const otherUser = conv.participants.find(p => p._id !== localStorage.getItem('userId'));
        const isOnline = activeUsers.has(otherUser?._id);

        return (
          <div
            key={conv._id}
            onClick={() => onSelectConversation(conv._id, otherUser?._id, otherUser?.name)}
            className="p-4 hover:bg-gray-50 cursor-pointer transition border-l-4 border-transparent hover:border-blue-500"
          >
            <div className="flex items-center gap-3">
              {/* Avatar */}
              <div className="relative">
                <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
                  {otherUser?.name?.charAt(0).toUpperCase()}
                </div>
                {isOnline && (
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-gray-800">{otherUser?.name}</h3>
                    <div className="flex items-center gap-2">
                      {conv.unreadCount > 0 && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-red-500 text-white">{conv.unreadCount}</span>
                      )}
                      <span className="text-xs text-gray-500">
                        {conv.lastMessage?.createdAt ? new Date(conv.lastMessage.createdAt).toLocaleDateString() : new Date(conv.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                </div>
                  <p className="text-sm text-gray-500 truncate">{conv.lastMessage ? (conv.lastMessage.deleted ? 'Message deleted' : `${conv.lastMessage.sender?.name || ''}: ${conv.lastMessage.text}`) : otherUser?.email}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
