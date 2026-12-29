// Game rules and circle movement, independent of the DOM.
(function (root) {
  const CONFIG = {
    width: 960,
    height: 600,
    radius: 42,
    duration: 70, // seconds
    startSpeed: 140, // pixels per second
    endSpeed: 340,
    minStep: 180, // shortest distance between two waypoints
    windingMinStep: 120,
    windingMaxStep: 210,
    stageTwoStart: 30,
    stageThreeStart: 40,
    stageFourStart: 50,
    stageFiveStart: 60,
    stageThreeMinTurn: 2,
    stageThreeMaxTurn: 2.8,
    stageThreeMinStep: 130,
    stageThreeMaxStep: 220,
    largeRadius: 54,
    smallRadius: 24,
    smallTargetMultiplier: 2,
    stageFourMergeStart: 7,
    stageFourMergeDuration: 3,
    stageFiveWarpInterval: 2,
    stageFiveHiddenDuration: 0.25,
    comboInterval: 0.25, // seconds on target per combo
    basePoints: 10,
  };

  function randomPoint(from, rng, radius = CONFIG.radius) {
    const margin = radius;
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

  function warpPoint(from, rng) {
    const point = randomPoint(from, rng);
    if (Math.hypot(point.x - from.x, point.y - from.y) >= CONFIG.minStep) return point;
    return {
      x: from.x <= CONFIG.width / 2 ? CONFIG.width - CONFIG.radius : CONFIG.radius,
      y: from.y <= CONFIG.height / 2 ? CONFIG.height - CONFIG.radius : CONFIG.radius,
    };
  }

  function windingPoint(from, direction, rng) {
    const baseAngle = Math.atan2(direction.y, direction.x);
    const margin = CONFIG.radius;
    for (let i = 0; i < 20; i++) {
      const angle = baseAngle + (rng() - 0.5) * Math.PI * 0.8;
      const distance = CONFIG.windingMinStep + rng() * (CONFIG.windingMaxStep - CONFIG.windingMinStep);
      const point = {
        x: from.x + Math.cos(angle) * distance,
        y: from.y + Math.sin(angle) * distance,
      };
      if (
        point.x >= margin && point.x <= CONFIG.width - margin
        && point.y >= margin && point.y <= CONFIG.height - margin
      ) return point;
    }
    return randomPoint(from, rng);
  }

  function sharpTurnPoint(from, direction, rng) {
    const baseAngle = Math.atan2(direction.y, direction.x);
    for (let i = 0; i < 30; i++) {
      const sign = rng() < 0.5 ? -1 : 1;
      const turn = CONFIG.stageThreeMinTurn
        + rng() * (CONFIG.stageThreeMaxTurn - CONFIG.stageThreeMinTurn);
      const distance = CONFIG.stageThreeMinStep
        + rng() * (CONFIG.stageThreeMaxStep - CONFIG.stageThreeMinStep);
      const angle = baseAngle + sign * turn;
      const point = {
        x: from.x + Math.cos(angle) * distance,
        y: from.y + Math.sin(angle) * distance,
      };
      if (
        point.x >= CONFIG.radius && point.x <= CONFIG.width - CONFIG.radius
        && point.y >= CONFIG.radius && point.y <= CONFIG.height - CONFIG.radius
      ) return point;
    }
    return randomPoint(from, rng);
  }

  function branchPoint(from, direction, side, radius, rng) {
    const baseAngle = Math.atan2(direction.y, direction.x);
    for (let i = 0; i < 30; i++) {
      const angle = baseAngle + side * (0.55 + rng() * 0.45);
      const distance = CONFIG.windingMinStep + rng() * (CONFIG.windingMaxStep - CONFIG.windingMinStep);
      const point = {
        x: from.x + Math.cos(angle) * distance,
        y: from.y + Math.sin(angle) * distance,
      };
      if (
        point.x >= radius && point.x <= CONFIG.width - radius
        && point.y >= radius && point.y <= CONFIG.height - radius
      ) return point;
    }
    return randomPoint(from, rng, radius);
  }

  function createGame(rng = Math.random) {
    const circle = { x: CONFIG.width / 2, y: CONFIG.height / 2 };
    return {
      circle,
      next: randomPoint(circle, rng),
      targets: null,
      mergeState: null,
      stage: 1,
      circleVisible: true,
      warpState: null,
      elapsed: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      onTargetTime: 0,
      finished: false,
      rng,
    };
  }

  function targetAtPointer(game, pointer) {
    if (game.circleVisible === false) return null;
    const targets = game.targets || [{ ...game.circle, radius: CONFIG.radius, scoreMultiplier: 1 }];
    return [...targets]
      .sort((a, b) => a.radius - b.radius)
      .find((target) => Math.hypot(pointer.x - target.x, pointer.y - target.y) <= (target.radius || CONFIG.radius)) || null;
  }

  function isOnCircle(game, pointer, target = null) {
    if (target) {
      return Math.hypot(pointer.x - target.x, pointer.y - target.y) <= (target.radius || CONFIG.radius);
    }
    return Boolean(targetAtPointer(game, pointer));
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
      const direction = { x: dx, y: dy };
      if (game.stage === 2) game.next = windingPoint(game.circle, direction, game.rng);
      else if (game.stage === 3) game.next = sharpTurnPoint(game.circle, direction, game.rng);
      else game.next = randomPoint(game.circle, game.rng);
      distance -= remaining;
    }
  }

  function startStage(game, stage) {
    const direction = { x: game.next.x - game.circle.x, y: game.next.y - game.circle.y };
    game.stage = stage;
    if (stage === 2) {
      game.next = windingPoint(game.circle, direction, game.rng);
    } else if (stage === 3) {
      game.next = sharpTurnPoint(game.circle, direction, game.rng);
    } else if (stage === 4) {
      const large = {
        ...game.circle,
        radius: CONFIG.largeRadius,
        scoreMultiplier: 1,
        branchSide: -1,
      };
      const small = {
        ...game.circle,
        radius: CONFIG.smallRadius,
        scoreMultiplier: CONFIG.smallTargetMultiplier,
        branchSide: 1,
      };
      large.next = branchPoint(large, direction, large.branchSide, large.radius, game.rng);
      small.next = branchPoint(small, direction, small.branchSide, small.radius, game.rng);
      game.targets = [large, small];
      game.circle = large;
      game.next = large.next;
      game.mergeState = null;
    } else if (stage === 5) {
      const [large, small] = game.targets;
      game.circle = {
        x: (large.x + small.x) / 2,
        y: (large.y + small.y) / 2,
      };
      game.targets = null;
      game.next = randomPoint(game.circle, game.rng);
      game.circleVisible = true;
      game.warpState = {
        phase: "visible",
        remaining: CONFIG.stageFiveWarpInterval - CONFIG.stageFiveHiddenDuration,
      };
    }
  }

  function moveTarget(target, distance, rng) {
    while (distance > 0) {
      const dx = target.next.x - target.x;
      const dy = target.next.y - target.y;
      const remaining = Math.hypot(dx, dy);
      if (remaining > distance) {
        target.x += (dx / remaining) * distance;
        target.y += (dy / remaining) * distance;
        return;
      }
      target.x = target.next.x;
      target.y = target.next.y;
      target.next = branchPoint(target, { x: dx, y: dy }, target.branchSide, target.radius, rng);
      distance -= remaining;
    }
  }

  function startMerge(game) {
    const [large, small] = game.targets;
    game.mergeState = {
      large: { x: large.x, y: large.y },
      small: { x: small.x, y: small.y },
      center: { x: (large.x + small.x) / 2, y: (large.y + small.y) / 2 },
      elapsed: 0,
    };
    large.next = game.mergeState.center;
    small.next = game.mergeState.center;
  }

  function moveBranchTargets(game, dt) {
    const mergeAt = CONFIG.stageFourStart + CONFIG.stageFourMergeStart;
    const startElapsed = game.elapsed - dt;
    const splitTime = Math.max(0, Math.min(dt, mergeAt - startElapsed));
    const speed = CONFIG.startSpeed + (CONFIG.endSpeed - CONFIG.startSpeed) * (game.elapsed / CONFIG.duration);

    if (splitTime > 0) {
      for (const target of game.targets) moveTarget(target, speed * splitTime, game.rng);
    }

    const mergeTime = dt - splitTime;
    if (mergeTime <= 0) return;
    if (!game.mergeState) startMerge(game);
    const state = game.mergeState;
    state.elapsed = Math.min(CONFIG.stageFourMergeDuration, state.elapsed + mergeTime);
    const progress = state.elapsed / CONFIG.stageFourMergeDuration;
    const eased = progress * progress * (3 - 2 * progress);
    const starts = [state.large, state.small];
    game.targets.forEach((target, index) => {
      target.x = starts[index].x + (state.center.x - starts[index].x) * eased;
      target.y = starts[index].y + (state.center.y - starts[index].y) * eased;
    });
  }

  function moveWarpStage(game, dt) {
    let remaining = dt;
    while (remaining > 0) {
      const state = game.warpState;
      const step = Math.min(remaining, state.remaining);
      if (state.phase === "visible") moveCircle(game, step);
      state.remaining -= step;
      remaining -= step;

      if (state.remaining <= 1e-9) {
        if (state.phase === "visible") {
          state.phase = "hidden";
          state.remaining = CONFIG.stageFiveHiddenDuration;
          state.destination = warpPoint(game.circle, game.rng);
          game.circleVisible = false;
        } else {
          game.circle = state.destination;
          game.next = randomPoint(game.circle, game.rng);
          state.phase = "visible";
          state.remaining = CONFIG.stageFiveWarpInterval - CONFIG.stageFiveHiddenDuration;
          state.destination = null;
          game.circleVisible = true;
        }
      }
    }
  }

  // pointer is { x, y, holding } in game coordinates.
  function update(game, dt, pointer) {
    if (game.finished) return;
    dt = Math.max(0, Math.min(dt, CONFIG.duration - game.elapsed));
    let remaining = dt;
    while (remaining > 0) {
      const nextStart = game.stage === 1 ? CONFIG.stageTwoStart
        : game.stage === 2 ? CONFIG.stageThreeStart
          : game.stage === 3 ? CONFIG.stageFourStart
            : game.stage === 4 ? CONFIG.stageFiveStart
              : CONFIG.duration;
      const step = Math.min(remaining, Math.max(0, nextStart - game.elapsed));
      if (step > 0) {
        game.elapsed += step;
        if (game.stage === 4) moveBranchTargets(game, step);
        else if (game.stage === 5) moveWarpStage(game, step);
        else moveCircle(game, step);
        remaining -= step;
      }
      if (game.stage < 5 && game.elapsed >= nextStart - 1e-9) {
        startStage(game, game.stage + 1);
      } else {
        break;
      }
    }

    if (pointer.holding) {
      const target = targetAtPointer(game, pointer);
      if (target) {
        game.onTargetTime += dt;
        while (game.onTargetTime >= CONFIG.comboInterval) {
          game.onTargetTime -= CONFIG.comboInterval;
          game.combo += 1;
          game.maxCombo = Math.max(game.maxCombo, game.combo);
          game.score += (CONFIG.basePoints + game.combo) * (target.scoreMultiplier || 1);
        }
      } else {
        game.combo = 0;
        game.onTargetTime = 0;
      }
    }

    if (game.elapsed >= CONFIG.duration - 1e-9) game.finished = true;
  }

  const api = { CONFIG, createGame, isOnCircle, targetAtPointer, update };
  if (typeof module !== "undefined") module.exports = api;
  else root.FollowCircle = api;
})(this);
