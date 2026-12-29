// Pointer input translated into game coordinates.
(function (root) {
  function createPointerInput(canvas, config, target = root) {
    const pointer = { x: 0, y: 0, holding: false };

    function readPointer(event) {
      const box = canvas.getBoundingClientRect();
      pointer.x = ((event.clientX - box.left) / box.width) * config.width;
      pointer.y = ((event.clientY - box.top) / box.height) * config.height;
      pointer.holding = (event.buttons & 1) !== 0;
    }

    function releasePointer() {
      pointer.holding = false;
    }

    function preventContextMenu(event) {
      event.preventDefault();
    }

    for (const type of ["pointerdown", "pointermove", "pointerup"]) {
      target.addEventListener(type, readPointer);
    }
    target.addEventListener("pointercancel", releasePointer);
    target.addEventListener("blur", releasePointer);
    target.addEventListener("contextmenu", preventContextMenu);

    return {
      pointer,
      dispose() {
        for (const type of ["pointerdown", "pointermove", "pointerup"]) {
          target.removeEventListener(type, readPointer);
        }
        target.removeEventListener("pointercancel", releasePointer);
        target.removeEventListener("blur", releasePointer);
        target.removeEventListener("contextmenu", preventContextMenu);
      },
    };
  }

  const api = { createPointerInput };
  if (typeof module !== "undefined") module.exports = api;
  else root.FollowCircleInput = api;
})(typeof window !== "undefined" ? window : globalThis);