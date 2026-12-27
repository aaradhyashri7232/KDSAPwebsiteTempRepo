document.addEventListener('DOMContentLoaded', () => {
  document.documentElement.classList.add('motion-ready');
  if (!document.querySelector('.full-hero')) {
    document.body.classList.add('page-secondary');
  }

  const navigationType = performance.getEntriesByType('navigation')[0]?.type;
  const cameFromSiteNavigation = sessionStorage.getItem('kdsap-site-navigation') === 'true';
  sessionStorage.removeItem('kdsap-site-navigation');
  const shouldPlayIntro = navigationType === 'reload' || (!cameFromSiteNavigation && navigationType !== 'back_forward');

  if (shouldPlayIntro && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.body.classList.add('intro-active');
    const intro = document.createElement('div');
    intro.className = 'intro-curtain';
    intro.setAttribute('aria-hidden', 'true');
    intro.innerHTML = `
      <div class="intro-brand">
        <span class="intro-brand__kdsap">KDSAP</span>
        <span class="intro-brand__at">at the</span>
        <span class="intro-brand__umich">University of Michigan</span>
      </div>
      <div class="intro-brand__line"></div>
    `;
    document.body.prepend(intro);
    window.setTimeout(() => intro.classList.add('intro-curtain--done'), 1700);
    window.setTimeout(() => {
      intro.remove();
      document.body.classList.remove('intro-active');
    }, 2400);
  }

  document.querySelectorAll('a[href]').forEach((link) => {
    link.addEventListener('click', () => {
      const url = new URL(link.href, window.location.href);
      if (url.origin === window.location.origin) {
        sessionStorage.setItem('kdsap-site-navigation', 'true');
      }
    });
  });

  document.querySelectorAll('nav a').forEach((link) => {
    link.addEventListener('pointerdown', () => {
      link.classList.remove('nav-clicked');
      void link.offsetWidth;
      link.classList.add('nav-clicked');
    });
  });

  const navContainer = document.querySelector('.nav-container');
  const nav = document.querySelector('nav');

  if (navContainer && nav && !document.querySelector('.nav-toggle')) {
    const toggle = document.createElement('button');
    toggle.className = 'nav-toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-label', 'Open navigation');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = '<span></span><span></span><span></span>';
    navContainer.appendChild(toggle);

    toggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(isOpen));
      toggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
    });

    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open navigation');
      });
    });
  }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.classList.toggle('visible', entry.isIntersecting);
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });

  document.querySelectorAll('.reveal').forEach((el, index) => {
    el.style.setProperty('--reveal-order', String(index % 5));
    el.style.setProperty('--reveal-delay', `${1.05 + (index % 5) * 0.12}s`);
    revealObserver.observe(el);
  });
  window.setTimeout(() => {
    document.querySelectorAll('.reveal').forEach((el) => {
      el.style.removeProperty('--reveal-delay');
    });
  }, 1900);

  const animateCount = (element) => {
    const text = element.textContent.trim();
    const suffix = text.match(/[^0-9]+$/)?.[0] || '';
    const target = Number(text.match(/[0-9]+/)?.[0] || 0);

    if (reduceMotion) return;

    const duration = 900;
    const start = performance.now();
    element.textContent = `0${suffix}`;

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = `${Math.round(target * eased)}${suffix}`;
      if (progress < 1) requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  };

  const counterObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      animateCount(entry.target);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.8 });

  document.querySelectorAll('.stat-num').forEach((stat) => counterObserver.observe(stat));

  const updateHeader = () => {
    document.querySelector('header')?.classList.toggle('scrolled', window.scrollY > 12);
  };
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  document.querySelectorAll('.faq-q').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.parentElement;
      const willOpen = !item.classList.contains('open');
      item.classList.toggle('open', willOpen);
      btn.setAttribute('aria-expanded', String(willOpen));
      btn.querySelector('span').textContent = willOpen ? '−' : '+';
    });
  });
});
