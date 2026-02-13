const express = require('express');
const path = require('path');
const session = require('express-session');
const routes = require('./routes');
const upload = require('./routes/upload');
const chat = require('./routes/chat');

const app = express();

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.use(session({
  secret: 'replace-with-secure-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false }
}));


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

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Sleek Dating App running on http://localhost:${PORT}`);
});
