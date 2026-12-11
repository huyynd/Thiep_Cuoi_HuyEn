// Try at once, then retry from a gesture if the browser requires one.
export function startMusicAutoplay(audio, onBlocked) {
  let touchStart = null;
  let pending = false;
  let stopped = false;
  let showedHint = false;

  async function tryPlay() {
    if (stopped || pending) return;
    pending = true;
    try {
      await audio.play();
      stop();
    } catch (error) {
      if (!stopped && !showedHint && error.name === 'NotAllowedError') {
        showedHint = true;
        onBlocked();
      }
    } finally {
      pending = false;
    }
  }

  function onTouchStart(event) {
    touchStart = event.touches.length === 1 ? event.touches[0] : null;
  }

  function onTouchEnd(event) {
    const start = touchStart;
    touchStart = null;
    if (!start) return;
    const end = Array.from(event.changedTouches).find((touch) => touch.identifier === start.identifier);
    if (!end) return;
    const upwardSwipe = start.clientY - end.clientY;
    if (upwardSwipe > 12 && upwardSwipe > Math.abs(start.clientX - end.clientX)) tryPlay();
  }

  function onKeyDown(event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target instanceof Element && event.target.closest('input, textarea, select, button, [contenteditable], [role="dialog"]')) return;
    if (['ArrowDown', 'PageDown', 'End', ' '].includes(event.key)) tryPlay();
  }

  function retryOnClick(event) {
    if (event.defaultPrevented || (event.target instanceof Element && event.target.closest('.music-button'))) return;
    tryPlay();
  }

  const listeners = [
    ['touchstart', onTouchStart],
    ['touchend', onTouchEnd],
    ['keydown', onKeyDown],
    ['click', retryOnClick],
  ];
  listeners.forEach(([name, listener]) => window.addEventListener(name, listener, { passive: true }));

  function stop() {
    if (stopped) return;
    stopped = true;
    listeners.forEach(([name, listener]) => window.removeEventListener(name, listener));
  }

  tryPlay();
  return stop;
}
