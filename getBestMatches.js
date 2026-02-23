// Enhanced matching algorithm with weighted multi-factor scoring
async function getBestMatches(userId, limit = 10, excludeLiked = false) {
  const db = require('./db');
  const user = await db.getUserById(userId);
  if (!user) return [];
  const all = await db.getAllUsers(userId);

  // Optionally filter out users already liked (for swipe deck)
  let candidates = all;
  if (excludeLiked) {
    const userLikes = user.likes || [];
    candidates = all.filter(u => !userLikes.includes(u.id));
  }

  return candidates
    .map(u => {
      let score = 0;
      const maxScore = 15; // theoretical max for percentage calc

      // Shared interests (highest weight: up to 6 points)
      if (Array.isArray(user.interests) && Array.isArray(u.interests) &&
        user.interests.length > 0 && u.interests.length > 0) {
        const userInterests = user.interests.map(i => i.toLowerCase().trim());
        const targetInterests = u.interests.map(i => i.toLowerCase().trim());
        const shared = userInterests.filter(i => targetInterests.includes(i));
        score += Math.min(shared.length * 2, 6);
      }

      // Age proximity (up to 4 points: within 2 years = 4, within 5 = 2, within 8 = 1)
      if (user.age && u.age) {
        const ageDiff = Math.abs(Number(user.age) - Number(u.age));
        if (ageDiff <= 2) score += 4;
        else if (ageDiff <= 5) score += 2;
        else if (ageDiff <= 8) score += 1;
      }

      // Bio keyword overlap (up to 3 points)
      if (user.bio && u.bio) {
        const getWords = (text) => text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 3);
        const userWords = getWords(user.bio);
        const targetWords = getWords(u.bio);
        const overlap = userWords.filter(w => targetWords.includes(w));
        score += Math.min(overlap.length, 3);
      }

      // Activity recency bonus (up to 2 points)
      if (u.createdAt) {
        const daysSinceJoin = (Date.now() - new Date(u.createdAt).getTime()) / (1000 * 60 * 60 * 24);
        if (daysSinceJoin <= 7) score += 2;
        else if (daysSinceJoin <= 30) score += 1;
      }

      // Mutual interest bonus: if they liked you, boost
      if (Array.isArray(u.likes) && u.likes.includes(userId)) {
        score += 3;
      }

      const compatibilityPct = Math.min(Math.round((score / maxScore) * 100), 99);

      return { ...u, _score: score, compatibilityPct };
    })
    .sort((a, b) => b._score - a._score)
    .slice(0, limit);
}

module.exports = getBestMatches;
