/* Progressive enhancement. Works standalone or via Drupal.behaviors. No dependencies. */
(function () {
  'use strict';
  const initialized = new WeakSet();
  const observed = new WeakSet();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let chosenPause = null;
  try { chosenPause = JSON.parse(localStorage.getItem('nc-yir-2026-motion')); } catch (_) {}
  let paused = reduced.matches || chosenPause === true;
  const roots = () => [...document.querySelectorAll('.nc-yir')];
  const track = (event, extra) => {
    // Opt-in at installation only. Local review never sends analytics.
    if (!document.querySelector('.nc-yir[data-yir-analytics="on"]') || !Array.isArray(window.dataLayer)) return;
    window.dataLayer.push({ event, yir_edition: '2026', ...extra });
  };
  function applyMotion() {
    roots().forEach(root => root.classList.toggle('nc-yir-motion-off', paused));
    document.querySelectorAll('.nc-yir-motion').forEach(button => {
      button.hidden = false;
      button.textContent = paused ? 'Enable motion' : 'Pause motion';
      button.setAttribute('aria-pressed', String(paused));
    });
  }
  let observer;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        if (!paused) entry.target.classList.add('nc-yir-reveal-ready');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08 });
  }
  function attach() {
    document.querySelectorAll('.nc-yir-motion').forEach(button => {
      if (initialized.has(button)) return;
      initialized.add(button);
      button.addEventListener('click', () => {
        paused = !paused; chosenPause = paused;
        try { localStorage.setItem('nc-yir-2026-motion', JSON.stringify(paused)); } catch (_) {}
        applyMotion(); track('yir_motion_toggle', { yir_paused: paused });
      });
    });
    document.querySelectorAll('.nc-yir-story').forEach(story => {
      if (observed.has(story)) return;
      observed.add(story);
      if (observer) observer.observe(story);
    });
    document.querySelectorAll('.nc-yir [data-yir-story], .nc-yir [data-yir-cta]').forEach(link => {
      if (initialized.has(link)) return;
      initialized.add(link);
      link.addEventListener('click', () => track(link.dataset.yirStory ? 'yir_story_click' : 'yir_stay_connected', { yir_story: link.dataset.yirStory || 'closing' }));
    });
    applyMotion(); update();
  }
  const seenChapters = new Set();
  let frame = false;
  function update() {
    frame = false;
    const chapters = [...document.querySelectorAll('.nc-yir [data-yir-chapter]')];
    let current = null;
    for (const chapter of chapters) if (chapter.getBoundingClientRect().top < window.innerHeight * 0.4) current = chapter;
    if (!current && window.location?.hash) {
      const target = document.getElementById(window.location.hash.slice(1));
      current = target?.closest('[data-yir-chapter]') || null;
    }
    document.querySelectorAll('.nc-yir-nav-links a').forEach(link => {
      if (current && link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    if (current && !seenChapters.has(current.id)) {
      seenChapters.add(current.id); track('yir_chapter_view', { yir_chapter: current.dataset.yirChapter });
    }
    const progress = document.querySelector('.nc-yir-progress span');
    const first = document.querySelector('.nc-yir-opening');
    const last = document.querySelector('.nc-yir-index');
    if (progress && first && last) {
      const start = window.scrollY + first.getBoundingClientRect().top;
      const end = window.scrollY + last.getBoundingClientRect().bottom - window.innerHeight;
      progress.style.width = Math.min(100, Math.max(0, (window.scrollY - start) / Math.max(1, end - start) * 100)) + '%';
    }
  }
  window.addEventListener('scroll', () => { if (!frame) { frame = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  window.addEventListener('hashchange', update);
  window.addEventListener('popstate', update);
  reduced.addEventListener('change', event => { paused = event.matches || chosenPause === true; applyMotion(); });
  if (window.Drupal && window.Drupal.behaviors) window.Drupal.behaviors.ncYearInReview2026 = { attach };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attach, { once: true });
  else attach();
}());
