# Architecture Overview

This document provides a detailed explanation of the Oura Chat application architecture.

## Project Structure

```
Oura-Chat-app/
├── backend/              # Node.js/Express backend
│   ├── src/
│   │   ├── app.js       # Express app configuration
│   │   ├── index.js     # Server entry point with Socket.io
│   │   ├── config/      # Database configuration
│   │   ├── middleware/  # Auth middleware
│   │   ├── models/      # Mongoose schemas
│   │   ├── routes/      # API route handlers
│   │   ├── sockets/     # Socket.io event handlers
│   │   └── utils/       # JWT utilities
│   └── package.json
│
├── frontend/            # React/Vite frontend
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/       # Page components
│   │   ├── state/       # Context providers
│   │   ├── utils/       # API & Socket utilities
│   │   └── shared/      # Shared components
│   └── package.json
│
└── package.json         # Root workspace config
```

## Backend Architecture

### 1. Express Server (`backend/src/app.js`)
- Configures CORS, JSON parsing, and logging
- Registers API routes
- Basic error handling middleware

### 2. Server Entry Point (`backend/src/index.js`)
- Connects to MongoDB
- Creates HTTP server from Express app
- Initializes Socket.io server
- Registers socket handlers

### 3. Database Models

#### User Model (`backend/src/models/User.js`)
- Stores user credentials
- Fields: `name`, `email`, `passwordHash`
- Email is unique and indexed

#### Conversation Model (`backend/src/models/Conversation.js`)
- Represents a 1-to-1 chat thread
- Fields: `participants` (array of 2 User IDs), `lastMessageAt`
- Indexed for fast lookups

#### Message Model (`backend/src/models/Message.js`)
- Stores individual messages
- Fields: `conversationId`, `senderId`, `text`
- Indexed on `conversationId` and `senderId` for performance

### 4. Authentication

#### JWT Utilities (`backend/src/utils/jwt.js`)
- `signAccessToken()`: Creates JWT tokens
- `verifyAccessToken()`: Validates JWT tokens
- Uses `JWT_SECRET` from environment

#### Auth Middleware (`backend/src/middleware/auth.js`)
- `requireAuth()`: Express middleware
- Extracts Bearer token from Authorization header
- Verifies token and attaches user to `req.user`

#### Auth Routes (`backend/src/routes/auth.routes.js`)
- `POST /api/auth/register`: Create new user account
- `POST /api/auth/login`: Authenticate user
- `GET /api/auth/me`: Get current user (protected)

### 5. Chat Routes (`backend/src/routes/chat.routes.js`)
All routes are protected with `requireAuth` middleware:

- `GET /api/chat/users`: List all users (for sidebar)
- `GET /api/chat/conversations`: List user's conversations
- `POST /api/chat/conversations/with/:userId`: Create/get 1:1 conversation
- `GET /api/chat/conversations/:conversationId/messages`: Fetch messages

### 6. Socket.io Handlers (`backend/src/sockets/index.js`)

#### Connection Flow
1. Client connects with JWT token in `auth.token`
2. Server verifies token
3. Server joins user to personal room: `user:<userId>`
4. Server emits `auth:ok` event

#### Events

**`conversation:join`**
- Client emits when opening a chat
- Server validates user is participant
- Server joins socket to room: `conversation:<conversationId>`

**`message:send`**
- Client emits to send a message
- Server validates and saves to MongoDB
- Server broadcasts `message:new` to:
  - Conversation room (for open chat windows)
  - Each participant's personal room (for notifications)

## Frontend Architecture

### 1. State Management

#### AuthContext (`frontend/src/state/AuthContext.jsx`)
- Global authentication state
- Manages JWT token and user data
- Persists to localStorage
- Provides `login()`, `register()`, `logout()` functions

### 2. API Client (`frontend/src/utils/api.js`)
- Axios instance with base URL
- Request interceptor adds JWT token to headers
- Used for all REST API calls

### 3. Socket Client (`frontend/src/utils/socket.js`)
- Creates Socket.io client connection
- Passes JWT token in `auth.token`
- Returns socket instance for event handling

### 4. Pages

#### LoginPage (`frontend/src/pages/LoginPage.jsx`)
- Email/password form
- Calls `auth.login()`
- Redirects to `/chat` on success

#### RegisterPage (`frontend/src/pages/RegisterPage.jsx`)
- Name/email/password form
- Calls `auth.register()`
- Redirects to `/chat` on success

#### ChatPage (`frontend/src/pages/ChatPage.jsx`)
- Main chat interface
- Manages socket connection
- Handles conversation selection
- Manages message state
- Coordinates Sidebar and ChatWindow components

### 5. Components

#### Sidebar (`frontend/src/components/chat/Sidebar.jsx`)
- Displays list of available users
- Highlights active conversation
- Handles user selection

#### ChatWindow (`frontend/src/components/chat/ChatWindow.jsx`)
- Container for chat interface
- Shows conversation title
- Displays error messages
- Contains MessageList and MessageInput

#### MessageList (`frontend/src/components/chat/MessageList.jsx`)
- Renders messages
- Distinguishes own messages vs others
- Auto-scrolls to bottom on new messages
- Shows timestamps

#### MessageInput (`frontend/src/components/chat/MessageInput.jsx`)
- Text input for composing messages
- Submit button
- Disabled when no conversation selected

### 6. Routing (`frontend/src/App.jsx`)
- `/login` - Login page
- `/register` - Registration page
- `/chat` - Chat page (protected)
- `/` - Redirects to `/chat`

#### ProtectedRoute (`frontend/src/shared/ProtectedRoute.jsx`)
- Wraps protected pages
- Checks for authentication token
- Redirects to `/login` if not authenticated

## Data Flow

### Authentication Flow
1. User submits login/register form
2. Frontend calls API endpoint
3. Backend validates and returns JWT token
4. Frontend stores token in localStorage
5. Token included in all subsequent API requests

### Chat Flow
1. User selects a user from sidebar
2. Frontend calls `POST /api/chat/conversations/with/:userId`
3. Backend creates/fetches conversation
4. Frontend joins Socket.io conversation room
5. Frontend loads message history via API
6. User sends message via Socket.io
7. Server saves message and broadcasts to participants
8. Frontend receives `message:new` event and updates UI

## Security Considerations

1. **Password Hashing**: Uses bcrypt with salt rounds (10)
2. **JWT Tokens**: Secure token-based authentication
3. **Protected Routes**: Backend routes require valid JWT
4. **Socket Authentication**: Socket connections verified with JWT
5. **Input Validation**: Server-side validation on all inputs
6. **CORS**: Configured to allow only frontend origin

## Environment Variables

### Backend (`backend/.env`)
- `PORT`: Server port (default: 5000)
- `NODE_ENV`: Environment (development/production)
- `CLIENT_ORIGIN`: Frontend URL for CORS
- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: Secret key for JWT signing
- `JWT_EXPIRES_IN`: Token expiration (default: 7d)

### Frontend (`frontend/.env`)
- `VITE_API_URL`: Backend API URL
- `VITE_SOCKET_URL`: Socket.io server URL

## Socket.io Rooms Strategy

1. **Personal Rooms**: `user:<userId>`
   - Each user has their own room
   - Used for notifications and cross-device updates

2. **Conversation Rooms**: `conversation:<conversationId>`
   - All participants in a conversation
   - Used for real-time message delivery

## Future Enhancements

- Conversation list with last message preview
- Typing indicators
- Read receipts
- Online/offline presence
- Message pagination
- File attachments
- Group chats
- Message search
- User profiles

