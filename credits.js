/* Curtain call: after the farewell the songket curtain closes over the stage with thanks to the
   guest. "Buka Tirai Lagi" starts the invitation over from the cover. */
(() => {
  'use strict';
  window.WeddingCredits = {
    mount({ config = {}, guest, reducedMotion, after = false }) {
      const section = document.querySelector('#credits');
      if (!section || config.enabled === false) { if (section) section.hidden = true; return null; }
      const curtain = section.querySelector('.curtain-call'), reopen = section.querySelector('#credits-reopen');
      section.hidden = false;
      section.querySelector('#curtain-call-guest').textContent = guest || 'Bapak/Ibu/Saudara/i';
      if (after) section.querySelector('#curtain-call-text').textContent = 'telah menjadi bagian dari hari bahagia kami';
      let timer = 0, closed = false;

      function close() {
        if (closed) return;
        closed = true; curtain.hidden = false; curtain.classList.remove('is-closed', 'is-closing');
        if (reducedMotion.matches) { curtain.classList.add('is-closed'); return; }
        curtain.classList.add('is-closing');
        timer = setTimeout(() => curtain.classList.replace('is-closing', 'is-closed'), 2250);
      }
      // The closed curtain is fixed to the screen: scrolling back up lifts it.
      function lift() {
        if (!closed) return;
        closed = false; clearTimeout(timer); curtain.hidden = true; curtain.classList.remove('is-closing', 'is-closed');
      }
      new IntersectionObserver(([entry]) => (entry.isIntersecting && entry.intersectionRatio >= .6 ? close() : lift()),
        { threshold: [0, .6, 1] }).observe(section);
      // Start over: the cover's own curtain is this same cloth, closed, so the loop is seamless.
      reopen.addEventListener('click', () => {
        window.history.scrollRestoration = 'manual';
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        window.location.reload();
      });
      return { get closed() { return closed; } };
    }
  };
})();
