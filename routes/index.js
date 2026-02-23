const express = require('express');
const router = express.Router();
const auth = require('./auth');
const db = require('../db');
const api = require('./api');
const dashboard = require('./dashboard');

router.use('/', auth);
router.use('/api', api);
router.use('/dashboard', dashboard);

router.get('/', async (req, res) => {
  const user = req.session.user ? await db.getUserById(req.session.user.id) : null;
  const all = await db.getAllUsers(user ? user.id : null);
  const matches = all.slice(0, 6);
  res.render('index', { user, matches });
});

router.get('/profile', async (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  const user = await db.getUserById(req.session.user.id);
  res.render('profile', { user });
});

router.post('/profile', async (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  const { name, bio, age, gender, interests } = req.body;
  await db.updateUser(req.session.user.id, { name, bio, age, gender, interests });
  res.redirect('/profile?saved=1');
});

router.get('/matches', async (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  const getBestMatches = require('../getBestMatches');
  let matches = await getBestMatches(req.session.user.id, 30);
  const { age, gender, interest } = req.query;
  let filter = {};
  if (age) {
    matches = matches.filter(m => m.age && m.age == age);
    filter.age = age;
  }
  if (gender) {
    matches = matches.filter(m => m.gender === gender);
    filter.gender = gender;
  }
  if (interest) {
    matches = matches.filter(m => Array.isArray(m.interests) && m.interests.some(i => i.toLowerCase().includes(interest.toLowerCase())));
    filter.interest = interest;
  }
  matches = matches.slice(0, 10);
  res.render('matches', { user: req.session.user, matches, filter });
});

// Swipe page
router.get('/swipe', async (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  const getBestMatches = require('../getBestMatches');
  const user = await db.getUserById(req.session.user.id);
  const matches = await getBestMatches(req.session.user.id, 20, true);
  res.render('swipe', { user, matches });
});

// Who Liked Me page
router.get('/liked-me', async (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  const user = await db.getUserById(req.session.user.id);
  const likers = await db.getWhoLikedMe(req.session.user.id);
  const myLikes = (user && user.likes) || [];
  const likersWithMutual = likers.map(u => ({ ...u, isMutual: myLikes.includes(u.id) }));
  res.render('liked_me', { user, likers: likersWithMutual });
});

router.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

module.exports = router;
