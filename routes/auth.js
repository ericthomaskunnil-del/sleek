const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../db');

router.get('/signup', (req, res) => {
  res.render('signup', { error: null, values: {} });
});

router.post('/signup', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.render('signup', { error: 'All fields required', values: req.body });
  const existing = await db.findUserByEmail(email);
  if (existing) return res.render('signup', { error: 'Email already registered', values: req.body });
  const hash = bcrypt.hashSync(password, 10);
  const user = await db.addUser({ name, email, passwordHash: hash });
  req.session.user = { id: user.id, name: user.name, email: user.email };
  res.redirect('/profile');
});

router.get('/login', (req, res) => {
  res.render('login', { error: null });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.render('login', { error: 'Email and password required' });
  const user = await db.findUserByEmail(email);
  if (!user) return res.render('login', { error: 'Invalid credentials' });
  const ok = bcrypt.compareSync(password, user.passwordHash);
  if (!ok) return res.render('login', { error: 'Invalid credentials' });
  req.session.user = { id: user.id, name: user.name, email: user.email };
  res.redirect('/');
});

module.exports = router;
