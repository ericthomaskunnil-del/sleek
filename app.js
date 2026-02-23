const express = require('express');
const path = require('path');
const session = require('express-session');
const http = require('http');
const { Server } = require('socket.io');
const routes = require('./routes');
const upload = require('./routes/upload');
const chat = require('./routes/chat');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

const sessionMiddleware = session({
  secret: 'replace-with-secure-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false }
});

app.use(sessionMiddleware);

// DEV AUTO-LOGIN: If not logged in, auto-login as Demo User (for dev only)
app.use(async (req, res, next) => {
  if (!req.session.user) {
    const db = require('./db');
    const demo = await db.findUserByEmail('demo@demo');
    if (demo) {
      req.session.user = { id: demo.id, name: demo.name, email: demo.email };
    }
  }
  next();
});

app.use('/', routes);
app.use('/upload', upload);
app.use('/chat', chat);

// Socket.io: share Express session
io.engine.use(sessionMiddleware);

// Real-time chat with Socket.io
const fs = require('fs').promises;
const MSG_PATH = path.join(__dirname, 'data', 'messages.json');

async function readMessages() {
  try {
    const content = await fs.readFile(MSG_PATH, 'utf8');
    return JSON.parse(content).messages;
  } catch {
    return [];
  }
}

async function writeMessages(messages) {
  await fs.writeFile(MSG_PATH, JSON.stringify({ messages }, null, 2), 'utf8');
}

io.on('connection', (socket) => {
  const req = socket.request;
  const sessionUser = req.session && req.session.user;
  if (!sessionUser) {
    socket.disconnect();
    return;
  }

  // Join a room for this user so we can send them direct messages
  socket.join(`user:${sessionUser.id}`);

  // Join a specific chat room
  socket.on('join', (data) => {
    if (data && data.roomId) {
      socket.join(`chat:${data.roomId}`);
    }
  });

  // Handle incoming message
  socket.on('message', async (data) => {
    if (!data || !data.to || !data.text || !data.text.trim()) return;
    const msg = {
      from: sessionUser.id,
      fromName: sessionUser.name,
      to: data.to,
      text: data.text.trim(),
      ts: new Date().toISOString()
    };

    // Persist message
    try {
      const messages = await readMessages();
      messages.push(msg);
      await writeMessages(messages);
    } catch (err) {
      console.error('Error saving message:', err);
    }

    // Build room ID (sorted pair)
    const roomId = [sessionUser.id, data.to].sort().join('__');

    // Broadcast to room
    io.to(`chat:${roomId}`).emit('message', msg);
  });

  // Typing indicator
  socket.on('typing', (data) => {
    if (!data || !data.roomId) return;
    socket.to(`chat:${data.roomId}`).emit('typing', {
      userId: sessionUser.id,
      name: sessionUser.name
    });
  });

  socket.on('stopTyping', (data) => {
    if (!data || !data.roomId) return;
    socket.to(`chat:${data.roomId}`).emit('stopTyping', {
      userId: sessionUser.id
    });
  });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`Sleek Dating App running on http://localhost:${PORT}`);
});
