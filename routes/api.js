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
    res.json({ ok: true, liked: result.liked, likes: result.likes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

module.exports = router;
