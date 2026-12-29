// Canvas rendering for the active game state.
(function (root) {
  function createRenderer(canvas, config, isOnCircle) {
    const context = canvas.getContext("2d");

    function drawCircle(position, fill, stroke, dash, radius = config.radius) {
      context.beginPath();
      context.arc(position.x, position.y, radius, 0, Math.PI * 2);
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

      if (game.circleVisible === false) {
        if (game.warpState && game.warpState.destination) {
          drawCircle(game.warpState.destination, "rgba(56, 189, 248, 0.16)", "#38bdf8", [6, 8]);
        }
        return;
      }

      if (game.targets) {
        for (const target of game.targets) {
          context.beginPath();
          context.moveTo(target.x, target.y);
          context.lineTo(target.next.x, target.next.y);
          context.strokeStyle = "rgba(148, 163, 184, 0.35)";
          context.lineWidth = 2;
          context.stroke();
          drawCircle(target.next, null, target.scoreMultiplier > 1 ? "#facc15" : "#94a3b8", [8, 8], target.radius);

          const tracking = pointer.holding && isOnCircle(game, pointer, target);
          const fill = tracking ? "#4ade80" : target.scoreMultiplier > 1 ? "#facc15" : "#38bdf8";
          drawCircle(target, fill, "#eef2ff", [], target.radius);
          if (target.scoreMultiplier > 1) {
            context.fillStyle = "#0f172a";
            context.font = `bold ${Math.max(14, Math.round(target.radius * 0.7))}px system-ui`;
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.fillText(`${target.scoreMultiplier}×`, target.x, target.y);
          }
        }
      } else {
        context.beginPath();
        context.moveTo(game.circle.x, game.circle.y);
        context.lineTo(game.next.x, game.next.y);
        context.strokeStyle = "rgba(148, 163, 184, 0.35)";
        context.lineWidth = 2;
        context.stroke();
        drawCircle(game.next, null, "#94a3b8", [8, 8]);

        const tracking = pointer.holding && isOnCircle(game, pointer);
        drawCircle(game.circle, tracking ? "#4ade80" : "#38bdf8", "#eef2ff", []);
      }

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