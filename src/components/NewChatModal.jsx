import { useEffect, useState } from 'react';
import axios from 'axios';

export default function NewChatModal({ onClose, onConversationCreated }) {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

  useEffect(() => {
    fetchUsers('');
  }, []);

  const fetchUsers = async (q) => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/api/auth/users`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        params: { q },
      });
      setUsers(res.data.data || []);
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    const v = e.target.value;
    setQuery(v);
    fetchUsers(v);
  };

  const startChat = async (user) => {
    try {
      // create or get conversation
      const res = await axios.post(
        `${API_URL}/api/chat/conversation/get-or-create`,
        { participantId: user._id },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      const conversation = res.data.data;
      onConversationCreated(conversation, user);
      onClose();
    } catch (err) {
      console.error('Error creating conversation:', err);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Start a new chat</h3>
          <button onClick={onClose} className="text-gray-600">Close</button>
        </div>

        <div className="mb-4">
          <input
            value={query}
            onChange={handleSearch}
            placeholder="Search users by name or email"
            className="w-full px-3 py-2 border rounded"
          />
        </div>

        <div className="max-h-64 overflow-y-auto">
          {loading ? (
            <p className="text-sm text-gray-500">Loading...</p>
          ) : users.length === 0 ? (
            <p className="text-sm text-gray-500">No users found</p>
          ) : (
            users.map(u => (
              <div key={u._id} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded">
                <div>
                  <div className="font-medium">{u.name}</div>
                  <div className="text-xs text-gray-500">{u.email}</div>
                </div>
                <div>
                  <button onClick={() => startChat(u)} className="px-3 py-1 bg-blue-500 text-white rounded">Chat</button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
