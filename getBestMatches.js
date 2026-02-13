// Suggest best matches based on age, gender, and shared interests
async function getBestMatches(userId, limit = 10) {
  const db = require('./db');
  const user = await db.getUserById(userId);
  if (!user) return [];
  const all = await db.getAllUsers(userId);
  // Score: +2 for same gender preference, +2 for age within 3 years, +1 per shared interest
  return all
    .map(u => {
      let score = 0;
      if (user.gender && u.gender && user.gender === u.gender) score += 2;
      if (user.age && u.age && Math.abs(user.age - u.age) <= 3) score += 2;
      if (Array.isArray(user.interests) && Array.isArray(u.interests)) {
        const shared = user.interests.filter(i => u.interests.includes(i));
        score += shared.length;
      }
      return { ...u, _score: score };
    })
    .sort((a, b) => b._score - a._score)
    .slice(0, limit);
}

module.exports = getBestMatches;
