const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', async (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  const user = await db.getUserById(req.session.user.id);
  const likedUsers = await db.getLikedUsers(req.session.user.id);
  const stats = {
    totalUsers: (await db.getAllUsers()).length,
    totalLikes: (user && user.likes) ? user.likes.length : 0
  };
  res.render('dashboard', { user, likedUsers, stats });
});

module.exports = router;
