// Game flow and module wiring.
(function () {
  const { CONFIG, createGame, isOnCircle, update } = window.FollowCircle;
  const { createPointerInput } = window.FollowCircleInput;
  const { createRenderer } = window.FollowCircleRenderer;
  const { createScoreStore } = window.FollowCircleScoreStore;
  const COUNTDOWN = 3;
  const IDLE_RESET_MS = 30000;
  const SCORES_KEY = "followCircleScores";

  const $ = (id) => document.getElementById(id);
  const canvas = $("canvas");
  const input = createPointerInput(canvas, CONFIG);
  const pointer = input.pointer;
  const renderer = createRenderer(canvas, CONFIG, isOnCircle);
  const scoreStore = createScoreStore(() => window.localStorage, SCORES_KEY);

  let game = null;
  let countdown = 0;
  let lastFrame = 0;
  let idleTimer = 0;

  function draw() {
    renderer.draw(game, pointer, countdown);
  }

  function showStats() {
    $("time").textContent = Math.ceil(CONFIG.duration - (game ? game.elapsed : 0));
    $("score").textContent = game ? game.score : 0;
    $("combo").textContent = game ? game.combo : 0;
  }

  function showTitle() {
    clearTimeout(idleTimer);
    game = null;
    showStats();
    draw();
    $("result-screen").hidden = true;
    $("title-screen").hidden = false;
  }

  function showResult() {
    $("final-score").textContent = game.score;
    $("final-combo").textContent = game.maxCombo;
    $("leaderboard").replaceChildren(
      ...scoreStore.saveScore(game.score).map((score) => {
        const item = document.createElement("li");
        item.textContent = score;
        return item;
      }),
    );
    $("result-screen").hidden = false;
    idleTimer = setTimeout(showTitle, IDLE_RESET_MS);
  }

  function frame(now) {
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    if (countdown > 0) countdown -= dt;
    else update(game, dt, pointer);
    showStats();
    draw();
    if (game.finished) showResult();
    else requestAnimationFrame(frame);
  }

  function start() {
    game = createGame();
    countdown = COUNTDOWN;
    $("title-screen").hidden = true;
    lastFrame = performance.now();
    requestAnimationFrame(frame);
  }

  $("start-button").addEventListener("click", start);
  $("next-button").addEventListener("click", showTitle);
})();
