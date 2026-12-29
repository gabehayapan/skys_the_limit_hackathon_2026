// Local top-score persistence, isolated from the game and DOM.
(function (root) {
  function createScoreStore(storageProvider, key, limit = 5) {
    function storage() {
      return typeof storageProvider === "function" ? storageProvider() : storageProvider;
    }

    function loadScores() {
      try {
        const scores = JSON.parse(storage().getItem(key));
        return Array.isArray(scores) ? scores : [];
      } catch {
        return [];
      }
    }

    function saveScore(score) {
      const scores = [...loadScores(), score].sort((a, b) => b - a).slice(0, limit);
      try {
        storage().setItem(key, JSON.stringify(scores));
      } catch {
        // Storage can be unavailable (private mode); the game still works.
      }
      return scores;
    }

    return { loadScores, saveScore };
  }

  const api = { createScoreStore };
  if (typeof module !== "undefined") module.exports = api;
  else root.FollowCircleScoreStore = api;
})(typeof window !== "undefined" ? window : globalThis);