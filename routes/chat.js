const express = require('express');
const router = express.Router();
const db = require('../db');
const fs = require('fs').promises;
const path = require('path');

const MSG_PATH = path.join(__dirname, '../data/messages.json');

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

// List chats with mutual matches
// List chats with all liked users
router.get('/', async (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  const user = await db.getUserById(req.session.user.id);
  const likedUsers = await db.getLikedUsers(user.id);
  res.render('chat', { user, likedUsers });
});

// Chat with a specific user
router.get('/:id', async (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  const user = await db.getUserById(req.session.user.id);
  const target = await db.getUserById(req.params.id);
  if (!target) return res.status(404).send('User not found');
  // Only allow if user has liked the target
  if (!(user.likes || []).includes(target.id)) {
    return res.status(403).send('You can only message users you have liked.');
  }
  const messages = (await readMessages()).filter(m =>
    (m.from === user.id && m.to === target.id) || (m.from === target.id && m.to === user.id)
  );
  res.render('chat_room', { user, target, messages });
});

// Send a message
router.post('/:id', async (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: 'Not logged in' });
  const user = await db.getUserById(req.session.user.id);
  const target = await db.getUserById(req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (!(user.likes || []).includes(target.id)) {
    return res.status(403).json({ error: 'You can only message users you have liked.' });
  }
  const messages = await readMessages();
  const msg = {
    from: user.id,
    to: target.id,
    text: req.body.text,
    ts: new Date().toISOString()
  };
  messages.push(msg);
  await writeMessages(messages);
  res.json({ ok: true });
});

module.exports = router;
