(() => {
  const toggles = document.querySelectorAll('[data-video-toggle]');
  if (!toggles.length) return;

  const reducesMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const instances = [];

  const setupDemo = (toggle) => {
    const id = toggle.getAttribute('aria-controls');
    const video = id ? document.getElementById(id) : toggle.closest('figure')?.querySelector('video');
    if (!video) return;

    const label = toggle.querySelector('[data-video-label]');
    let userPaused = false;

    const sync = () => {
      const playing = !video.paused && !video.ended;
      toggle.setAttribute('aria-pressed', playing ? 'true' : 'false');
      if (label) label.textContent = playing ? 'Pause demo' : 'Play demo';
    };

    const attemptPlay = () => {
      const promise = video.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(sync);
      }
    };

    toggle.addEventListener('click', () => {
      if (video.paused) {
        userPaused = false;
        attemptPlay();
      } else {
        userPaused = true;
        video.pause();
      }
    });

    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    video.addEventListener('ended', sync);

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              if (!userPaused && !reducesMotion.matches) attemptPlay();
            } else {
              video.pause();
            }
          });
        },
        { threshold: 0.4 }
      );
      observer.observe(video);
    }

    instances.push({ video, sync });
    sync();
  };

  toggles.forEach(setupDemo);

  const onMotionChange = () => {
    if (reducesMotion.matches) {
      instances.forEach(({ video }) => video.pause());
    }
  };

  if (reducesMotion.addEventListener) {
    reducesMotion.addEventListener('change', onMotionChange);
  }

  const isEmbeddedPreview = (() => {
    try {
      return window.self !== window.top || window.location.origin === 'null';
    } catch {
      return true;
    }
  })();

  if (isEmbeddedPreview) {
    const status = document.querySelector('[data-copy-status]');

    const showStatus = (message) => {
      if (status) status.textContent = message;
    };

    const copyText = async (text) => {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch {
        // fall through to the selection fallback
      }

      try {
        const field = document.createElement('textarea');
        field.value = text;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.top = '-1000px';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand('copy');
        field.remove();
        return copied;
      } catch {
        return false;
      }
    };

    document.querySelectorAll('a[href^="mailto:"]').forEach((link) => {
      link.addEventListener('click', async (event) => {
        event.preventDefault();
        const address = link.getAttribute('href').slice(7).split('?')[0];
        const copied = await copyText(address);
        showStatus(copied ? `Email address copied: ${address}` : `Email address: ${address}`);
      });
    });
  }
})();
