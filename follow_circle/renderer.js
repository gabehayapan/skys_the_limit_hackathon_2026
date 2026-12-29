// Canvas rendering for the active game state.
(function (root) {
  function createRenderer(canvas, config, isOnCircle) {
    const context = canvas.getContext("2d");

    function drawCircle(position, fill, stroke, dash) {
      context.beginPath();
      context.arc(position.x, position.y, config.radius, 0, Math.PI * 2);
      context.setLineDash(dash);
      context.lineWidth = 3;
      if (fill) {
        context.fillStyle = fill;
        context.fill();
      }
      context.strokeStyle = stroke;
      context.stroke();
      context.setLineDash([]);
    }

    function draw(game, pointer, countdown) {
      context.clearRect(0, 0, config.width, config.height);
      if (!game) return;

      context.beginPath();
      context.moveTo(game.circle.x, game.circle.y);
      context.lineTo(game.next.x, game.next.y);
      context.strokeStyle = "rgba(148, 163, 184, 0.35)";
      context.lineWidth = 2;
      context.stroke();
      drawCircle(game.next, null, "#94a3b8", [8, 8]);

      const tracking = pointer.holding && isOnCircle(game, pointer);
      drawCircle(game.circle, tracking ? "#4ade80" : "#38bdf8", "#eef2ff", []);

      if (countdown > 0) {
        context.fillStyle = "#eef2ff";
        context.font = "bold 120px system-ui";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(Math.ceil(countdown), config.width / 2, config.height / 4);
      }
    }

    return { draw };
  }

  const api = { createRenderer };
  if (typeof module !== "undefined") module.exports = api;
  else root.FollowCircleRenderer = api;
})(typeof window !== "undefined" ? window : globalThis);