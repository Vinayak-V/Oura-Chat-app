## Oura Chat (React + Express + Socket.io + MongoDB)

Beginner-friendly, production-structured real-time chat application:

- **Backend**: Node.js, Express, MongoDB (Mongoose), JWT auth, bcrypt password hashing, Socket.io
- **Frontend**: React (Vite), Tailwind CSS, axios, socket.io-client

### Features

✅ User registration & login with JWT authentication  
✅ One-to-one real-time chat  
✅ Send & receive messages instantly via Socket.io  
✅ Messages stored in MongoDB  
✅ Auto-scrolling message list  
✅ Modern, responsive UI with Tailwind CSS  
✅ Protected routes  
✅ Loading states & error handling  

---

## Folder structure

```text
Oura-Chat-app/
  backend/
    src/
      app.js
      index.js
      config/
        db.js
      middleware/
        auth.js
      models/
        User.js
        Conversation.js
        Message.js
      routes/
        auth.routes.js
        chat.routes.js
      sockets/
        index.js
      utils/
        jwt.js
    env.sample
    package.json

  frontend/
    src/
      components/
        chat/
          ChatWindow.jsx
          MessageInput.jsx
          MessageList.jsx
          Sidebar.jsx
      pages/
        ChatPage.jsx
        LoginPage.jsx
        RegisterPage.jsx
      shared/
        ProtectedRoute.jsx
      state/
        AuthContext.jsx
      utils/
        api.js
        socket.js
      App.jsx
      main.jsx
      index.css
    env.sample
    package.json

  docker-compose.yml
  package.json
```

---

## Step-by-step setup (local dev)

### 1) Prerequisites

- Node.js **v18+** (you have Node installed already)
- MongoDB (either local MongoDB/Atlas, or Docker)

### 2) Start MongoDB (choose one)

- **Option A: Docker (recommended)**

```bash
docker compose up -d
```

- **Option B: MongoDB local / Atlas**
  - Use your own connection string in backend `.env`

### 3) Backend environment variables

Create a file at `backend/.env` (copy/paste from `backend/env.sample`):

```bash
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/oura_chat
JWT_SECRET=replace_me_with_a_long_random_secret
JWT_EXPIRES_IN=7d
```

### 4) Frontend environment variables

Create a file at `frontend/.env` (copy/paste from `frontend/env.sample`):

```bash
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
```

### 5) Install dependencies

From the repo root:

```bash
# Install root dependencies (concurrently)
npm install

# Install backend dependencies
npm install -w backend

# Install frontend dependencies
npm install -w frontend
```

**Or use the convenience script:**
```bash
npm run install:all
```

### 6) Run both apps

From the repo root:

```bash
npm run dev
```

This will start both backend and frontend concurrently:
- **Backend**: `http://localhost:5000`
- **Frontend**: `http://localhost:5173`

**Or run separately:**
```bash
# Backend only
npm run dev:backend

# Frontend only
npm run dev:frontend
```

### 7) Test the application

1. Open `http://localhost:5173` in your browser
2. Register a new account (or login if you already have one)
3. You'll see a list of other users in the sidebar
4. Click on a user to start a conversation
5. Send messages and see them appear in real-time!

---

## Database schema (MongoDB / Mongoose)

### `users`

- **name**: string (required)
- **email**: string (required, unique, lowercase)
- **passwordHash**: string (required)
- **createdAt / updatedAt**: timestamps

### `conversations`

1-to-1 thread:

- **participants**: `[ObjectId<User>]` (for MVP exactly 2 users)
- **lastMessageAt**: Date
- **createdAt / updatedAt**

### `messages`

- **conversationId**: `ObjectId<Conversation>` (indexed)
- **senderId**: `ObjectId<User>` (indexed)
- **text**: string
- **createdAt / updatedAt**

---

## Backend API overview

### Auth

- **POST** `/api/auth/register` `{ name, email, password }` → `{ token, user }`
- **POST** `/api/auth/login` `{ email, password }` → `{ token, user }`
- **GET** `/api/auth/me` (Bearer token) → `{ user }`

### Chat (protected)

- **GET** `/api/chat/users` → sidebar user list
- **POST** `/api/chat/conversations/with/:userId` → create/get a 1:1 conversation
- **GET** `/api/chat/conversations/:conversationId/messages` → fetch last messages

---

## Socket.io event flow (real-time messages)

### 1) Connect with JWT

Frontend connects like:

- `io(SOCKET_URL, { auth: { token } })`

Backend verifies token on connect. If valid:

- Server joins you to a **personal room**: `user:<myUserId>`
- Server emits: **`auth:ok`**

### 2) Join a conversation room

When you open a chat screen:

- Client emits: **`conversation:join`** `{ conversationId }`
- Server checks you are a participant, then joins you to: `conversation:<conversationId>`

### 3) Send a message

- Client emits: **`message:send`** `{ conversationId, text }`
- Server:
  - validates membership
  - saves message to MongoDB
  - emits **`message:new`** to:
    - `conversation:<conversationId>` (open chat windows)
    - `user:<participantId>` (notifications/badges later)

### 4) Receive a message

- Client listens for **`message:new`**
- If the message belongs to the active conversation, append it to the UI.

---

## Notes / next steps (after MVP)

- Conversation list + last message preview
- Typing indicator (`typing:start` / `typing:stop`)
- Read receipts (`message:read`)
- Presence (online/offline)
- Message pagination + indexes improvements


