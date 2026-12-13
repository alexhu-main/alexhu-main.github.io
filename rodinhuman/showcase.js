(() => {
  const comparison = document.getElementById('rodin-comparison');
  const view = comparison.querySelector('.rodin-view');
  const slider = view.querySelector('input');
  const [avatars, voxels] = view.querySelectorAll('.rodin-label');

  function compare() {
    const split = slider.valueAsNumber;
    view.style.setProperty('--split', split + '%');
    slider.setAttribute('aria-valuetext', Math.round(split) + '% voxels, ' +
      Math.round(100 - split) + '% rendered avatars');
    // Keep a label only when it fits on its side of the divider.
    const edge = view.clientWidth * split / 100;
    const slant = view.clientWidth * .03;
    voxels.style.visibility = edge > voxels.offsetWidth + slant + 18 ? 'visible' : 'hidden';
    avatars.style.visibility = view.clientWidth - edge > avatars.offsetWidth + 18 ? 'visible' : 'hidden';
  }

  const figure = document.getElementById('paper-viewer');
  const image = figure.querySelector('img');
  const title = figure.querySelector('h3');

  const stage = figure.querySelector('.figure-stage');
  const zoom = figure.querySelector('.figure-zoom');
  function fitFigure() {
    figure.classList.remove('original-size');
    zoom.title = 'View at original size';
    zoom.setAttribute('aria-label', zoom.title);
    zoom.hidden = !image.naturalWidth || image.naturalWidth <= image.clientWidth;
    stage.scrollTo(0, 0);
  }
  function zoomAt(x, y) {
    if (zoom.hidden) return;
    if (figure.classList.contains('original-size')) {
      fitFigure();
      return;
    }
    figure.classList.add('original-size');
    zoom.title = 'Fit to screen';
    zoom.setAttribute('aria-label', zoom.title);
    stage.scrollTo(x * image.clientWidth - stage.clientWidth / 2,
      y * image.clientHeight - stage.clientHeight / 2);
  }
  zoom.addEventListener('click', () => zoomAt(.5, .5));
  image.addEventListener('click', event => {
    zoomAt(event.offsetX / image.clientWidth, event.offsetY / image.clientHeight);
  });
  image.addEventListener('load', fitFigure);
  window.addEventListener('resize', () => {
    if (figure.open) fitFigure();
  });

  // Keep ordinary links as a fallback for browsers without dialog support.
  function openFrom(link, dialog, prepare, afterOpen) {
    if (!dialog.showModal) return;
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-controls', dialog.id);
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      prepare();
      link.focus({preventScroll: true});
      dialog.showModal();
      afterOpen?.();
    });
  }
  document.querySelectorAll('.publication-list .pub-image, .impact-figure.sign-pair').forEach(link => {
    openFrom(link, figure, () => {
      title.textContent = link.closest('article').querySelector('h3').textContent;
      image.alt = link.querySelector('img').alt;
      image.src = link.href;
    }, fitFigure);
  });

  slider.addEventListener('input', compare);
  window.addEventListener('resize', () => {
    if (comparison.open) compare();
  });
  openFrom(document.querySelector('.compare-rodin'), comparison, () => {
    slider.hidden = false;
  }, compare);

  setupHumanNova(document.getElementById('humannova-gallery'));

  function setupHumanNova(gallery) {
    if (!gallery?.showModal) return;
    const launch = document.querySelector('#humannova .pub-demo');
    const grid = gallery.querySelector('.nova-grid');
    const play = gallery.querySelector('.nova-play');
    const back = gallery.querySelector('.nova-back');
    const status = gallery.querySelector('.nova-count');
    const error = gallery.querySelector('.demo-error');
    // Each ID pairs the original .png and .mp4 from humannova.github.io/media/results/.
    const examples = [
      [8, 'Dancer in a red and black dress'], [12, 'Man jumping in a checked shirt'],
      [2, 'Woman looking back in jeans and boots'], [15, 'Woman in an embroidered gown'],
      [3, 'Man jumping in a pink shirt'], [9, 'Dancer in a blue gown'],
      [4, 'Man with outstretched arms'], [10, 'Dancer performing a high kick'],
      [6, 'Man in a blue cape'], [13, 'Woman in a flared white dress'],
      [11, 'Man in a red jacket with one knee raised'], [7, 'Woman in a black lace dress']
    ];
    // The original turntables have 36 views at 15 fps. Use the same relative
    // frame for every subject, including after zooming or changing pages.
    const range = gallery.querySelector('input[type="range"]');
    const degrees = gallery.querySelector('.nova-degrees');
    const angles = gallery.querySelectorAll('.nova-angles button');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const frameCount = Number(range.max) + 1;
    const fps = 15;
    let selected = 0;
    let pageSize = 0;
    let paused = false;
    let frame = 0;
    let animation = 0;
    let videos = [];

    function showAngle() {
      range.value = frame;
      degrees.textContent = frame * 10 + '°';
      range.setAttribute('aria-valuetext', frame * 10 + ' degrees');
      range.style.setProperty('--fill', 100 * frame / range.max + '%');
      for (const button of angles) {
        button.setAttribute('aria-pressed', String(paused && Number(button.value) === frame));
      }
    }

    function trackRotation() {
      if (paused || document.hidden || !gallery.open || !videos.length) return;
      animation = requestAnimationFrame(trackRotation);
      // Keep the selected angle while new clips load after a page change.
      const leader = videos.find(video => !video.error);
      if (!leader || leader.readyState < 2 || leader.seeking) return;
      const time = leader.currentTime;
      const next = Math.min(frameCount - 1, Math.floor(time * fps));
      if (frame !== next) {
        frame = next;
        showAngle();
        // Correct playback drift, allowing for the wrap from the last view to the first.
        for (const video of videos) {
          const delta = Math.abs(video.currentTime - time);
          if (!video.seeking && Math.min(delta, video.duration - delta) > 1 / fps) {
            video.currentTime = time;
          }
        }
      }
    }

    function syncPlayback() {
      cancelAnimationFrame(animation);
      play.classList.toggle('paused', paused);
      play.title = paused ? 'Play rotation' : 'Pause rotation';
      play.setAttribute('aria-label', play.title);
      showAngle();
      const run = !paused && !document.hidden && gallery.open;
      for (const video of videos) {
        if (!run) video.pause();
        // Seek just inside the frame so rounding cannot select the preceding view.
        if (video.readyState >= 1 && Math.floor(video.currentTime * fps) !== frame) {
          video.currentTime = (frame + .25) / fps;
        }
        if (run) video.play().catch(error => {
          if (error.name === 'NotAllowedError' && video.isConnected && !paused) {
            paused = true;
            syncPlayback();
          }
        });
      }
      if (run) animation = requestAnimationFrame(trackRotation);
    }

    function seek(value) {
      const next = (value % frameCount + frameCount) % frameCount;
      if (paused && frame === next) return;
      paused = true;
      frame = next;
      syncPlayback();
    }

    function enableDrag(pair, index) {
      let pointer, startX, startFrame, dragged;
      pair.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !event.isPrimary) return;
        pointer = event.pointerId;
        startX = event.clientX;
        dragged = false;
        pair.setPointerCapture(pointer);
      });
      pair.addEventListener('pointermove', event => {
        if (event.pointerId !== pointer) return;
        const dx = event.clientX - startX;
        if (!dragged) {
          if (Math.abs(dx) < 5) return;
          dragged = true;
          startFrame = frame;
        }
        const step = Math.min(12, pair.clientWidth / 40);
        seek(startFrame + Math.round(dx / step));
      });
      // A horizontal flick can otherwise swallow the following tap as a scroll stop.
      pair.addEventListener('touchmove', event => {
        if (dragged && event.touches.length === 1 && event.cancelable) event.preventDefault();
      }, {passive: false});
      pair.addEventListener('lostpointercapture', () => { pointer = null; });
      pair.addEventListener('click', event => {
        if (dragged && event.detail !== 0) return;
        selected = index;
        gallery.toggleAttribute('data-detail');
        render(true);
      });
    }

    // Keep the selected video mounted when enlarging it or returning to the grid.
    function releaseOutside(start, end) {
      cancelAnimationFrame(animation);
      for (const pair of [...grid.children]) {
        const index = Number(pair.dataset.index);
        if (index >= start && index < end) continue;
        const video = pair.querySelector('video');
        video.pause();
        video.removeAttribute('src');
        video.load();
        pair.remove();
      }
      videos = [];
    }

    function gridSize() {
      const style = getComputedStyle(gallery);
      return Number(style.getPropertyValue('--columns')) * Number(style.getPropertyValue('--rows'));
    }

    function makePair(index) {
      const [id, description] = examples[index];
      const pair = document.createElement('button');
      pair.type = 'button';
      pair.className = 'nova-pair';
      pair.dataset.index = index;
      const photo = new Image();
      photo.alt = description;
      photo.draggable = false;
      const result = document.createElement('video');
      result.muted = result.loop = result.playsInline = true;
      result.defaultPlaybackRate = result.playbackRate = .6;
      result.preload = 'auto';
      result.setAttribute('aria-label', 'Rotating 3D reconstruction');
      for (const media of [photo, result]) {
        const half = document.createElement('span');
        half.append(media, media === photo ? 'Input photo' : '3D reconstruction');
        pair.append(half);
        media.addEventListener('error', () => {
          if (media.isConnected) {
            pair.dataset.unavailable = '';
            error.hidden = false;
          }
        });
      }
      result.addEventListener('loadedmetadata', () => {
        if (result.isConnected && frame) result.currentTime = (frame + .25) / fps;
      }, {once: true});
      photo.src = gallery.dataset.base + id + '.png';
      result.src = gallery.dataset.base + id + '.mp4';
      pair.append(launch.querySelector('svg').cloneNode(true));
      enableDrag(pair, index);
      return pair;
    }

    function render(focusPair = false) {
      const detail = gallery.hasAttribute('data-detail');
      pageSize = detail ? 1 : gridSize();
      const start = Math.floor(selected / pageSize) * pageSize;
      const end = start + pageSize;
      releaseOutside(start, end);
      back.hidden = !detail;
      status.textContent = (detail ? start + 1 : (start + 1) + '–' + end) + ' of ' + examples.length;
      for (let i = start; i < end; i++) {
        let pair = grid.children[i - start];
        if (!pair || Number(pair.dataset.index) !== i) {
          pair = grid.insertBefore(makePair(i), pair || null);
        }
        const action = detail ? 'Return to gallery' : 'Enlarge comparison';
        pair.setAttribute('aria-label', action + ' — ' + examples[i][1]);
        videos.push(pair.querySelector('video'));
      }
      error.hidden = !grid.querySelector('[data-unavailable]');
      syncPlayback();
      if (focusPair) grid.children[selected - start].focus({preventScroll: true});
    }

    function changePage(direction) {
      selected = (selected + pageSize * direction + examples.length) % examples.length;
      render(grid.contains(document.activeElement));
    }
    function showGrid() {
      gallery.removeAttribute('data-detail');
      render(true);
    }
    gallery.querySelector('.nova-prev').addEventListener('click', () => changePage(-1));
    gallery.querySelector('.nova-next').addEventListener('click', () => changePage(1));
    gallery.addEventListener('keydown', event => {
      if (event.target === range || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      changePage(event.key === 'ArrowRight' ? 1 : -1);
    });
    gallery.addEventListener('cancel', event => {
      if (gallery.hasAttribute('data-detail')) {
        event.preventDefault();
        showGrid();
      }
    });
    play.addEventListener('click', () => { paused = !paused; syncPlayback(); });
    range.addEventListener('pointerdown', () => seek(frame));
    range.addEventListener('input', () => seek(range.valueAsNumber));
    for (const button of angles) button.addEventListener('click', () => seek(Number(button.value)));
    back.addEventListener('click', showGrid);
    for (const link of document.querySelectorAll('#humannova .pub-demo, #humannova .nova-launch')) {
      openFrom(link, gallery, () => {
        selected = frame = 0;
        paused = motion.matches || Boolean(navigator.connection?.saveData);
        gallery.removeAttribute('data-detail');
      }, () => render());
    }
    gallery.addEventListener('close', () => { if (!gallery.open) releaseOutside(0, 0); });
    document.addEventListener('visibilitychange', () => { if (gallery.open) syncPlayback(); });
    motion.addEventListener('change', () => { if (gallery.open && motion.matches) seek(frame); });
    window.addEventListener('resize', () => {
      if (!gallery.open || gallery.hasAttribute('data-detail')) return;
      if (pageSize !== gridSize()) render(grid.contains(document.activeElement));
    });
  }

  // Both ends of a click must land outside, including when dragging the slider.
  document.querySelectorAll('dialog').forEach(dialog => {
    let outside = false;
    dialog.addEventListener('pointerdown', event => {
      outside = event.target === dialog;
    });
    dialog.addEventListener('click', event => {
      if (outside && event.target === dialog) dialog.close();
      outside = false;
    });
  });

  const nav = document.querySelector('.section-nav');
  const links = [...nav.querySelectorAll('a')];
  const targets = links.map(link => document.querySelector(link.hash));
  function markSection() {
    const offset = nav.offsetHeight + 48;
    let current = 0;
    targets.forEach((target, index) => {
      if (target.getBoundingClientRect().top <= offset) current = index;
    });
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
      // The last sections can share the same scroll position on a tall screen.
      const selected = links.findIndex(link => link.hash === location.hash);
      current = selected >= 0 && targets[selected].getBoundingClientRect().top >= nav.offsetHeight - 1
        ? selected : links.length - 1;
    }
    if (links[current].hasAttribute('aria-current')) return;
    nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
    links[current].setAttribute('aria-current', 'location');
  }
  markSection();
  window.addEventListener('hashchange', markSection);
  window.addEventListener('scroll', markSection, {passive: true});
  window.addEventListener('resize', markSection);

  document.querySelectorAll('dialog.demo-player').forEach(setupPlayer);

  function setupPlayer(dialog) {
    const video = dialog.querySelector('video');
    const chapters = [...dialog.querySelectorAll('[data-start]')];

    // The direct MP4 link also works with scripting disabled.
    if (!dialog.showModal) return;
    function play() {
      // Browser playback restrictions still allow use of the native play button.
      video.play().catch(error => {
        if (error.name === 'NotSupportedError') dialog.querySelector('.demo-error').hidden = false;
      });
    }
    video.addEventListener('error', () => {
      dialog.querySelector('.demo-error').hidden = false;
    });
    for (const watch of document.querySelectorAll('a[data-player="' + dialog.id + '"]')) {
      watch.setAttribute('aria-haspopup', 'dialog');
      watch.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (watch.dataset.title) {
          dialog.querySelector('h3').textContent = watch.dataset.title;
          video.loop = watch.hasAttribute('data-loop');
        }
        dialog.querySelector('.demo-error').hidden = true;
        dialog.querySelector('.demo-error a').href = watch.href;
        dialog.showModal();
        if (video.src !== watch.href) video.src = watch.href;
        play();
      });
    }
    dialog.addEventListener('close', () => {
      // A queued close event may arrive after the player has been reopened.
      if (!dialog.open) video.pause();
    });

    if (!chapters.length) return;
    function markChapter() {
      const index = chapters.findLastIndex(button => video.currentTime >= Number(button.dataset.start));
      if (index < 0 || chapters[index].hasAttribute('aria-current')) return;
      dialog.querySelector('[aria-current]')?.removeAttribute('aria-current');
      chapters[index].setAttribute('aria-current', 'true');
    }
    for (const chapter of chapters) {
      chapter.addEventListener('click', () => {
        video.currentTime = Number(chapter.dataset.start);
        play();
      });
    }
    video.addEventListener('timeupdate', markChapter);
    markChapter();
  }
})();
