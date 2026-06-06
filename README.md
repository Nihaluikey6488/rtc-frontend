# Chat Application Frontend

A modern React-based chat application with real-time messaging, one-to-one conversations, and group chat functionality. Built with Tailwind CSS and Socket.IO.

## Features

- ✅ **User Authentication**: Login and JWT token management
- ✅ **One-to-One Chat**: Real-time direct messaging
- ✅ **Group Chat**: Multi-user group messaging with admin controls
- ✅ **Real-time Updates**: Powered by Socket.IO
- ✅ **Typing Indicators**: See when others are typing
- ✅ **Read Receipts**: Track message delivery status
- ✅ **User Status**: Online/offline indicators
- ✅ **Responsive Design**: Works on desktop and mobile (Tailwind CSS)
- ✅ **Modern UI**: Clean and intuitive interface

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Backend API running on `http://localhost:3000`

## Installation

### 1. Clone/Download the Project
```bash
cd frontend
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local` and update if needed:
```bash
VITE_API_URL=http://localhost:3000
VITE_SOCKET_URL=http://localhost:3000
```

### 4. Start Development Server
```bash
npm run dev
```

The application will open at `http://localhost:5173`

## Project Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── ChatWindow.jsx          # Main chat display
│   │   ├── ConversationsList.jsx   # One-to-one chats
│   │   ├── GroupsList.jsx          # Groups list
│   │   ├── CreateGroupModal.jsx    # Group creation
│   │   └── ProtectedRoute.jsx      # Route protection
│   ├── context/
│   │   ├── AuthContext.jsx         # Authentication state
│   │   └── SocketContext.jsx       # Socket.IO state
│   ├── pages/
│   │   ├── Login.jsx               # Login page
│   │   └── Chat.jsx                # Main chat page
│   ├── App.jsx                     # Main app with routing
│   ├── main.jsx                    # Entry point
│   └── index.css                   # Tailwind styles
├── index.html                      # HTML template
├── vite.config.js                  # Vite configuration
├── tailwind.config.js              # Tailwind configuration
├── postcss.config.js               # PostCSS configuration
└── package.json                    # Dependencies
```

## Usage

### 1. Login
- Open the application at `http://localhost:5173`
- Enter your credentials and click "Login"
- Default credentials: `user1@example.com` / `password123`

### 2. One-to-One Chat
- Click on "Messages" tab in the sidebar
- Select a conversation or create a new one
- Type your message and press Enter or click Send

### 3. Group Chat
- Click on "Groups" tab in the sidebar
- Click "Create Group" to make a new group
- Select members and create
- Select a group to start chatting

### 4. Features
- **Typing Indicators**: Shows "typing..." when someone is composing
- **Read Receipts**: Double checkmark (✓✓) indicates message read
- **Online Status**: Green dot shows user is online
- **Message Timestamps**: Displays when each message was sent

## API Integration

The frontend communicates with the backend through:

### REST API Endpoints
- `POST /api/auth/login` - User login
- `GET /api/chat/conversations` - List conversations
- `POST /api/chat/conversation/get-or-create` - Create/get conversation
- `GET /api/chat/conversation/:id/messages` - Get messages
- `GET /api/chat/groups` - List groups
- `POST /api/chat/group/create` - Create group
- `POST /api/chat/group/:id/add-member` - Add group member
- `DELETE /api/chat/group/:id/remove-member/:memberId` - Remove member

### Socket.IO Events
- `sendMessage` - Send one-to-one message
- `messageReceived` - Receive one-to-one message
- `sendGroupMessage` - Send group message
- `groupMessageReceived` - Receive group message
- `typingStart` / `typingStop` - Typing indicators
- `userOnline` / `userOffline` - User status
- `joinPersonalRoom` - Join conversation
- `joinGroupRoom` - Join group

## Context Hooks

### useAuth()
```javascript
const { user, token, login, logout, isAuthenticated, loading, error } = useAuth();
```

### useSocket()
```javascript
const { socket, isConnected, activeUsers, emit, on, off } = useSocket();
```

## Tailwind CSS Customization

Edit `tailwind.config.js` to customize:
- Colors
- Fonts
- Spacing
- Breakpoints

## Building for Production

### Build
```bash
npm run build
```

### Preview Build
```bash
npm run preview
```

The optimized build will be in the `dist/` directory.

## Deployment

### Deploy to Vercel
```bash
npm install -g vercel
vercel
```

### Deploy to Netlify
```bash
npm run build
# Upload 'dist' folder to Netlify
```

### Environment Variables for Production
Update `.env.local` with production API URL:
```
VITE_API_URL=https://your-backend-url.com
VITE_SOCKET_URL=https://your-backend-url.com
```

## Troubleshooting

- ### Connection Issues
- Ensure backend is running on port 3000
- Check VITE_API_URL and VITE_SOCKET_URL in .env.local
- Verify CORS is enabled on backend

### Messages Not Loading
- Check browser console for errors
- Verify token is valid
- Ensure user is logged in

### Socket Not Connecting
- Check Socket.IO server is running
- Verify token is passed correctly
- Check for CORS issues

### Build Issues
- Delete `node_modules` and `dist` folders
- Run `npm install` again
- Clear npm cache: `npm cache clean --force`

## Key Technologies

- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **React Router v6** - Client-side routing
- **Tailwind CSS** - Styling
- **Socket.IO Client** - Real-time communication
- **Axios** - HTTP client
- **Lucide React** - Icons

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Performance Tips

1. **Lazy Load Messages**: Implement pagination
2. **Debounce Typing Events**: Reduce socket emissions
3. **Optimize Re-renders**: Use useCallback and useMemo
4. **Code Splitting**: Use React.lazy for components
5. **Image Optimization**: Compress avatars and media

## Security Considerations

1. **Token Storage**: Tokens stored in localStorage (consider more secure options)
2. **HTTPS Only**: Use HTTPS in production
3. **CORS**: Backend CORS should be configured properly
4. **XSS Protection**: React prevents XSS by default
5. **CSRF**: Backend should implement CSRF protection

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit changes
4. Push to branch
5. Create Pull Request

## Troubleshooting Guide

### Common Issues and Solutions

| Issue | Solution |
|-------|----------|
| "Cannot find module" | Run `npm install` |
| Port 3000 already in use | Change port in vite.config.js or kill process |
| API connection failed | Check VITE_API_URL in .env.local |
| Socket connection failed | Verify backend Socket.IO is running |
| Login fails | Check backend authentication |
| Messages not syncing | Check Socket.IO events and room names |

## Support

For issues or questions:
1. Check backend logs
2. Check browser console
3. Verify environment variables
4. Check Socket.IO connection status

## License

MIT

---

**Frontend is Ready! 🚀**

Start with `npm run dev` and begin chatting!
