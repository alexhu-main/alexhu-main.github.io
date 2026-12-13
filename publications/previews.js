(() => {
  const toggle = document.querySelector('.toggle-previews');
  const previews = [...document.querySelectorAll('.pub-demo video, video.hotline')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motion.matches || Boolean(navigator.connection?.saveData);
  const visible = new Set();

  function playVisible() {
    const stopped = paused || document.hidden || document.querySelector('dialog[open]');
    toggle.textContent = paused ? 'Play previews' : 'Pause previews';
    toggle.setAttribute('aria-label', toggle.textContent);
    toggle.classList.toggle('paused', paused);
    for (const video of previews) {
      if (stopped || !visible.has(video)) {
        video.pause();
      } else if (video.paused) {
        video.muted = true;
        video.play().catch(error => {
          if (error.name === 'NotAllowedError') {
            paused = true;
            playVisible();
          }
        });
      }
    }
  }

  toggle.addEventListener('click', () => {
    paused = !paused;
    playVisible();
  });
  motion.addEventListener('change', () => {
    paused = motion.matches;
    playVisible();
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      playVisible();
    }, {threshold: 0.12});
    previews.forEach(video => observer.observe(video));
  } else {
    previews.forEach(video => visible.add(video));
  }
  const modalObserver = new MutationObserver(playVisible);
  document.querySelectorAll('dialog').forEach(dialog =>
    modalObserver.observe(dialog, {attributeFilter: ['open']}));
  document.addEventListener('visibilitychange', playVisible);
  toggle.hidden = false;
  playVisible();
})();
