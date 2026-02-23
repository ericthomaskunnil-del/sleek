const express = require('express');
const router = express.Router();
const db = require('../db');

// Toggle like for the current session user
router.post('/like', async (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: 'Not authenticated' });
  const { targetId } = req.body;
  if (!targetId) return res.status(400).json({ error: 'targetId required' });
  try {
    const result = await db.toggleLike(req.session.user.id, targetId);
    if (result === null) return res.status(404).json({ error: 'User not found' });

    // Check for mutual match
    let mutualMatch = false;
    let matchedUser = null;
    if (result.liked) {
      mutualMatch = await db.checkMutualMatch(req.session.user.id, targetId);
      if (mutualMatch) {
        matchedUser = await db.getUserById(targetId);
        if (matchedUser) {
          matchedUser = { id: matchedUser.id, name: matchedUser.name, photo: matchedUser.photo || null };
        }
      }
    }

    res.json({ ok: true, liked: result.liked, likes: result.likes, mutualMatch, matchedUser });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

// Get notifications (who liked me)
router.get('/notifications', async (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: 'Not authenticated' });
  try {
    const likers = await db.getWhoLikedMe(req.session.user.id);
    const user = await db.getUserById(req.session.user.id);
    const myLikes = (user && user.likes) || [];

    const notifications = likers.map(u => ({
      id: u.id,
      name: u.name,
      photo: u.photo || null,
      mutual: myLikes.includes(u.id),
      likedAt: u.createdAt
    }));

    res.json({ ok: true, count: notifications.length, notifications });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

module.exports = router;
