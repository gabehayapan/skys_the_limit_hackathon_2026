// Game rules and circle movement, independent of the DOM.
(function (root) {
  const CONFIG = {
    width: 960,
    height: 600,
    radius: 42,
    duration: 60, // seconds
    startSpeed: 140, // pixels per second
    endSpeed: 340,
    minStep: 180, // shortest distance between two waypoints
    comboInterval: 0.25, // seconds on target per combo
    basePoints: 10,
  };

  function randomPoint(from, rng) {
    const margin = CONFIG.radius;
    let point;
    for (let i = 0; i < 20; i++) {
      point = {
        x: margin + rng() * (CONFIG.width - margin * 2),
        y: margin + rng() * (CONFIG.height - margin * 2),
      };
      if (Math.hypot(point.x - from.x, point.y - from.y) >= CONFIG.minStep) break;
    }
    return point;
  }

  function createGame(rng = Math.random) {
    const circle = { x: CONFIG.width / 2, y: CONFIG.height / 2 };
    return {
      circle,
      next: randomPoint(circle, rng),
      elapsed: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      onTargetTime: 0,
      finished: false,
      rng,
    };
  }

  function isOnCircle(game, pointer) {
    return Math.hypot(pointer.x - game.circle.x, pointer.y - game.circle.y) <= CONFIG.radius;
  }

  function moveCircle(game, dt) {
    const progress = game.elapsed / CONFIG.duration;
    let distance = (CONFIG.startSpeed + (CONFIG.endSpeed - CONFIG.startSpeed) * progress) * dt;
    while (distance > 0) {
      const dx = game.next.x - game.circle.x;
      const dy = game.next.y - game.circle.y;
      const remaining = Math.hypot(dx, dy);
      if (remaining > distance) {
        game.circle.x += (dx / remaining) * distance;
        game.circle.y += (dy / remaining) * distance;
        return;
      }
      game.circle.x = game.next.x;
      game.circle.y = game.next.y;
      game.next = randomPoint(game.circle, game.rng);
      distance -= remaining;
    }
  }

  // pointer is { x, y, holding } in game coordinates.
  function update(game, dt, pointer) {
    if (game.finished) return;
    dt = Math.min(dt, CONFIG.duration - game.elapsed);
    game.elapsed += dt;
    moveCircle(game, dt);

    if (pointer.holding) {
      if (isOnCircle(game, pointer)) {
        game.onTargetTime += dt;
        while (game.onTargetTime >= CONFIG.comboInterval) {
          game.onTargetTime -= CONFIG.comboInterval;
          game.combo += 1;
          game.maxCombo = Math.max(game.maxCombo, game.combo);
          game.score += CONFIG.basePoints + game.combo;
        }
      } else {
        game.combo = 0;
        game.onTargetTime = 0;
      }
    }

    if (game.elapsed >= CONFIG.duration - 1e-9) game.finished = true;
  }

  const api = { CONFIG, createGame, isOnCircle, update };
  if (typeof module !== "undefined") module.exports = api;
  else root.FollowCircle = api;
})(this);
