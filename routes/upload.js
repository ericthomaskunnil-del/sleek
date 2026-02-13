const express = require('express');
const multer = require('multer');
const path = require('path');
const db = require('../db');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../public/uploads'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, req.session.user.id + ext);
  }
});

const upload = multer({ storage });

router.post('/profile-photo', upload.single('photo'), async (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: 'Not logged in' });
  const user = await db.getUserById(req.session.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const ext = path.extname(req.file.originalname);
  const filename = req.session.user.id + ext;
  await db.updateUser(user.id, { photo: filename });
  res.json({ ok: true, filename });
});

module.exports = router;
