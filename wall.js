/* The prewedding portraits hung in one row like paintings in a gallery, each in
   a gold frame under its own picture light. The row is a real horizontal
   scroller (swipe, arrows, dots); the portrait in the middle is the lit one, and a tap on it
   opens the full-screen viewer. It strolls along by itself until the guest touches it. */
(() => {
  'use strict';
  const MOST = 20;
  const node = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  };

  window.WeddingWall = {
    mount({ config = {}, reducedMotion }) {
      const section = document.querySelector('#portraits');
      const photos = (config.photos || []).filter(photo => photo?.src).slice(0, MOST);
      if (!section || config.enabled === false || !photos.length) { if (section) section.hidden = true; return null; }
      const track = section.querySelector('.vv-wall-track'), dots = section.querySelector('.vv-wall-dots');
      const prev = section.querySelector('[data-wall-prev]'), next = section.querySelector('[data-wall-next]');
      const viewer = window.WeddingPhotoViewer?.mount({ photos });
      const stroll = Math.max(1800, Number(config.autoplayMs) || 2600);
      let current = -1, visible = false, touched = false, viewerOpen = false, timer = 0, pending = false;

      const pieces = photos.map((photo, i) => {
        const piece = node('li', photo.wide ? 'vv-piece is-wide' : 'vv-piece');
        const frame = node('button', 'vv-frame'); frame.type = 'button';
        const img = node('img'); img.src = photo.src; img.alt = photo.alt || `Foto ${i + 1}`;
        img.width = photo.wide ? 1500 : 1000; img.height = photo.wide ? 1000 : 1500; img.decoding = 'async'; img.loading = i < 3 ? 'eager' : 'lazy'; img.draggable = false;
        frame.append(img);
        frame.setAttribute('aria-label', `Foto ${i + 1} dari ${photos.length}. Buka layar penuh.`);
        frame.addEventListener('click', () => { hold(); if (i === current) viewer?.open(i, frame); else goTo(i); });
        piece.append(node('span', 'vv-lamp'), frame);
        return piece;
      });
      track.replaceChildren(...pieces);
      const marks = photos.map((_, i) => {
        const dot = node('button'); dot.type = 'button'; dot.setAttribute('aria-label', `Ke foto ${i + 1}`);
        dot.addEventListener('click', () => { hold(); goTo(i); });
        return dot;
      });
      dots.replaceChildren(...marks.map(dot => { const li = node('li'); li.append(dot); return li; }));
      dots.classList.toggle('is-many', marks.length > 10);

      const centreOf = piece => piece.offsetLeft + piece.offsetWidth / 2;
      function goTo(index) {
        const piece = pieces[Math.max(0, Math.min(pieces.length - 1, index))];
        track.scrollTo({ left: centreOf(piece) - track.clientWidth / 2, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      }
      // The lit portrait is whichever hangs nearest the middle of the wall.
      function read() {
        pending = false;
        const middle = track.scrollLeft + track.clientWidth / 2;
        let nearest = 0;
        pieces.forEach((piece, i) => { if (Math.abs(centreOf(piece) - middle) < Math.abs(centreOf(pieces[nearest]) - middle)) nearest = i; });
        if (nearest === current) return;
        current = nearest;
        pieces.forEach((piece, i) => piece.classList.toggle('is-current', i === current));
        marks.forEach((dot, i) => dot.setAttribute('aria-current', String(i === current)));
        prev.disabled = current === 0; next.disabled = current === pieces.length - 1;
      }
      track.addEventListener('scroll', () => { if (!pending) { pending = true; requestAnimationFrame(read); } }, { passive: true });
      prev.addEventListener('click', () => { hold(); goTo(current - 1); });
      next.addEventListener('click', () => { hold(); goTo(current + 1); });

      // The stroll: one portrait at a time while the wall is on screen, until the guest takes over.
      function hold() { touched = true; sync(); }
      function sync() {
        const strolling = visible && !touched && !viewerOpen && !reducedMotion.matches && current < pieces.length - 1;
        if (strolling && !timer) timer = setInterval(() => { if (current >= pieces.length - 2) { clearInterval(timer); timer = 0; } goTo(current + 1); }, stroll);
        if (!strolling && timer) { clearInterval(timer); timer = 0; }
      }
      ['pointerdown', 'wheel', 'keydown', 'touchstart'].forEach(type => track.addEventListener(type, hold, { passive: true }));
      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting && entry.intersectionRatio >= .6; sync(); }, { threshold: [0, .6, 1] }).observe(track);
      document.addEventListener('wedding:lightbox-change', event => { viewerOpen = !!event.detail?.open; sync(); });
      reducedMotion.addEventListener('change', sync);
      // Hidden behind the gate at first, so positions are only real once the invitation opens.
      const settle = () => { track.scrollLeft = 0; current = -1; read(); };
      document.addEventListener('wedding:unlocked', () => requestAnimationFrame(settle));
      window.addEventListener('resize', () => { if (!pending) { pending = true; requestAnimationFrame(read); } });
      settle();
      return { goTo, get state() { return { current, visible, touched, strolling: !!timer, count: pieces.length }; } };
    }
  };
})();
