import { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { useSocket } from '../context/SocketContext';
import { ArrowLeft, Send, Loader } from 'lucide-react';
import GroupDetailsModal from './GroupDetailsModal';

export default function ChatWindow({ selectedChat, chatType, onBack }) {
  const [messages, setMessages] = useState([]);
  const [pendingDeletes, setPendingDeletes] = useState([]); // { messageId, chatType, timerId, expiresAt }
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(null); // store typing user's name
  const [groupMembersTyping, setGroupMembersTyping] = useState(new Map()); // userId -> userName
  const [showGroupDetails, setShowGroupDetails] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null); // { messageId, chatType }
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const { socket, emit, on, off } = useSocket();
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  const userId = localStorage.getItem('userId');

  // Join room and fetch messages
  useEffect(() => {
    if (chatType === 'conversation') {
      emit('joinPersonalRoom', { conversationId: selectedChat.convId });
      fetchConversationMessages();
    } else if (chatType === 'group') {
      emit('joinGroupRoom', { groupId: selectedChat.groupId });
      fetchGroupMessages();
    }
  }, [selectedChat, chatType]);

  // Listen for messages
  useEffect(() => {
    if (!socket) return;

    if (chatType === 'conversation') {
      const handleMessageReceived = (data) => {
        setMessages(prev => [...prev, data]);
      };

      const handleMessageDeleted = (data) => {
        setMessages(prev => prev.map(m => m.messageId === data.messageId ? { ...m, deleted: true, deletedAt: data.deletedAt, deletedBy: data.deletedBy, deletedByName: data.deletedByName } : m));
      };

      const handleMessageHardDeleted = (data) => {
        setMessages(prev => prev.filter(m => m.messageId !== data.messageId));
      };

      const handleUserTyping = (data) => {
        if (data.conversationId === selectedChat.convId && data.userId !== userId) {
          setOtherUserTyping(data.userName || data.userId);
        }
      };

      const handleUserStoppedTyping = (data) => {
        if (data.conversationId === selectedChat.convId && data.userId !== userId) {
          setOtherUserTyping(null);
        }
      };

      const handleMessageReadStatusUpdated = (data) => {
        setMessages(prev =>
          prev.map(msg =>
            msg.messageId === data.messageId
              ? { ...msg, readBy: data.readBy, deliveredAt: data.deliveredAt || msg.deliveredAt, deliveredAtIST: data.deliveredAtIST || msg.deliveredAtIST }
              : msg
          )
        );
      };

      on('messageReceived', handleMessageReceived);
      on('userTyping', handleUserTyping);
      on('userStoppedTyping', handleUserStoppedTyping);
      on('messageReadStatusUpdated', handleMessageReadStatusUpdated);
      on('messageDeleted', handleMessageDeleted);
      on('messageHardDeleted', handleMessageHardDeleted);
      on('messageRestored', (data) => {
        setMessages(prev => prev.map(m => m.messageId === data.messageId ? { ...m, deleted: false, deletedAt: null, deletedBy: null } : m));
        // clear pending if present
        setPendingDeletes(prev => prev.filter(p => p.messageId !== data.messageId));
      });
        off('messageRestored');

      return () => {
        off('messageReceived', handleMessageReceived);
        off('userTyping', handleUserTyping);
        off('userStoppedTyping', handleUserStoppedTyping);
        off('messageReadStatusUpdated', handleMessageReadStatusUpdated);
      };
    } else if (chatType === 'group') {
      const handleGroupMessageReceived = (data) => {
        setMessages(prev => [...prev, data]);
      };

      const handleGroupMessageDeleted = (data) => {
        setMessages(prev => prev.map(m => m.messageId === data.messageId ? { ...m, deleted: true, deletedAt: data.deletedAt, deletedBy: data.deletedBy, deletedByName: data.deletedByName } : m));
      };

      const handleGroupMessageHardDeleted = (data) => {
        setMessages(prev => prev.filter(m => m.messageId !== data.messageId));
      };

      const handleGroupUserTyping = (data) => {
        if (data.groupId === selectedChat.groupId && data.userId !== userId) {
          setGroupMembersTyping(prev => {
            const updated = new Map(prev);
            updated.set(data.userId, data.userName || data.userId);
            return updated;
          });
        }
      };

      const handleGroupUserStoppedTyping = (data) => {
        if (data.groupId === selectedChat.groupId && data.userId !== userId) {
          setGroupMembersTyping(prev => {
            const updated = new Map(prev);
            updated.delete(data.userId);
            return updated;
          });
        }
      };

      const handleGroupMessageReadStatusUpdated = (data) => {
        setMessages(prev => prev.map(msg =>
          msg.messageId === data.messageId ? { ...msg, readBy: data.readBy, deliveredAt: data.deliveredAt || msg.deliveredAt, deliveredAtIST: data.deliveredAtIST || msg.deliveredAtIST } : msg
        ));
      };

      on('groupMessageReceived', handleGroupMessageReceived);
      on('groupUserTyping', handleGroupUserTyping);
      on('groupUserStoppedTyping', handleGroupUserStoppedTyping);
      on('groupMessageReadStatusUpdated', handleGroupMessageReadStatusUpdated);
      on('groupMessageDeleted', handleGroupMessageDeleted);
      on('groupMessageHardDeleted', handleGroupMessageHardDeleted);
      on('groupMessageRestored', (data) => {
        setMessages(prev => prev.map(m => m.messageId === data.messageId ? { ...m, deleted: false, deletedAt: null, deletedBy: null } : m));
        setPendingDeletes(prev => prev.filter(p => p.messageId !== data.messageId));
      });
        off('groupMessageRestored');
      return () => {
        off('groupMessageReceived', handleGroupMessageReceived);
        off('groupUserTyping', handleGroupUserTyping);
        off('groupUserStoppedTyping', handleGroupUserStoppedTyping);
        off('groupMessageReadStatusUpdated', handleGroupMessageReadStatusUpdated);
        off('groupMessageDeleted', handleGroupMessageDeleted);
        off('groupMessageHardDeleted', handleGroupMessageHardDeleted);
      };
    }
  }, [socket, selectedChat, chatType]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Mark messages as read
  useEffect(() => {
    messages.forEach(msg => {
      if (msg.sender?._id !== userId && !msg.readBy?.some(u => u === userId || u._id === userId)) {
        if (chatType === 'conversation') {
          emit('markMessageAsRead', { messageId: msg.messageId });
        } else {
          emit('markGroupMessageAsRead', { messageId: msg.messageId });
        }
      }
    });
  }, [messages, chatType]);

  const fetchConversationMessages = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${API_URL}/api/chat/conversation/${selectedChat.convId}/messages`,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
          params: { page: 1, limit: 50 },
        }
      );
      const msgs = response.data.data.messages || [];
      // normalize timestamp field (backend may use createdAt) and ensure messageId
      setMessages(msgs.map(m => ({ ...m, messageId: m.messageId || m._id, timestamp: m.timestamp || m.createdAt || m.created_at })));
    } catch (err) {
      console.error('Error fetching messages:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchGroupMessages = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${API_URL}/api/chat/group/${selectedChat.groupId}/messages`,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
          params: { page: 1, limit: 50 },
        }
      );
      const msgs = response.data.data.messages || [];
      setMessages(msgs.map(m => ({ ...m, messageId: m.messageId || m._id, timestamp: m.timestamp || m.createdAt || m.created_at })));
    } catch (err) {
      console.error('Error fetching group messages:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setMessageText(e.target.value);

    if (chatType === 'conversation') {
      emit('typingStart', { conversationId: selectedChat.convId });
    } else {
      emit('groupTypingStart', { groupId: selectedChat.groupId });
    }

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      if (chatType === 'conversation') {
        emit('typingStop', { conversationId: selectedChat.convId });
      } else {
        emit('groupTypingStop', { groupId: selectedChat.groupId });
      }
    }, 3000);
  };

  const handleSendMessage = async () => {
    if (!messageText.trim() || !socket) return;

    try {
      setSending(true);

      if (chatType === 'conversation') {
        emit('sendMessage', {
          conversationId: selectedChat.convId,
          recipientId: selectedChat.recipientId,
          text: messageText.trim(),
        });
      } else {
        emit('sendGroupMessage', {
          groupId: selectedChat.groupId,
          text: messageText.trim(),
        });
      }

      setMessageText('');
      emit(chatType === 'conversation' ? 'typingStop' : 'groupTypingStop', 
        chatType === 'conversation' 
          ? { conversationId: selectedChat.convId }
          : { groupId: selectedChat.groupId }
      );
    } catch (err) {
      console.error('Error sending message:', err);
    } finally {
      setSending(false);
    }
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    });
  };

  // Relative time helper (live)
  const getRelativeTime = (date) => {
    const d = new Date(date);
    const diff = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diff < 5) return 'just now';
    if (diff < 60) return `${diff}s`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
    return d.toLocaleDateString();
  };

  const getMsgTime = (msg) => msg.timestamp || msg.createdAt || msg.created_at || null;

  const displayTimestamp = (msg, isOwnMessage) => {
    const time = getMsgTime(msg);
    if (!time) return '';
    const d = new Date(time);
    const ageSec = Math.floor((Date.now() - d.getTime()) / 1000);

    // If own message and read by others, show delivered with exact time
    if (isOwnMessage && msg.readBy && msg.readBy.length > 1) {
      const delivered = msg.deliveredAt || msg.delivered_at || null;
      const deliveredIST = msg.deliveredAtIST || null;
      if (delivered) return `Delivered ${formatTime(delivered)}`;
      if (deliveredIST) return `Delivered ${deliveredIST}`;
      return `Delivered ${formatTime(time)}`;
    }

    // If message is old (> 1 hour), show exact time
    if (ageSec >= 3600) {
      return formatTime(time);
    }

    // otherwise show relative
    return getRelativeTime(time);
  };

  // force re-render to update relative timestamps
  const [, setNowTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setNowTick(n => n + 1), 30000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-4 p-4 border-b border-gray-200 bg-white">
        <button
          onClick={onBack}
          className="p-2 hover:bg-gray-100 rounded-full transition"
        >
          <ArrowLeft size={24} />
        </button>
        <div>
          <h2 className="font-bold text-lg text-gray-800">
            {chatType === 'conversation' ? selectedChat.recipientName : selectedChat.groupName}
          </h2>
          {chatType === 'group' && (
            <p className="text-xs text-gray-500">Group chat</p>
          )}
        </div>
        {chatType === 'group' && (
          <div className="ml-auto">
            <button onClick={() => setShowGroupDetails(true)} className="px-2 py-1 bg-gray-100 rounded">Details</button>
          </div>
        )}
      </div>

      {showGroupDetails && selectedChat?.groupId && (
        <GroupDetailsModal groupId={selectedChat.groupId} onClose={() => setShowGroupDetails(false)} />
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 scrollbar-hide">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader size={32} className="animate-spin text-blue-500" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-500">No messages yet. Start the conversation!</p>
          </div>
        ) : (
          <>
            {messages.map((msg, index) => {
              const isOwnMessage = msg.sender?._id === userId;
              return (
                <div
                  key={msg.messageId || index}
                  className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                      isOwnMessage
                        ? 'bg-blue-500 text-white rounded-br-none'
                        : 'bg-white text-gray-800 rounded-bl-none border border-gray-200'
                    }`}
                  >
                    {chatType === 'group' && !isOwnMessage && (
                      <p className="text-xs font-semibold opacity-70 mb-1">
                        {msg.sender?.name}
                      </p>
                    )}
                    {msg.deleted ? (
                      <p className="text-sm italic text-gray-400">Message deleted{msg.deletedByName ? ` by ${msg.deletedByName}` : ''}.</p>
                    ) : (
                      <>
                          <p className="break-words">{msg.text}</p>
                        <p
                        className={`text-xs mt-1 flex items-center justify-end gap-1 ${isOwnMessage ? 'text-blue-100' : 'text-gray-500'}`}
                        title={formatTime(msg.timestamp)}
                      >
                        {displayTimestamp(msg, isOwnMessage)}
                        {isOwnMessage && msg.readBy && msg.readBy.length > 1 && (
                          <span>✓✓</span>
                        )}
                        {isOwnMessage && !msg.deleted && (
                          <button
                            onClick={() => {
                                // show confirmation modal before deleting
                                setConfirmDelete({ messageId: msg.messageId, chatType });
                            }}
                            className="ml-2 text-xs text-red-200 hover:text-red-100"
                          >
                            Delete
                          </button>
                        )}
                      </p>
                      </>
                    )}
                  </div>
                </div>
              );
            })}


            {/* Typing Indicator */}
            {otherUserTyping && (
              <div className="flex items-center gap-2">
                <div className="bg-white px-4 py-2 rounded-lg border border-gray-200 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                    <span>{otherUserTyping} is typing...</span>
                  </div>
                </div>
              </div>
            )}

            {groupMembersTyping.size > 0 && (
              <div className="flex items-center gap-2">
                <div className="bg-white px-4 py-2 rounded-lg border border-gray-200 text-xs text-gray-500">
                  <div className="flex gap-2 items-center">
                    <div className="flex gap-1 items-center">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                    <span>
                      {Array.from(groupMembersTyping.values()).slice(0, 3).join(', ')}{groupMembersTyping.size > 3 ? ` and ${groupMembersTyping.size - 3} others` : ''} typing...
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-gray-200 bg-white">
        <div className="flex gap-2">
          <input
            type="text"
            value={messageText}
            onChange={handleInputChange}
            onKeyPress={(e) => e.key === 'Enter' && !sending && handleSendMessage()}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={sending}
          />
          <button
            onClick={handleSendMessage}
            disabled={sending || !messageText.trim()}
            className="p-2 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-400 text-white rounded-full transition flex items-center justify-center"
          >
            {sending ? (
              <Loader size={20} className="animate-spin" />
            ) : (
              <Send size={20} />
            )}
          </button>
        </div>
      </div>
      {/* Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white p-6 rounded shadow-lg w-80">
            <h3 className="font-bold mb-2">Confirm delete</h3>
            <p className="text-sm text-gray-600 mb-4">Delete this message? You can undo within 30 seconds.</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setConfirmDelete(null)} className="px-3 py-1 rounded border">Cancel</button>
              <button
                onClick={() => {
                  const { messageId, chatType } = confirmDelete;
                  // perform soft-delete first
                  if (chatType === 'conversation') {
                    emit('deleteMessage', { messageId });
                  } else {
                    emit('deleteGroupMessage', { messageId });
                  }

                  // schedule hard delete after 30s
                  const timerId = setTimeout(() => {
                    if (chatType === 'conversation') emit('hardDeleteMessage', { messageId });
                    else emit('hardDeleteGroupMessage', { messageId });
                    setPendingDeletes(prev => prev.filter(p => p.messageId !== messageId));
                  }, 30000);

                  setPendingDeletes(prev => [...prev, { messageId, chatType, timerId, expiresAt: Date.now() + 30000 }]);
                  setConfirmDelete(null);
                }}
                className="px-3 py-1 rounded bg-red-600 text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Undo Snackbar(s) */}
      <div className="fixed bottom-4 left-4 flex flex-col gap-2">
        {pendingDeletes.map(p => (
          <div key={p.messageId} className="bg-gray-900 text-white px-4 py-2 rounded shadow flex items-center gap-4">
            <div className="text-sm">Message deleted</div>
            <button
              onClick={() => {
                // undo: restore soft-delete and cancel timer
                if (p.chatType === 'conversation') emit('restoreMessage', { messageId: p.messageId });
                else emit('restoreGroupMessage', { messageId: p.messageId });
                clearTimeout(p.timerId);
                setPendingDeletes(prev => prev.filter(x => x.messageId !== p.messageId));
              }}
              className="text-sm underline"
            >
              Undo
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
