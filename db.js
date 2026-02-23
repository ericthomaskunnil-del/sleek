const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DATA_PATH = path.join(__dirname, 'data', 'users.json');

async function readData() {
  try {
    const content = await fs.readFile(DATA_PATH, 'utf8');
    return JSON.parse(content);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return { users: [] };
    }
    throw err;
  }
}

async function writeData(data) {
  await fs.mkdir(path.join(__dirname, 'data'), { recursive: true });
  await fs.writeFile(DATA_PATH, JSON.stringify(data, null, 2), 'utf8');
}

async function addUser({ name, email, passwordHash, bio, age, gender }) {
  const data = await readData();
  const user = {
    id: uuidv4(),
    name,
    email,
    passwordHash,
    bio: bio || '',
    age: age || null,
    gender: gender || 'unspecified',
    interests: [],
    createdAt: new Date().toISOString()
  };
  data.users.push(user);
  await writeData(data);
  return user;
}

async function findUserByEmail(email) {
  const data = await readData();
  return data.users.find(u => u.email.toLowerCase() === (email || '').toLowerCase());
}

async function getUserById(id) {
  const data = await readData();
  return data.users.find(u => u.id === id);
}

async function updateUser(id, patch) {
  const data = await readData();
  const idx = data.users.findIndex(u => u.id === id);
  if (idx === -1) return null;
  // If interests is a string, convert to array
  let patchCopy = { ...patch };
  if (typeof patchCopy.interests === 'string') {
    patchCopy.interests = patchCopy.interests.split(',').map(s => s.trim()).filter(Boolean);
  }
  data.users[idx] = { ...data.users[idx], ...patchCopy };
  await writeData(data);
  return data.users[idx];
}

async function getAllUsers(excludeId) {
  const data = await readData();
  return data.users.filter(u => u.id !== excludeId);
}

async function toggleLike(userId, targetId) {
  const data = await readData();
  const user = data.users.find(u => u.id === userId);
  if (!user) return null;
  user.likes = user.likes || [];
  const idx = user.likes.indexOf(targetId);
  let liked = false;
  if (idx === -1) {
    user.likes.push(targetId);
    liked = true;
  } else {
    user.likes.splice(idx, 1);
    liked = false;
  }
  await writeData(data);
  return { liked, likes: user.likes };
}

async function getLikedUsers(userId) {
  const data = await readData();
  const user = data.users.find(u => u.id === userId);
  if (!user) return [];
  user.likes = user.likes || [];
  return data.users.filter(u => user.likes.includes(u.id));
}

async function getWhoLikedMe(userId) {
  const data = await readData();
  return data.users.filter(u => u.id !== userId && Array.isArray(u.likes) && u.likes.includes(userId));
}

async function checkMutualMatch(userId, targetId) {
  const data = await readData();
  const user = data.users.find(u => u.id === userId);
  const target = data.users.find(u => u.id === targetId);
  if (!user || !target) return false;
  return (user.likes || []).includes(targetId) && (target.likes || []).includes(userId);
}

module.exports = {
  readData,
  writeData,
  addUser,
  findUserByEmail,
  getUserById,
  updateUser,
  getAllUsers,
  toggleLike,
  getLikedUsers,
  getWhoLikedMe,
  checkMutualMatch
};

