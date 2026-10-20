// BlockCore — the shell: reveals, the drawer, the copy buttons, and the active nav item.
// Everything here is progressive: with scripting off the page reads normally.

const reveals = document.querySelectorAll('[data-reveal], .mask');
const show = (el) => el.classList.add('is-in');

if (!('IntersectionObserver' in window)) {
  reveals.forEach(show);
} else {
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        show(entry.target);
        io.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
  );
  reveals.forEach((el) => io.observe(el));

  // The first screen runs on load, one frame after the styles land so the transition is seen.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      reveals.forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.92) {
          show(el);
          io.unobserve(el);
        }
      });
    });
  });

  // Nothing may stay hidden because the observer never fired.
  window.addEventListener('load', () => {
    window.setTimeout(() => reveals.forEach(show), 2500);
  });
}

// ---------- the drawer ----------

const toggle = document.getElementById('nav-toggle');
const drawer = document.getElementById('drawer');
const drawerClose = document.getElementById('drawer-close');
const page = document.getElementById('main');
let restoreFocus = null;

function drawerOpen() {
  restoreFocus = document.activeElement;
  drawer.hidden = false;
  toggle.setAttribute('aria-expanded', 'true');
  if (page) page.inert = true;
  document.body.style.overflow = 'hidden';
  if (drawerClose) drawerClose.focus();
}

function drawerCloseNow() {
  drawer.hidden = true;
  toggle.setAttribute('aria-expanded', 'false');
  if (page) page.inert = false;
  document.body.style.overflow = '';
  if (restoreFocus && restoreFocus.focus) restoreFocus.focus();
}

if (toggle && drawer) {
  toggle.addEventListener('click', () => (drawer.hidden ? drawerOpen() : drawerCloseNow()));
  if (drawerClose) drawerClose.addEventListener('click', drawerCloseNow);
  drawer.addEventListener('click', (event) => {
    if (event.target === drawer) drawerCloseNow();
  });
  document.addEventListener('keydown', (event) => {
    if (drawer.hidden) return;
    if (event.key === 'Escape') {
      drawerCloseNow();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = drawer.querySelectorAll('a[href], button:not([disabled])');
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 860 && !drawer.hidden) drawerCloseNow();
  });
}

// ---------- copy the real code blocks ----------

for (const button of document.querySelectorAll('[data-copy]')) {
  button.addEventListener('click', async () => {
    const block = button.parentElement && button.parentElement.querySelector('code');
    if (!block) return;
    try {
      await navigator.clipboard.writeText(block.textContent);
      button.dataset.copied = 'true';
      button.textContent = 'Copied';
      window.setTimeout(() => {
        button.dataset.copied = 'false';
        button.textContent = 'Copy';
      }, 1600);
    } catch {
      button.textContent = 'Select it manually';
    }
  });
}

// ---------- which section of the site is this ----------

const here = location.pathname.split('/').pop() || 'index.html';
for (const link of document.querySelectorAll('.site-nav a, .drawer nav a')) {
  if (link.getAttribute('href') === here) link.setAttribute('aria-current', 'page');
}

// ---------- the documentation rail follows the reading position ----------

const rail = document.querySelector('.doc__nav');
if (rail) {
  const marks = [...rail.querySelectorAll('a[href^="#"]')]
    .map((link) => ({ link, section: document.getElementById(link.getAttribute('href').slice(1)) }))
    .filter((mark) => mark.section);

  if (marks.length) {
    let queued = false;
    const mark = () => {
      queued = false;
      const line = window.innerHeight * 0.35;
      let current = marks[0];
      for (const item of marks) {
        if (item.section.getBoundingClientRect().top <= line) current = item;
      }
      for (const item of marks) item.link.removeAttribute('aria-current');
      current.link.setAttribute('aria-current', 'true');
    };
    const schedule = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(mark);
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    mark();
  }
}
