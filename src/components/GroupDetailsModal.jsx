import { useEffect, useState } from 'react';
import axios from 'axios';

export default function GroupDetailsModal({ groupId, onClose }) {
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

  useEffect(() => {
    fetchGroup();
  }, [groupId]);

  const fetchGroup = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/api/chat/group/${groupId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      setGroup(res.data.data);
    } catch (err) {
      console.error('Error fetching group details', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Group Details</h3>
          <button onClick={onClose} className="text-gray-600">Close</button>
        </div>

        {loading ? (
          <p>Loading...</p>
        ) : !group ? (
          <p>Group not found</p>
        ) : (
          <div>
            <div className="mb-4">
              <h4 className="font-bold text-lg">{group.groupName}</h4>
              {group.groupImage && <img src={group.groupImage} alt="group" className="w-24 h-24 object-cover rounded mt-2" />}
              <p className="text-sm text-gray-500 mt-1">Created: {new Date(group.createdAt).toLocaleString()}</p>
            </div>

            <div>
              <h5 className="font-semibold mb-2">Admin</h5>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">{group.admin?.name?.charAt(0)}</div>
                <div>
                  <div className="font-medium">{group.admin?.name}</div>
                  <div className="text-xs text-gray-500">{group.admin?.email}</div>
                </div>
              </div>

              <h5 className="font-semibold mb-2">Members ({group.members?.length || 0})</h5>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {group.members?.map(m => (
                  <div key={m._id} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded">
                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">{m.name?.charAt(0)}</div>
                    <div>
                      <div className="font-medium">{m.name}</div>
                      <div className="text-xs text-gray-500">{m.email}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
