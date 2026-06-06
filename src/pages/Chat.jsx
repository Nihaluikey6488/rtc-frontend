import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut } from 'lucide-react';
import ConversationsList from '../components/ConversationsList';
import GroupsList from '../components/GroupsList';
import ChatWindow from '../components/ChatWindow';
import NewChatModal from '../components/NewChatModal';

export default function Chat() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('conversations');
  const [selectedChat, setSelectedChat] = useState(null);
  const [chatType, setChatType] = useState(null); // 'conversation' or 'group'
  const [showNewChat, setShowNewChat] = useState(false);

  const handleLogout = () => {
    logout();
    window.location.href = '/';
  };

  return (
    <div className="h-screen bg-gray-100 flex">
      {/* Sidebar */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-xl font-bold text-gray-800">Chats</h1>
              <p className="text-xs text-gray-500">{user?.name || 'User'}</p>
            </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setShowNewChat(true)} className="px-2 py-1 bg-blue-500 text-white rounded">New Chat</button>
                <button
                  onClick={handleLogout}
                  className="p-2 hover:bg-gray-100 rounded-full transition"
                  title="Logout"
                >
                  <LogOut size={20} className="text-gray-600" />
                </button>
              </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('conversations')}
              className={`flex-1 py-2 px-3 rounded-lg font-medium transition ${
                activeTab === 'conversations'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Messages
            </button>
            <button
              onClick={() => setActiveTab('groups')}
              className={`flex-1 py-2 px-3 rounded-lg font-medium transition ${
                activeTab === 'groups'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Groups
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto scrollbar-hide">
          {activeTab === 'conversations' ? (
            <ConversationsList
              onSelectConversation={(convId, recipientId, recipientName) => {
                setSelectedChat({ convId, recipientId, recipientName });
                setChatType('conversation');
              }}
            />
          ) : (
            <GroupsList
              onSelectGroup={(groupId, groupName) => {
                setSelectedChat({ groupId, groupName });
                setChatType('group');
              }}
            />
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 bg-white flex flex-col">
        {showNewChat && (
          <NewChatModal
            onClose={() => setShowNewChat(false)}
            onConversationCreated={(conversation, user) => {
              setSelectedChat({ convId: conversation._id, recipientId: user._id, recipientName: user.name });
              setChatType('conversation');
            }}
          />
        )}
        {selectedChat && chatType ? (
          <ChatWindow
            selectedChat={selectedChat}
            chatType={chatType}
            onBack={() => {
              setSelectedChat(null);
              setChatType(null);
            }}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-400 mb-2">No chat selected</h2>
              <p className="text-gray-500">Select a conversation or group to start chatting</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
