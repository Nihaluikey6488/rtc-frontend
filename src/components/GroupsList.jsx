import { useEffect, useState } from 'react';
import axios from 'axios';
import { Loader, AlertCircle, Plus } from 'lucide-react';
import CreateGroupModal from './CreateGroupModal';

export default function GroupsList({ onSelectGroup }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`${API_URL}/api/chat/groups`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      setGroups(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch groups');
      console.error('Error fetching groups:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleGroupCreated = () => {
    fetchGroups();
    setShowCreateModal(false);
  };

  if (loading) {
    return (
      <div className="p-4 flex items-center justify-center">
        <Loader size={24} className="animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div>
      {/* Create Group Button */}
      <button
        onClick={() => setShowCreateModal(true)}
        className="m-4 w-[calc(100%-2rem)] bg-green-500 hover:bg-green-600 text-white font-semibold py-2 rounded-lg flex items-center justify-center gap-2 transition"
      >
        <Plus size={20} />
        Create Group
      </button>

      {/* Modal */}
      {showCreateModal && (
        <CreateGroupModal
          onClose={() => setShowCreateModal(false)}
          onGroupCreated={handleGroupCreated}
        />
      )}

      {/* Error */}
      {error && (
        <div className="p-4">
          <div className="flex gap-2 text-red-600 text-sm">
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* Groups List */}
      {groups.length === 0 ? (
        <div className="p-4 text-center text-gray-500">
          <p>No groups yet. Create one to get started!</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-200">
          {groups.map((group) => (
            <div
              key={group._id}
              onClick={() => onSelectGroup(group._id, group.groupName)}
              className="p-4 hover:bg-gray-50 cursor-pointer transition border-l-4 border-transparent hover:border-green-500"
            >
              <div className="flex items-center gap-3">
                {/* Avatar */}
                <div className="w-12 h-12 rounded-full bg-green-500 flex items-center justify-center text-white font-bold text-lg">
                  {group.groupName.charAt(0).toUpperCase()}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center">
                    <h3 className="font-semibold text-gray-800">{group.groupName}</h3>
                    <span className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded">
                      {group.members?.length || 0} members
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    {group.admin?.name === localStorage.getItem('userName') ? 'You are admin' : `Admin: ${group.admin?.name}`}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
