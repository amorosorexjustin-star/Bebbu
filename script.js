/* ==========================================================================
   THREE YEARS OF US - 3RD ANNIVERSARY INTERACTIVE SCRIPT
   ========================================================================== */

// =========================================================================
// CONFIGURATION: Relationship Settings & Slideshow Photos
// =========================================================================

/**
 * 1. Relationship Start Date (Anchored strictly to Philippine Time, Asia/Manila UTC+8)
 * October 1, 2023 at 12:00 AM PHT
 */
const MANILA_TIMEZONE = 'Asia/Manila';
const START_DATE = new Date('2023-10-01T00:00:00+08:00');
const MANILA_PARTS_FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: MANILA_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23'
});

function getManilaDateParts(date = new Date()) {
  const map = {};
  for (const part of MANILA_PARTS_FMT.formatToParts(date)) {
    if (part.type !== 'literal') map[part.type] = Number(part.value);
  }
  const hour = map.hour === 24 ? 0 : (map.hour || 0);
  return {
    year: map.year,
    month: map.month,
    monthIndex: map.month - 1,
    day: map.day,
    hour,
    minute: map.minute || 0,
    second: map.second || 0
  };
}

function formatManilaDateKey(date = new Date()) {
  const p = getManilaDateParts(date);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

function formatManilaMonthKey(date = new Date()) {
  const p = getManilaDateParts(date);
  return `${p.year}-${String(p.month).padStart(2, '0')}`;
}

function getMsUntilNextManilaMidnight(now = new Date()) {
  const p = getManilaDateParts(now);
  const elapsedTodayMs = ((p.hour * 3600) + (p.minute * 60) + p.second) * 1000 + now.getMilliseconds();
  return Math.max(1000, 86400000 - elapsedTodayMs + 2000);
}

/**
 * 2. Hero Photo Slideshow Images
 * List of photo paths to feature in the central hero crossfade slideshow.
 * Add, remove, or reorder photo paths as desired.
 */
const HERO_PHOTOS = [
  './assets/anniversary_selfie.jpg',
  './assets/photo2.jpg',
  './assets/gateway_rooftop_garden1.jpg',
  './assets/anniversary_walk.jpg',
  './assets/photo9.jpg',
  './assets/gateway_photobooth_2024.jpg',
  './assets/photo1.jpg',
  './assets/anniversary_roses.jpg'
];

// Slideshow rotation speed in milliseconds (3.5 seconds)
const SLIDESHOW_INTERVAL = 3500;

/**
 * Multi-path image fallback: ./assets/<file> -> /assets/<file> -> ./public/assets/<file> -> ./<file>
 */
function attachImageFallback(img, originalSrc) {
  if (!img || !originalSrc) return;
  const filename = originalSrc.split('?')[0].split('/').pop();
  if (!filename) return;
  const candidates = [
    `./assets/${filename}`,
    `/assets/${filename}`,
    `./public/assets/${filename}`,
    `./${filename}`
  ];
  let attempt = 0;
  img.addEventListener('error', () => {
    attempt += 1;
    if (attempt < candidates.length) {
      img.src = candidates[attempt];
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {

  /* --------------------------------------------------------------------------
     1. Automatic Date-Based Celebration Greeting Engine & Navbar Branding
     -------------------------------------------------------------------------- */

  /**
   * Returns the active Philippine Time date, honoring optional ?previewDate=YYYY-MM-DD for testing.
   */
  function getEffectiveDate() {
    const raw = new URLSearchParams(window.location.search).get('previewDate');
    if (raw) {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
      if (match) {
        const y = Number(match[1]);
        const m = Number(match[2]);
        const d = Number(match[3]);
        const check = new Date(Date.UTC(y, m - 1, d));
        if (
          check.getUTCFullYear() === y &&
          check.getUTCMonth() === m - 1 &&
          check.getUTCDate() === d
        ) {
          return new Date(`${match[1]}-${match[2]}-${match[3]}T12:00:00+08:00`);
        }
      }
    }
    return new Date();
  }

  function formatDateKey(date) {
    return formatManilaDateKey(date);
  }

  /**
   * Calculates total completed months between START_DATE and currentDate in Asia/Manila time.
   * Accurately takes day-of-month and month-end variations into account.
   */
  function getInclusiveMonthsCount(startDate, currentDate = getEffectiveDate()) {
    const start = getManilaDateParts(new Date(startDate));
    const now = getManilaDateParts(new Date(currentDate));
    return Math.max(1, (now.year - start.year) * 12 + (now.monthIndex - start.monthIndex) + 1);
  }

  function getCompletedMonths(startDate, currentDate = getEffectiveDate()) {
    const start = getManilaDateParts(new Date(startDate));
    const now = getManilaDateParts(new Date(currentDate));

    let months = (now.year - start.year) * 12 + (now.monthIndex - start.monthIndex);

    // If current PHT day is before start day, the current month has not completed yet
    if (now.day < start.day) {
      const lastDayOfNowMonth = new Date(Date.UTC(now.year, now.monthIndex + 1, 0)).getUTCDate();
      const isNowMonthEnd = now.day === lastDayOfNowMonth;
      const isStartDayExceedingMonthEnd = start.day > lastDayOfNowMonth;

      if (!(isNowMonthEnd && isStartDayExceedingMonthEnd)) {
        months--;
      }
    }

    return Math.max(0, months);
  }

  /**
   * Formats a number with its proper English ordinal suffix (1st, 2nd, 3rd, 4th, 38th, 39th, 41st...)
   */
  function getOrdinal(n) {
    const remainder10 = n % 10;
    const remainder100 = n % 100;

    if (remainder100 >= 11 && remainder100 <= 13) {
      return `${n}th`;
    }

    switch (remainder10) {
      case 1: return `${n}st`;
      case 2: return `${n}nd`;
      case 3: return `${n}rd`;
      default: return `${n}th`;
    }
  }
  const getOrdinalSuffix = getOrdinal;

  /**
   * Priority rules for special dates:
   * 1. Dec 24 -> Girlfriend's Birthday
   * 2. May 13 -> My Birthday
   * 3. Oct 1  -> Anniversary
   * 4. 1st of other months & default -> Monthsarry
   */
  function getCelebrationGreeting(date = getEffectiveDate()) {
    const nowParts = getManilaDateParts(date);
    const startParts = getManilaDateParts(START_DATE);
    const month = nowParts.monthIndex;
    const day = nowParts.day;

    if (month === 11 && day === 24) {
      return {
        docTitle: 'Happy Birthday Bebbu!',
        heroHtml: 'Happy <span class="gradient-text">Birthday</span> bebbu!',
        badgeText: 'CELEBRATING MY FAVORITE PERSON',
        footerText: 'Happy Birthday bebbu!'
      };
    }

    if (month === 4 && day === 13) {
      return {
        docTitle: "It's My Birthday, Bebbu!",
        heroHtml: 'Happy <span class="gradient-text">Birthday</span> to me!',
        badgeText: 'ANOTHER YEAR LOVING YOU, BEBBU',
        footerText: 'Happy Birthday to me!'
      };
    }

    if (month === 9 && day === 1) {
      const years = Math.max(1, nowParts.year - startParts.year);
      const ordinalYears = getOrdinal(years);
      return {
        docTitle: `Happy ${ordinalYears} Anniversary Bebbu!`,
        heroHtml: `Happy ${ordinalYears} <span class="gradient-text">Anniversary</span> bebbu!`,
        badgeText: `${years} ${years === 1 ? 'YEAR' : 'YEARS'} OF ENDLESS LOVE`,
        footerText: `Happy ${ordinalYears} Anniversary bebbu!`
      };
    }

    const inclusiveMonths = getInclusiveMonthsCount(START_DATE, date);
    const ordinalMonths = getOrdinal(inclusiveMonths);
    return {
      docTitle: `Happy ${ordinalMonths} Monthsary Bebbu!`,
      heroHtml: `Happy ${ordinalMonths} <span class="gradient-text">monthsary</span> bebbu!`,
      badgeText: `${inclusiveMonths} ${inclusiveMonths === 1 ? 'MONTH' : 'MONTHS'} OF ENDLESS LOVE`,
      footerText: `Happy ${ordinalMonths} monthsary bebbu!`
    };
  }

  let lastGreetingDateKey = '';

  /**
   * Updates document title, hero headline, top badge pill, footer greeting,
   * and dynamic month counts inside the letter template simultaneously.
   * The navbar brand (#nav-logo) remains static ("Our Memories").
   */
  function updateDynamicTitles(date = getEffectiveDate()) {
    const greeting = getCelebrationGreeting(date);
    const completedMonths = getInclusiveMonthsCount(START_DATE, date);
    const ordinalMonths = getOrdinal(completedMonths);
    lastGreetingDateKey = formatDateKey(date);

    const heroTitle = document.getElementById('hero-title');
    if (heroTitle) {
      heroTitle.innerHTML = greeting.heroHtml;
    }

    const badgeText = document.getElementById('hero-badge-text');
    if (badgeText) {
      badgeText.textContent = greeting.badgeText;
    }

    const footerGreeting = document.getElementById('footer-greeting');
    if (footerGreeting) {
      footerGreeting.textContent = greeting.footerText;
    }

    const parts = getManilaDateParts(date);
    document.body.classList.toggle('is-birthday', parts.monthIndex === 11 && parts.day === 24);

    const letterOrdinalMonths = document.getElementById('letter-ordinal-months');
    if (letterOrdinalMonths) {
      letterOrdinalMonths.textContent = ordinalMonths;
    }

    const letterCountMonths = document.getElementById('letter-count-months');
    if (letterCountMonths) {
      letterCountMonths.textContent = String(completedMonths);
    }

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', `A romantic single-page journey celebrating ${greeting.footerText}`);
    }

    document.title = greeting.docTitle;
  }

  updateDynamicTitles();

  /* --------------------------------------------------------------------------
     2. Middle Photo Crossfade Slideshow
     -------------------------------------------------------------------------- */
  let heroSlideshowTimer = null;
  let heroClickBound = false;
  let heroCurrentIndex = 0;
  let heroSlideElements = [];

  function initHeroSlideshow() {
    const container = document.getElementById('hero-slideshow-container');
    const frame = document.getElementById('hero-slideshow-frame');
    if (!container || !Array.isArray(HERO_PHOTOS) || HERO_PHOTOS.length === 0) return;

    if (heroSlideshowTimer) {
      clearInterval(heroSlideshowTimer);
      heroSlideshowTimer = null;
    }

    // Render image elements from HERO_PHOTOS array
    container.innerHTML = '';
    heroSlideElements = [];
    heroCurrentIndex = 0;

    HERO_PHOTOS.forEach((src, idx) => {
      const img = document.createElement('img');
      img.src = src;
      img.alt = `Couple Memory ${idx + 1}`;
      img.className = `hero-portrait-img hero-slide ${idx === 0 ? 'active' : ''}`;
      img.loading = idx === 0 ? 'eager' : 'lazy';
      attachImageFallback(img, src);
      container.appendChild(img);
      heroSlideElements.push(img);
    });

    if (heroSlideElements.length <= 1) return;

    function goToNextSlide() {
      if (heroSlideElements.length <= 1) return;
      const prevIndex = heroCurrentIndex;
      heroCurrentIndex = (heroCurrentIndex + 1) % heroSlideElements.length;

      heroSlideElements.forEach(slide => slide.classList.remove('previous'));
      heroSlideElements[prevIndex]?.classList.remove('active');
      heroSlideElements[prevIndex]?.classList.add('previous');
      heroSlideElements[heroCurrentIndex]?.classList.add('active');
    }

    function startTimer() {
      if (heroSlideshowTimer) clearInterval(heroSlideshowTimer);
      heroSlideshowTimer = setInterval(goToNextSlide, SLIDESHOW_INTERVAL);
    }

    if (!heroClickBound) {
      heroClickBound = true;
      const clickTarget = frame || container;
      clickTarget.addEventListener('click', () => {
        goToNextSlide();
        startTimer();
      });

      clickTarget.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          goToNextSlide();
          startTimer();
        }
      });
    }

    startTimer();
  }

  initHeroSlideshow();

  /* --------------------------------------------------------------------------
     3. Live Anniversary Counter
     -------------------------------------------------------------------------- */
  function updateAnniversaryTimer() {
    const now = new Date();
    const diff = Math.max(0, now - START_DATE);

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24) + (days * 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60) + (hours * 60);
    const seconds = Math.floor((diff / 1000) % 60);

    const daysEl = document.getElementById('days-count');
    const hoursEl = document.getElementById('hours-count');
    const minutesEl = document.getElementById('minutes-count');
    const secondsEl = document.getElementById('seconds-count');

    if (daysEl) daysEl.textContent = days.toLocaleString();
    if (hoursEl) hoursEl.textContent = hours.toLocaleString();
    if (minutesEl) minutesEl.textContent = minutes.toLocaleString();
    if (secondsEl) secondsEl.textContent = seconds < 10 ? '0' + seconds : seconds;
  }

  updateAnniversaryTimer();
  setInterval(updateAnniversaryTimer, 1000);

  /* --------------------------------------------------------------------------
     4. Navbar Scrolled State & Active Link Highlighting
     -------------------------------------------------------------------------- */
  const navbar = document.getElementById('navbar');
  const navLinks = document.querySelectorAll('.nav-link');
  const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');
  const sections = document.querySelectorAll('section');

  let lastActiveNavSection = '';
  let navScrollTicking = false;

  function updateActiveNav() {
    if (window.scrollY > 40) {
      navbar?.classList.add('scrolled');
    } else {
      navbar?.classList.remove('scrolled');
    }

    let currentSection = 'hero';
    sections.forEach(section => {
      const sectionTop = section.offsetTop - 140;
      if (window.scrollY >= sectionTop) {
        currentSection = section.getAttribute('id') || currentSection;
      }
    });

    if (currentSection === lastActiveNavSection) return;
    lastActiveNavSection = currentSection;

    [...navLinks, ...mobileNavLinks].forEach(link => {
      const isCurrent = link.getAttribute('href') === `#${currentSection}`;
      link.classList.toggle('active', isCurrent);
      if (isCurrent) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  window.addEventListener('scroll', () => {
    if (navScrollTicking) return;
    navScrollTicking = true;
    requestAnimationFrame(() => {
      updateActiveNav();
      navScrollTicking = false;
    });
  }, { passive: true });
  updateActiveNav();

  /* --------------------------------------------------------------------------
     5. Bidirectional Scroll Direction Tracker & Scroll Reveal Animations
     -------------------------------------------------------------------------- */
  const prefersReducedMotionReveal = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastScrollY = window.scrollY;
  let lastScrollDir = 'down';
  document.documentElement.setAttribute('data-scroll-dir', 'down');

  window.addEventListener('scroll', () => {
    const currentY = window.scrollY;
    const delta = currentY - lastScrollY;
    if (Math.abs(delta) >= 6) {
      const nextDir = delta > 0 ? 'down' : 'up';
      if (nextDir !== lastScrollDir) {
        lastScrollDir = nextDir;
        document.documentElement.setAttribute('data-scroll-dir', nextDir);
      }
      lastScrollY = currentY;
    }
  }, { passive: true });

  const observedRevealMap = new WeakMap();
  let revealObserver = null;
  let tallRevealObserver = null;

  function applyRevealEntry(entry) {
    const el = entry.target;
    const isHero = Boolean(el.closest('#hero'));

    if (isHero || entry.isIntersecting) {
      el.classList.add('active', 'is-visible');
      el.classList.remove('reveal-from-top', 'reveal-from-bottom', 'reveal-exit-top', 'reveal-exit-bottom');
      return;
    }

    el.classList.remove('active', 'is-visible');
    if (entry.boundingClientRect.top < 0) {
      el.classList.add('reveal-from-top');
      el.classList.remove('reveal-from-bottom');
    } else {
      el.classList.add('reveal-from-bottom');
      el.classList.remove('reveal-from-top');
    }
  }

  if (!prefersReducedMotionReveal && 'IntersectionObserver' in window) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(applyRevealEntry);
    }, {
      threshold: 0.08,
      rootMargin: '0px 0px -5% 0px'
    });

    // Lower threshold for tall elements (e.g., calendar grid or birthday letter on phones)
    // so they still animate bidirectionally without ever getting stuck invisible.
    tallRevealObserver = new IntersectionObserver((entries) => {
      entries.forEach(applyRevealEntry);
    }, {
      threshold: 0.02,
      rootMargin: '0px 0px -4% 0px'
    });
  }

  function observeReveals(root = document) {
    const elements = root.querySelectorAll('.reveal');
    elements.forEach(el => {
      if (prefersReducedMotionReveal || !revealObserver || !tallRevealObserver) {
        el.classList.add('active', 'is-visible');
        return;
      }

      const rect = el.getBoundingClientRect();
      const isHero = Boolean(el.closest('#hero'));
      const inView = rect.top < window.innerHeight && rect.bottom > 0;

      if (isHero || inView) {
        el.classList.add('active', 'is-visible');
        el.classList.remove('reveal-from-top', 'reveal-from-bottom');
      } else if (rect.top < 0) {
        el.classList.remove('active', 'is-visible');
        el.classList.add('reveal-from-top');
      } else {
        el.classList.remove('active', 'is-visible');
        el.classList.add('reveal-from-bottom');
      }

      const targetObserver = el.offsetHeight > window.innerHeight * 0.85 ? tallRevealObserver : revealObserver;
      const prevObserver = observedRevealMap.get(el);
      if (prevObserver !== targetObserver) {
        if (prevObserver) prevObserver.unobserve(el);
        observedRevealMap.set(el, targetObserver);
        targetObserver.observe(el);
      }
    });
  }

  observeReveals(document);

  /* --------------------------------------------------------------------------
     5b. Mobile Navigation Drawer Toggle & Shared Dialog Focus Trap
     -------------------------------------------------------------------------- */
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileNavDrawer = document.getElementById('mobile-nav-drawer');
  if (mobileMenuBtn && mobileNavDrawer) {
    mobileMenuBtn.addEventListener('click', () => {
      const isHidden = mobileNavDrawer.classList.toggle('hidden');
      mobileMenuBtn.setAttribute('aria-expanded', String(!isHidden));
    });
    mobileNavDrawer.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        mobileNavDrawer.classList.add('hidden');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mobileNavDrawer.classList.contains('hidden')) {
        mobileNavDrawer.classList.add('hidden');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        mobileMenuBtn.focus();
      }
    });
  }

  const dialogRestoreMap = new WeakMap();

  function getModalFocusables(modalEl) {
    if (!modalEl) return [];
    const selector = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.from(modalEl.querySelectorAll(selector)).filter(el => {
      if (el.classList.contains('hidden') || el.closest('.hidden')) return false;
      const style = window.getComputedStyle(el);
      return style.display !== 'none' && style.visibility !== 'hidden';
    });
  }

  function openAccessibleDialog(modalEl, preferredFocusEl = null) {
    if (!modalEl) return;
    if (!dialogRestoreMap.has(modalEl) && document.activeElement instanceof HTMLElement) {
      dialogRestoreMap.set(modalEl, document.activeElement);
    }
    modalEl.classList.add('active');
    modalEl.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    requestAnimationFrame(() => {
      const target = (preferredFocusEl && !preferredFocusEl.classList.contains('hidden'))
        ? preferredFocusEl
        : getModalFocusables(modalEl)[0];
      if (target && typeof target.focus === 'function') {
        target.focus({ preventScroll: true });
      }
    });
  }

  function closeAccessibleDialog(modalEl, restoreFocus = true) {
    if (!modalEl) return;
    modalEl.classList.remove('active');
    modalEl.setAttribute('aria-hidden', 'true');
    const anyOpen = document.querySelector('.calendar-modal.active, .lightbox-modal.active, .openwhen-modal.active');
    if (!anyOpen) {
      document.body.style.overflow = '';
    }
    const returnEl = dialogRestoreMap.get(modalEl);
    dialogRestoreMap.delete(modalEl);
    if (restoreFocus && returnEl && document.contains(returnEl) && typeof returnEl.focus === 'function') {
      returnEl.focus({ preventScroll: true });
    }
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const openModals = Array.from(document.querySelectorAll('.calendar-modal.active, .lightbox-modal.active, .openwhen-modal.active'));
    const topModal = openModals[openModals.length - 1];
    if (!topModal) return;

    const focusables = getModalFocusables(topModal);
    if (focusables.length === 0) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (document.activeElement === last || !topModal.contains(document.activeElement))) {
      e.preventDefault();
      first.focus();
    }
  });

  /* --------------------------------------------------------------------------
     6. Dynamic Interactive Calendar & Multi-Photo Album Engine
     -------------------------------------------------------------------------- */
  const BASELINE_SEED_MONTHS = [
    // Year 1 (Oct 2023 - Sep 2024)
    {
      id: '2023-10', monthName: 'October', year: 2023, yearCategory: 'year1', monthNum: 1, daysInMonth: 31, startDay: 0,
      photos: [
      ]
    },
    {
      id: '2023-11', monthName: 'November', year: 2023, yearCategory: 'year1', monthNum: 2, daysInMonth: 30, startDay: 3,
      photos: [
      ]
    },
    {
      id: '2023-12', monthName: 'December', year: 2023, yearCategory: 'year1', monthNum: 3, daysInMonth: 31, startDay: 5,
      photos: [
        { id: 41, src: './assets/photo4.jpg', date: 'December 13, 2023', day: 13, title: 'Mr. DIY Stroll', location: '📍 Mr. DIY Store', caption: 'Mr. DIY stroll memories walking through the store aisles together.' },
        { id: 42, src: './assets/photo5.jpg', date: 'December 13, 2023', day: 13, title: 'Mr. DIY Stroll Selfies', location: '📍 Mr. DIY Store', caption: 'Browsing around and taking cute selfies during our Mr. DIY stroll.' },
        { id: 43, src: './assets/birthday_collage_2023.png', date: 'December 24, 2023', day: 24, title: 'Happiest Birthday Bebbu!', location: '📍 Birthday Celebration', caption: 'Her first birthday together with us—a collage of happy faces and warm birthday wishes!' }
      ]
    },
    {
      id: '2024-01', monthName: 'January', year: 2024, yearCategory: 'year1', monthNum: 4, daysInMonth: 31, startDay: 1,
      photos: [
        { id: 5, src: './assets/photo9.jpg', date: 'January 1, 2024', day: 1, title: 'New Year Silly Faces', location: '📍 Home Hangout', caption: 'Welcoming the new year with cute glasses and silly pose selfies!' }
      ]
    },
    {
      id: '2024-02', monthName: 'February', year: 2024, yearCategory: 'year1', monthNum: 5, daysInMonth: 29, startDay: 4,
      photos: [
      ]
    },
    {
      id: '2024-03', monthName: 'March', year: 2024, yearCategory: 'year1', monthNum: 6, daysInMonth: 31, startDay: 5,
      photos: [
      ]
    },
    {
      id: '2024-04', monthName: 'April', year: 2024, yearCategory: 'year1', monthNum: 7, daysInMonth: 30, startDay: 1,
      photos: [
        { id: 2, src: './assets/photo2.jpg', date: 'April 6, 2024', day: 6, title: 'Sweet Cuddle Moments', location: '📍 Cozy Hugs', caption: 'Holding you tight and smiling together—my favorite place in the world.' }
      ]
    },
    {
      id: '2024-05', monthName: 'May', year: 2024, yearCategory: 'year1', monthNum: 8, daysInMonth: 31, startDay: 3,
      photos: [
        { id: 91, src: './assets/photo6.jpg', date: 'May 13, 2024', day: 13, title: 'Birthday Meetup Date', location: '📍 Birthday Meetup Date', caption: 'Meeting up on May 13, 2024 to celebrate my birthday together!' },
        { id: 92, src: './assets/photo7.jpg', date: 'May 13, 2024', day: 13, title: 'Birthday Celebration Moments', location: '📍 Birthday Meetup Date', caption: 'Special birthday date filled with smiles, warm moments, and endless love.' }
      ]
    },
    {
      id: '2024-06', monthName: 'June', year: 2024, yearCategory: 'year1', monthNum: 9, daysInMonth: 30, startDay: 6,
      photos: [
        { id: 101, src: './assets/photo11.jpg', date: 'June 3, 2024', day: 3, title: 'June Outdoor Outing', location: '📍 Outdoor Stroll', caption: 'Capturing bright summer smiles together.' },
        { id: 102, src: './assets/photo12.jpg', date: 'June 3, 2024', day: 3, title: 'Bridge Trail Thumbs Up', location: '📍 Mountain Bridge Trail', caption: 'Adventure day outdoors walking along the scenic river trail.' },
        { id: 103, src: './assets/photo15.jpg', date: 'June 3, 2024', day: 3, title: 'Summer Hangout Memories', location: '📍 Cozy Hangout', caption: 'Relaxing together during sweet summer moments.' }
      ]
    },
    {
      id: '2024-07', monthName: 'July', year: 2024, yearCategory: 'year1', monthNum: 10, daysInMonth: 31, startDay: 1,
      photos: [
      ]
    },
    {
      id: '2024-08', monthName: 'August', year: 2024, yearCategory: 'year1', monthNum: 11, daysInMonth: 31, startDay: 4,
      photos: [
      ]
    },
    {
      id: '2024-09', monthName: 'September', year: 2024, yearCategory: 'year1', monthNum: 12, daysInMonth: 30, startDay: 0,
      photos: [
        { id: 141, src: './assets/photo13.jpg', date: 'September 1, 2024', day: 1, title: 'Red Cushion Lounge Selfies', location: '📍 Home Cozy Chill', caption: 'Relaxing behind the cozy red cushion with silly tongue out faces!' },
        { id: 142, src: './assets/photo14.jpg', date: 'September 1, 2024', day: 1, title: 'Couch Kissy Face Shenanigans', location: '📍 Home Cozy Chill', caption: 'Group selfie shenanigans with kissy faces and nonstop giggles.' },
        { id: 143, src: './assets/photo16.jpg', date: 'September 1, 2024', day: 1, title: 'Cute Pressed Lips Selfie', location: '📍 Home Cozy Chill', caption: 'Your cute little pressed lips expression that I adore so much!' }
      ]
    },

    // Year 2 (Oct 2024 - Sep 2025)
    {
      id: '2024-10', monthName: 'October', year: 2024, yearCategory: 'year2', monthNum: 13, daysInMonth: 31, startDay: 2,
      photos: [
        { id: 15, src: './assets/anniversary_selfie.jpg', date: 'October 1, 2024', day: 1, title: '1st Anniversary Date Selfie', location: '📍 Anniversary Dinner Date', caption: 'Capturing our happy smiles together on our special 1st Anniversary date!' },
        { id: 151, src: './assets/anniversary_roses.jpg', date: 'October 1, 2024', day: 1, title: 'Handmade Blue Satin Roses Bouquet', location: '📍 1st Anniversary Gift', caption: 'A gorgeous bouquet of sparkling blue satin roses given to celebrate our 1st year of love.' },
        { id: 152, src: './assets/anniversary_walk.jpg', date: 'October 1, 2024', day: 1, title: 'Evening Stroll Under Fairy Lights', location: '📍 Night Promenade', caption: 'Walking under warm glowing lights together on our anniversary night.' }
      ]
    },
    {
      id: '2024-11', monthName: 'November', year: 2024, yearCategory: 'year2', monthNum: 14, daysInMonth: 30, startDay: 5,
      photos: [
        { id: 16, src: './assets/photo17.jpg', date: 'November 18, 2024', day: 18, title: 'Museum Exhibit Pictures', location: '📍 Glass Display Gallery', caption: 'Snapping pictures of intricate crafts and glass showcases.' }
      ]
    },
    {
      id: '2024-12', monthName: 'December', year: 2024, yearCategory: 'year2', monthNum: 15, daysInMonth: 31, startDay: 0,
      photos: [
        { id: 171, src: './assets/gateway_rooftop_garden1.jpg', date: 'December 24, 2024', day: 24, title: 'Birthday Date at Rooftop Garden', location: '📍 Gateway Mall Cubao, Rooftop Garden', caption: 'Celebrating her special birthday at Gateway Mall Cubao rooftop garden surrounded by greenery!' },
        { id: 172, src: './assets/gateway_rooftop_garden2.jpg', date: 'December 24, 2024', day: 24, title: 'Peace Signs & Silly Faces', location: '📍 Gateway Mall Cubao, Rooftop Garden', caption: 'Throwing peace signs and making cute silly expressions together in the garden.' },
        { id: 173, src: './assets/gateway_rooftop_garden3.jpg', date: 'December 24, 2024', day: 24, title: 'Cute Garden Selfie Poses', location: '📍 Gateway Mall Cubao, Rooftop Garden', caption: 'Sweet chin-resting pose with warm smiles during her birthday celebration date.' },
        { id: 174, src: './assets/gateway_photobooth_2024.jpg', date: 'December 24, 2024', day: 24, title: 'Korean Photobooth Photo Strip (인생네컷)', location: '📍 Korean Photobooth Studio, Cubao', caption: 'Taking cute photo booth strips with shark headbands, funny glasses, and big heart poses!' }
      ]
    },
    {
      id: '2025-01', monthName: 'January', year: 2025, yearCategory: 'year2', monthNum: 16, daysInMonth: 31, startDay: 3,
      photos: [
        { id: 18, src: './assets/photo18.jpg', date: 'January 14, 2025', day: 14, title: 'White Bow & Museum Strolls', location: '📍 Art Exhibit', caption: 'Walking beside glass jars filled with history.' }
      ]
    },
    {
      id: '2025-02', monthName: 'February', year: 2025, yearCategory: 'year2', monthNum: 17, daysInMonth: 28, startDay: 6,
      photos: [
        { id: 19, src: './assets/photo8.jpg', date: 'February 14, 2025', day: 14, title: 'Valentine’s Cuddle Session', location: '📍 Home Hugs', caption: 'Resting on my chest with the funniest cute scrunchy face!' },
        { id: 191, src: './assets/valentines_date_2025.png', date: 'February 14, 2025', day: 14, title: 'Valentine’s Date & Roses', location: '📍 Valentine’s Date', caption: 'A quick but full of memories date—food, purple roses, chocolates, and endless love!' }
      ]
    },
    {
      id: '2025-03', monthName: 'March', year: 2025, yearCategory: 'year2', monthNum: 18, daysInMonth: 31, startDay: 6,
      photos: [
        { id: 20, src: './assets/photo19.jpg', date: 'March 22, 2025', day: 22, title: 'Ancient Artifacts Tour', location: '📍 History Hall', caption: 'Exploring dimly lit ancient sculpture rooms.' }
      ]
    },
    {
      id: '2025-04', monthName: 'April', year: 2025, yearCategory: 'year2', monthNum: 19, daysInMonth: 30, startDay: 2,
      photos: [
        { id: 21, src: './assets/photo1.jpg', date: 'April 12, 2025', day: 12, title: 'Afternoon Mall Stroll', location: '📍 Plaza Walk', caption: 'Walking hand in hand through busy mall hallways.' }
      ]
    },
    {
      id: '2025-05', monthName: 'May', year: 2025, yearCategory: 'year2', monthNum: 20, daysInMonth: 31, startDay: 4,
      photos: [
        { id: 22, src: './assets/photo5.jpg', date: 'May 18, 2025', day: 18, title: 'May Store Walk', location: '📍 Shopping Aisle', caption: 'Browsing through colorful water bottles and tumblers.' }
      ]
    },
    {
      id: '2025-06', monthName: 'June', year: 2025, yearCategory: 'year2', monthNum: 21, daysInMonth: 30, startDay: 0,
      photos: [

      ]
    },
    {
      id: '2025-07', monthName: 'July', year: 2025, yearCategory: 'year2', monthNum: 22, daysInMonth: 31, startDay: 2,
      photos: [
        { id: 23, src: './assets/photo17.jpg', date: 'July 1, 2025', day: 1, title: 'Artifacts Gallery', location: '📍 National Museum of Natural History', caption: 'Admiring the natural history exhibits and intricate specimens together.' },
        { id: 231, src: './assets/photo18.jpg', date: 'July 1, 2025', day: 1, title: 'Museum Moments', location: '📍 National Museum of Natural History', caption: 'Walking through the sunlit atrium and gallery halls hand in hand.' },
        { id: 232, src: './assets/photo19.jpg', date: 'July 1, 2025', day: 1, title: 'History Hall', location: '📍 National Museum of Natural History', caption: 'Taking in the classic museum architecture and timeless displays.' },
        { id: 233, src: './assets/photo20.jpg', date: 'July 1, 2025', day: 1, title: 'Artifacts Gallery', location: '📍National Museum of Natural History', caption: 'Enjoying a cool evening walk along the water.' }
      ]
    },
    {
      id: '2025-08', monthName: 'August', year: 2025, yearCategory: 'year2', monthNum: 23, daysInMonth: 31, startDay: 5,
      photos: [
        { id: 25, src: './assets/photo17.jpg', date: 'August 9, 2025', day: 9, title: 'Museum Exhibit Photos', location: '📍 Cultural Display', caption: 'Capturing unique historic artifacts with your phone.' }
      ]
    },
    {
      id: '2025-09', monthName: 'September', year: 2025, yearCategory: 'year2', monthNum: 24, daysInMonth: 30, startDay: 1,
      photos: [
        { id: 26, src: './assets/photo3.jpg', date: 'September 14, 2025', day: 14, title: '2 Years Journey', location: '📍 Mall Walkway', caption: 'Celebrating 24 full months together!' }
      ]
    },

    // Year 3 (Oct 2025 - Jun 2026 / 33 Months)
    {
      id: '2025-10', monthName: 'October', year: 2025, yearCategory: 'year3', monthNum: 25, daysInMonth: 31, startDay: 3,
      photos: [
        { id: 271, src: './assets/arroceros_forest_canopy.jpg', date: 'October 5, 2025', day: 5, title: 'Arroceros Forest Park Walkway', location: '📍 Arroceros Forest Park, Manila', caption: 'Walking along the lush green elevated wooden trail on our late 2nd Anniversary celebration.' },
        { id: 272, src: './assets/arroceros_stairs_him.jpg', date: 'October 5, 2025', day: 5, title: '2nd Anniversary Date at Arroceros', location: '📍 Arroceros Forest Park, Manila', caption: 'Sitting on the wooden staircase surrounded by peaceful forest trees during our late 2nd anniversary date.' },
        { id: 273, src: './assets/arroceros_stairs_her_side.jpg', date: 'October 5, 2025', day: 5, title: 'Forest Park Moments', location: '📍 Arroceros Forest Park, Manila', caption: 'Looking out into the green canopy, enjoying a serene anniversary afternoon together.' },
        { id: 274, src: './assets/arroceros_stairs_her_candid.jpg', date: 'October 5, 2025', day: 5, title: 'Candid Forest Park Portrait', location: '📍 Arroceros Forest Park, Manila', caption: 'A sweet candid moment sitting on the wooden stairs in the heart of Manila’s urban forest.' },
        { id: 275, src: './assets/arroceros_stairs_her_smile.jpg', date: 'October 5, 2025', day: 5, title: 'Warm Anniversary Smile', location: '📍 Arroceros Forest Park, Manila', caption: 'Your beautiful smile captured on the wooden staircase, celebrating 2 full years of love.' },
        { id: 276, src: './assets/arroceros_stairs_her_tongue.jpg', date: 'October 5, 2025', day: 5, title: 'Playful Staircase Tongue-Out Pose', location: '📍 Arroceros Forest Park, Manila', caption: 'Silly and cute moment on the wooden staircase during our anniversary date!' },
        { id: 277, src: './assets/arroceros_stairs_her_gentle.jpg', date: 'October 5, 2025', day: 5, title: 'Gentle Smile on the Stairs', location: '📍 Arroceros Forest Park, Manila', caption: 'Your gentle gaze sitting comfortably on the forest park stairs.' },
        { id: 278, src: './assets/arroceros_railing_her_smile.jpg', date: 'October 5, 2025', day: 5, title: 'Railing Portrait by the Trees', location: '📍 Arroceros Forest Park, Manila', caption: 'Leaning on the wooden railing surrounded by beautiful green leaves.' },
        { id: 279, src: './assets/arroceros_stairs_her_pose.jpg', date: 'October 5, 2025', day: 5, title: 'Stairway Forest Portrait', location: '📍 Arroceros Forest Park, Manila', caption: 'Relaxing on the stairs, soaking in the natural peaceful breeze.' },
        { id: 280, src: './assets/arroceros_railing_her_tongue.jpg', date: 'October 5, 2025', day: 5, title: 'Silly Railing Pose', location: '📍 Arroceros Forest Park, Manila', caption: 'Making cute silly faces by the forest railing that always brighten my day!' },
        { id: 281, src: './assets/arroceros_tiesa_tree.jpg', date: 'October 5, 2025', day: 5, title: 'TIESA Tree Tag Sign', location: '📍 Arroceros Forest Park, Manila', caption: 'A cool tree tag sign hanging in the forest park during our anniversary stroll.' },
        { id: 282, src: './assets/kkv_sponges_wall.jpg', date: 'October 5, 2025', day: 5, title: 'Colorful Beauty Sponges Wall', location: '📍 KKV, Gateway Mall 2', caption: 'Admiring the aesthetic wall filled with colorful pastel beauty blender sponges at KKV!' },
        { id: 283, src: './assets/kkv_topdown_mirror_selfie.jpg', date: 'October 5, 2025', day: 5, title: 'Top-Down KKV Mirror Selfie', location: '📍 KKV, Gateway Mall 2', caption: 'Taking a silly top-down mirror selfie above the snack aisles at KKV Gateway Mall 2.' },
        { id: 284, src: './assets/kkv_store_mirror_selfie.jpg', date: 'October 5, 2025', day: 5, title: 'KKV Store Mirror Selfie', location: '📍 KKV, Gateway Mall 2', caption: 'Posing together in front of yellow KKV display frames with plushies and cute outfits!' }
      ]
    },
    {
      id: '2025-11', monthName: 'November', year: 2025, yearCategory: 'year3', monthNum: 26, daysInMonth: 30, startDay: 6,
      photos: [
        { id: 28, src: './assets/photo18.jpg', date: 'November 10, 2025', day: 10, title: 'Museum Stroll & Ribbon', location: '📍 Art Exhibit', caption: 'Capturing your elegance in white ribbon bows.' }
      ]
    },
    {
      id: '2025-12', monthName: 'December', year: 2025, yearCategory: 'year3', monthNum: 27, daysInMonth: 31, startDay: 1,
      photos: [
        { id: 291, src: './assets/birthday_21st_collage.png', date: 'December 24, 2025', day: 24, title: 'Happy 21st Birthday Dra-Este Bebbu!', location: '📍 21st Birthday Celebration', caption: 'Celebrating her 21st birthday with a beautiful photo collage—campus strolls, sunny smiles, and graduation vibes!' },
        { id: 292, src: './assets/boat_lifevest.png', date: 'December 24, 2025', day: 24, title: 'Sunset Boat Ride Adventure', location: '📍 Boat on the Water', caption: 'Peace sign and kissy face on a boat at sunset—wearing a life vest and living the adventure!' },
        { id: 29, src: './assets/photo16.jpg', date: 'December 25, 2025', day: 25, title: 'Cozy Holiday Selfies', location: '📍 Home Warmth', caption: 'Taking cute festive selfies with silly expressions.' }
      ]
    },
    {
      id: '2026-01', monthName: 'January', year: 2026, yearCategory: 'year3', monthNum: 28, daysInMonth: 31, startDay: 4,
      photos: [
        { id: 30, src: './assets/photo20.jpg', date: 'January 1, 2026', day: 1, title: 'New Year Museum Date', location: '📍 Crimson Gallery', caption: 'Starting the new year with culture, history, and hand-in-hand strolls.' }
      ]
    },
    {
      id: '2026-02', monthName: 'February', year: 2026, yearCategory: 'year3', monthNum: 29, daysInMonth: 28, startDay: 0,
      photos: [
        { id: 31, src: './assets/photo1.jpg', date: 'February 14, 2026', day: 14, title: 'Sweet Valentine Date', location: '📍 Red Ribbon Mall', caption: 'Valentine date filled with smiles and sweet cake.' }
      ]
    },
    {
      id: '2026-03', monthName: 'March', year: 2026, yearCategory: 'year3', monthNum: 30, daysInMonth: 31, startDay: 0,
      photos: [
        { id: 32, src: './assets/photo19.jpg', date: 'March 18, 2026', day: 18, title: 'Ancient Artifacts Tour', location: '📍 Sculpture Room', caption: 'Admiring historical treasures in dim gallery lights.' }
      ]
    },
    {
      id: '2026-04', monthName: 'April', year: 2026, yearCategory: 'year3', monthNum: 31, daysInMonth: 30, startDay: 3,
      photos: [
        { id: 33, src: './assets/photo17.jpg', date: 'April 22, 2026', day: 22, title: 'Museum Photo Capture', location: '📍 Cultural Display Case', caption: 'Taking photos of historical relics and artifacts.' }
      ]
    },
    {
      id: '2026-05', monthName: 'May', year: 2026, yearCategory: 'year3', monthNum: 32, daysInMonth: 31, startDay: 5,
      photos: [
        { id: 34, src: './assets/photo9.jpg', date: 'May 16, 2026', day: 16, title: 'Sweet Indoor Couple Selfie', location: '📍 Cozy Hours', caption: 'Glasses, smiles, and leaning on each other.' }
      ]
    },
    {
      id: '2026-06', monthName: 'June', year: 2026, yearCategory: 'year3', monthNum: 33, daysInMonth: 30, startDay: 1,
      photos: [
        { id: 35, src: './assets/photo2.jpg', date: 'June 24, 2026', day: 24, title: 'Happy 33rd Monthsarry Bebbu!', location: '📍 Endless Love', caption: '33 Months of laughter, growth, and unconditional affection. Happy Monthsarry Bebbu!' }
      ]
    }
  ];

  // Flatten baseline memories into normalized records with YYYY-MM-DD
  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  function toIsoDate(year, monthIndex, day) {
    return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  function formatLongDate(isoDate) {
    const [y, m, d] = isoDate.split('-').map(Number);
    if (!y || !m || !d) return isoDate;
    return `${MONTH_NAMES[m - 1]} ${d}, ${y}`;
  }

  const baselineMemories = [];
  BASELINE_SEED_MONTHS.forEach(m => {
    const [yStr, mStr] = m.id.split('-');
    const y = Number(yStr);
    const mIdx = Number(mStr) - 1;
    m.photos.forEach(p => {
      baselineMemories.push({
        id: `base-${p.id}`,
        memory_date: toIsoDate(y, mIdx, p.day),
        day: p.day,
        date: p.date,
        src: p.src,
        title: p.title,
        location: p.location || '',
        caption: p.caption || '',
        is_hero_slide: false
      });
    });
  });

  // IndexedDB Storage for local static previews (avoids 5 MB localStorage quota)
  const IDB_NAME = 'bebbu_memories_db';
  const IDB_STORE = 'uploaded_memories';

  function openMemoriesDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function loadIndexedDBMemories() {
    try {
      const db = await openMemoriesDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const store = tx.objectStore(IDB_STORE);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } catch {
      return [];
    }
  }

  async function saveIndexedDBMemory(record) {
    const db = await openMemoriesDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function deleteIndexedDBMemory(id) {
    try {
      const db = await openMemoriesDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Ignore IndexedDB unavailability
    }
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeImageUrl(url) {
    const s = String(url ?? '').trim();
    if (
      s.startsWith('data:image/') ||
      s.startsWith('https://') ||
      s.startsWith('./') ||
      s.startsWith('/') ||
      s.startsWith('http://localhost') ||
      s.startsWith('http://127.0.0.1')
    ) {
      return s;
    }
    return '';
  }

  let syncToastTimer = null;
  function showSyncToast(message, isError = false) {
    const toast = document.getElementById('sync-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.setAttribute('role', isError ? 'alert' : 'status');
    toast.classList.toggle('sync-toast--error', Boolean(isError));
    toast.classList.add('active');
    if (syncToastTimer) clearTimeout(syncToastTimer);
    syncToastTimer = setTimeout(() => {
      toast.classList.remove('active');
    }, isError ? 6000 : 3500);
  }

  let firestoreDbPromise = null;
  function getFirestoreDb() {
    if (firestoreDbPromise) return firestoreDbPromise;
    firestoreDbPromise = (async () => {
      if (!window.firebase || typeof window.firebase.firestore !== 'function') {
        throw new Error('Firebase SDK failed to load. Check your internet connection.');
      }
      if (!window.firebase.apps || window.firebase.apps.length === 0) {
        const res = await fetch('/api/config', { cache: 'no-store' });
        if (!res.ok) {
          throw new Error(`Could not load Firebase config (/api/config returned ${res.status}).`);
        }
        const cfg = await res.json();
        if (!cfg || !cfg.apiKey || !cfg.projectId) {
          throw new Error('Firebase Web config is incomplete on the server (/api/config).');
        }
        window.firebase.initializeApp(cfg);
      }
      return window.firebase.firestore();
    })().catch((err) => {
      // Allow retrying on the next user action after transient network errors
      firestoreDbPromise = null;
      throw err;
    });
    return firestoreDbPromise;
  }

  function mapCalendarMemoryDoc(docId, data) {
    if (!data || typeof data.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.date)) {
      return null;
    }
    const imgUrl = safeImageUrl(data.imageUrl);
    if (!imgUrl) return null;
    const dayNum = Number(data.day) || Number(data.date.split('-')[2]);
    let createdMs = 0;
    if (data.createdAt && typeof data.createdAt.toMillis === 'function') {
      createdMs = data.createdAt.toMillis();
    } else if (typeof data.createdAt === 'string') {
      createdMs = Date.parse(data.createdAt) || 0;
    }
    return {
      id: docId,
      memory_date: data.date,
      day: dayNum,
      date: formatLongDate(data.date),
      src: imgUrl,
      title: String(data.title || 'Memory'),
      location: '',
      caption: String(data.caption || ''),
      storagePath: data.storagePath || null,
      createdMs,
      source: 'firestore',
      is_hero_slide: false
    };
  }

  function compressImageUnder500KB(file, maxBytes = 480000) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        const widths = [1280, 1024, 800, 640];
        const qualities = [0.80, 0.68, 0.56, 0.45];
        for (const maxWidth of widths) {
          let { width, height } = img;
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas context unavailable'));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          for (const q of qualities) {
            let dataUrl = canvas.toDataURL('image/webp', q);
            if (!dataUrl.startsWith('data:image/webp')) {
              dataUrl = canvas.toDataURL('image/jpeg', q);
            }
            if (dataUrl.length <= maxBytes) {
              resolve(dataUrl);
              return;
            }
            const jpegUrl = canvas.toDataURL('image/jpeg', q);
            if (jpegUrl.length <= maxBytes) {
              resolve(jpegUrl);
              return;
            }
          }
        }
        reject(new Error('Image could not be compressed under 500 KB for Firestore.'));
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        reject(new Error('Failed to load image for compression.'));
      };
      img.src = objUrl;
    });
  }

  function compressImageToDataUrl(file, maxWidth = 1600) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/webp', 0.85);
        resolve(dataUrl.startsWith('data:image/webp') ? dataUrl : canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to load image'));
      };
      img.src = url;
    });
  }

  function compressImageToBlob(file, maxWidth = 1600) {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => resolve(blob || file),
          'image/webp',
          0.85
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(file);
      };
      img.src = url;
    });
  }

  // DOM Elements
  const calendarContainer = document.getElementById('calendar-view-container');
  const gridContainer = document.getElementById('grid-view-container');
  const btnCalendarView = document.getElementById('btn-calendar-view');
  const btnGridView = document.getElementById('btn-grid-view');
  const btnAddPhoto = document.getElementById('btn-add-photo');
  const filtersContainer = document.getElementById('gallery-filters');
  const memoriesSubtitle = document.getElementById('memories-subtitle');

  const calendarModal = document.getElementById('calendar-album-modal');
  const calendarModalClose = document.getElementById('calendar-modal-close');
  const albumBadge = document.getElementById('album-badge');
  const albumTitle = document.getElementById('album-title');
  const albumSubtitle = document.getElementById('album-subtitle');
  const albumPhotosGrid = document.getElementById('album-photos-grid');
  const albumShowMonthBtn = document.getElementById('album-show-month-btn');
  const albumAddPhotoBtn = document.getElementById('album-add-photo-btn');

  // Add Memory Modal elements
  const addMemoryModal = document.getElementById('add-memory-modal');
  const addMemoryClose = document.getElementById('add-memory-close');
  const addMemoryForm = document.getElementById('add-memory-form');
  const addMemoryFilesInput = document.getElementById('add-memory-files');
  const addMemoryPreview = document.getElementById('add-memory-preview');
  const addMemoryDateInput = document.getElementById('add-memory-date');
  const addMemoryLocationInput = document.getElementById('add-memory-location');
  const addMemoryTitleInput = document.getElementById('add-memory-title-input');
  const addMemoryCaptionInput = document.getElementById('add-memory-caption');
  const addMemoryHeroCheckbox = document.getElementById('add-memory-hero');
  const addMemoryStatus = document.getElementById('add-memory-status');
  const addMemorySubmitBtn = document.getElementById('add-memory-submit');
  const addMemoryCancelBtn = document.getElementById('add-memory-cancel');
  const addMemoryProgressWrap = document.getElementById('add-memory-progress-wrap');
  const addMemoryProgressBar = document.getElementById('add-memory-progress-bar');
  const addMemoryProgressText = document.getElementById('add-memory-progress-text');
  const errAddFiles = document.getElementById('err-add-files');
  const errAddDate = document.getElementById('err-add-date');
  const errAddTitle = document.getElementById('err-add-title');
  const memoriesLiveStatus = document.getElementById('memories-live-status');
  const addVoiceRecordBtn = document.getElementById('add-voice-record-btn');
  const addVoiceDurationEl = document.getElementById('add-voice-duration');
  const albumVoiceNotesEl = document.getElementById('album-voice-notes');

  let recordedVoiceBlob = null;
  let recordedVoiceSeconds = 0;
  let activeMediaRecorder = null;
  let voiceInterval = null;

  if (addVoiceRecordBtn) {
    addVoiceRecordBtn.addEventListener('click', async () => {
      if (activeMediaRecorder && activeMediaRecorder.state === 'recording') {
        activeMediaRecorder.stop();
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mr = new MediaRecorder(stream);
        const chunks = [];
        const started = Date.now();
        mr.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
        mr.onstop = () => {
          stream.getTracks().forEach(t => t.stop());
          if (voiceInterval) clearInterval(voiceInterval);
          recordedVoiceBlob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
          recordedVoiceSeconds = Math.round((Date.now() - started) / 1000);
          addVoiceRecordBtn.textContent = '🎙 Re-record Voice Note';
          if (addVoiceDurationEl) addVoiceDurationEl.textContent = `Recorded ${recordedVoiceSeconds}s`;
        };
        activeMediaRecorder = mr;
        mr.start();
        addVoiceRecordBtn.textContent = '⏹ Stop Recording';
        voiceInterval = setInterval(() => {
          const secs = Math.round((Date.now() - started) / 1000);
          if (addVoiceDurationEl) addVoiceDurationEl.textContent = `${secs}s / 60s`;
          if (secs >= 60 && mr.state === 'recording') mr.stop();
        }, 500);
      } catch {
        if (addMemoryStatus) addMemoryStatus.textContent = 'Microphone permission unavailable.';
      }
    });
  }

  let currentViewMode = 'calendar';
  let currentActiveFilter = 'all';
  let allMemories = [...baselineMemories];
  let monthsData = [];
  let allFlattenedPhotos = [];
  let activeAlbumMonth = null;
  let activeAlbumDay = null;
  let lastRenderedMonthKey = '';

  function buildDynamicMonths(memoriesList) {
    const startParts = getManilaDateParts(START_DATE);
    const startYear = startParts.year; // 2023
    const startMonthIdx = startParts.monthIndex; // 9 (October)

    const nowParts = getManilaDateParts(new Date());
    let endYear = nowParts.year;
    let endMonthIdx = nowParts.monthIndex;

    memoriesList.forEach(mem => {
      if (!mem.memory_date) return;
      const [y, m] = mem.memory_date.split('-').map(Number);
      if (y && m) {
        const mIdx = m - 1;
        if (y > endYear || (y === endYear && mIdx > endMonthIdx)) {
          endYear = y;
          endMonthIdx = mIdx;
        }
      }
    });

    const totalMonths = Math.max(1, (endYear - startYear) * 12 + (endMonthIdx - startMonthIdx) + 1);
    const byMonth = {};
    memoriesList.forEach(mem => {
      const key = (mem.memory_date || '').slice(0, 7);
      if (!key) return;
      if (!byMonth[key]) byMonth[key] = [];
      byMonth[key].push(mem);
    });

    const result = [];
    for (let i = 0; i < totalMonths; i++) {
      const d = new Date(Date.UTC(startYear, startMonthIdx + i, 1));
      const y = d.getUTCFullYear();
      const mIdx = d.getUTCMonth();
      const id = `${y}-${String(mIdx + 1).padStart(2, '0')}`;
      const monthNum = i + 1;
      const yearNum = Math.floor((monthNum - 1) / 12) + 1;
      const daysInMonth = new Date(Date.UTC(y, mIdx + 1, 0)).getUTCDate();
      const startDay = d.getUTCDay();
      const photos = (byMonth[id] || []).slice().sort((a, b) => a.memory_date.localeCompare(b.memory_date));

      result.push({
        id,
        monthName: MONTH_NAMES[mIdx],
        year: y,
        yearNum,
        yearCategory: `year${yearNum}`,
        monthNum,
        totalMonths,
        daysInMonth,
        startDay,
        photos
      });
    }

    return result;
  }

  function rebuildFlattenedPhotos() {
    allFlattenedPhotos = [];
    monthsData.forEach(m => {
      m.photos.forEach(p => {
        allFlattenedPhotos.push({
          id: p.id,
          src: p.src,
          alt: p.title,
          title: p.title,
          desc: `${p.date || formatLongDate(p.memory_date)}${p.location ? ' • ' + p.location : ''}\n${p.caption || ''}`
        });
      });
    });
  }

  function renderFilterTabs() {
    if (!filtersContainer) return;
    const totalMonths = monthsData.length;
    if (memoriesSubtitle) {
      memoriesSubtitle.textContent = `${totalMonths} Months of Memories Captured in Time`;
    }

    const maxYearNum = monthsData.reduce((acc, m) => Math.max(acc, m.yearNum), 1);
    let html = `<button type="button" class="filter-btn ${currentActiveFilter === 'all' ? 'active' : ''}" data-filter="all" aria-pressed="${currentActiveFilter === 'all'}">All <span class="tabular-nums">${totalMonths}</span> Months</button>`;

    for (let y = 1; y <= maxYearNum; y++) {
      const startM = (y - 1) * 12 + 1;
      const endM = Math.min(y * 12, totalMonths);
      const startCalYear = 2023 + y - 1;
      const endCalYear = startCalYear + 1;
      const cat = `year${y}`;
      html += `<button type="button" class="filter-btn ${currentActiveFilter === cat ? 'active' : ''}" data-filter="${cat}" aria-pressed="${currentActiveFilter === cat}">Year ${y} • Months ${startM} - ${endM} (${startCalYear} - ${endCalYear})</button>`;
    }

    filtersContainer.innerHTML = html;
    filtersContainer.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        filtersContainer.querySelectorAll('.filter-btn').forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        currentActiveFilter = btn.getAttribute('data-filter') || 'all';
        renderCalendarView(currentActiveFilter);
        renderGridView(currentActiveFilter);
        if (memoriesLiveStatus) {
          memoriesLiveStatus.textContent = `Showing ${btn.textContent.trim()}.`;
        }
      });
    });
  }

  // Render Calendar Grid
  function renderCalendarView(filterCategory) {
    if (!calendarContainer) return;
    calendarContainer.innerHTML = '';

    const filteredMonths = monthsData.filter(m => {
      if (filterCategory === 'all') return true;
      return m.yearCategory === filterCategory;
    });

    filteredMonths.forEach((m, idx) => {
      const card = document.createElement('div');
      card.className = 'month-calendar-card reveal';
      card.style.setProperty('--reveal-delay', `${(idx % 3) * 60}ms`);

      const memoryDaysMap = {};
      m.photos.forEach(p => {
        const dayNum = p.day || Number((p.memory_date || '').split('-')[2]);
        if (!dayNum) return;
        if (!memoryDaysMap[dayNum]) memoryDaysMap[dayNum] = [];
        memoryDaysMap[dayNum].push(p);
      });

      let daysHtml = '';
      for (let i = 0; i < m.startDay; i++) {
        daysHtml += `<div class="cal-day empty"></div>`;
      }
      for (let d = 1; d <= m.daysInMonth; d++) {
        const dayPhotos = memoryDaysMap[d] || [];
        const isoDate = `${m.id}-${String(d).padStart(2, '0')}`;
        if (dayPhotos.length > 0) {
          const countPill = dayPhotos.length > 1 ? `<span class="cal-day-count">${dayPhotos.length}</span>` : '';
          const label = `${m.monthName} ${d}, ${m.year} — ${dayPhotos.length} memor${dayPhotos.length === 1 ? 'y' : 'ies'}`;
          daysHtml += `
            <div class="cal-day has-memory" role="button" tabindex="0" data-month-id="${m.id}" data-day="${d}" data-date="${isoDate}" title="${label}" aria-label="${label}">
              <span class="tabular-nums">${d}</span>
              <span class="cal-heart">💖</span>
              ${countPill}
            </div>
          `;
        } else {
          const emptyLabel = `Add a photo for ${m.monthName} ${d}, ${m.year}`;
          daysHtml += `
            <div class="cal-day" role="button" tabindex="0" data-month-id="${m.id}" data-day="${d}" data-date="${isoDate}" title="${emptyLabel}" aria-label="${emptyLabel}">
              <span class="tabular-nums">${d}</span>
            </div>
          `;
        }
      }

      const totalPhotos = m.photos.length;
      const yearLabel = `Year ${m.yearNum}`;

      card.innerHTML = `
        <div class="month-header">
          <div class="month-title-group">
            <h3 class="month-name">${m.monthName} ${m.year}</h3>
            <span class="month-year-sub">${yearLabel} • Month ${m.monthNum} of ${m.totalMonths}</span>
          </div>
          <button class="month-photo-badge" data-month-id="${m.id}">
            📷 <span class="tabular-nums">${totalPhotos}</span> ${totalPhotos === 1 ? 'Photo' : 'Photos'}
          </button>
        </div>

        <div class="cal-days-header">
          <span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span>
        </div>

        <div class="cal-days-grid">
          ${daysHtml}
        </div>

        <div class="month-card-footer">
          <span class="month-memory-desc">${m.photos[0] ? m.photos[0].title : 'Click any date to add a memory'}</span>
          <button class="month-open-btn" data-month-id="${m.id}">
            Open Album →
          </button>
        </div>
      `;

      calendarContainer.appendChild(card);
    });

    // Attach click & keyboard events to all day cells and month album buttons
    calendarContainer.querySelectorAll('.cal-day[data-date]').forEach(el => {
      const handleDayActivate = () => {
        const monthId = el.getAttribute('data-month-id');
        const day = Number(el.getAttribute('data-day'));
        const isoDate = el.getAttribute('data-date');
        const selectedMonth = monthsData.find(m => m.id === monthId);
        if (!selectedMonth) return;

        if (el.classList.contains('has-memory')) {
          openCalendarAlbumModal(selectedMonth, day);
        } else {
          openAddMemoryModal(isoDate);
        }
      };

      el.addEventListener('click', handleDayActivate);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleDayActivate();
        }
      });
    });

    calendarContainer.querySelectorAll('.month-photo-badge, .month-open-btn').forEach(el => {
      el.addEventListener('click', () => {
        const monthId = el.getAttribute('data-month-id');
        const selectedMonth = monthsData.find(m => m.id === monthId);
        if (selectedMonth) {
          openCalendarAlbumModal(selectedMonth, null);
        }
      });
    });

    observeReveals(calendarContainer);
  }

  // Render Grid View
  function renderGridView(filterCategory) {
    if (!gridContainer) return;
    gridContainer.innerHTML = '';

    const filteredMonths = monthsData.filter(m => {
      if (filterCategory === 'all') return true;
      return m.yearCategory === filterCategory;
    });

    let cardIdx = 0;
    filteredMonths.forEach(m => {
      m.photos.forEach(p => {
        const currentIndex = allFlattenedPhotos.findIndex(item => item.id === p.id || (item.title === p.title && item.src === p.src));
        const card = document.createElement('div');
        card.className = 'memory-card reveal';
        card.style.setProperty('--reveal-delay', `${(cardIdx % 3) * 60}ms`);
        cardIdx++;
        card.setAttribute('data-category', m.yearCategory);

        const yearTag = `Year ${m.yearNum} • Month ${m.monthNum}`;
        const displayDate = p.date || formatLongDate(p.memory_date);

        const safeTitle = escapeHtml(p.title);
        const safeCaption = escapeHtml(p.caption || '');
        const safeLoc = escapeHtml(p.location || '');
        const safeSrc = escapeHtml(safeImageUrl(p.src));
        const safeDisplayDate = escapeHtml(displayDate);

        card.innerHTML = `
          <div class="memory-img-wrapper" role="button" tabindex="0" aria-label="View full photo: ${safeTitle} (${safeDisplayDate})" onclick="openLightboxFromIndex(${currentIndex >= 0 ? currentIndex : 0})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openLightboxFromIndex(${currentIndex >= 0 ? currentIndex : 0});}">
            <img src="${safeSrc}" alt="${safeTitle} — ${safeDisplayDate}" class="memory-img">
            <span class="memory-date-badge">${safeDisplayDate}</span>
            <div class="img-overlay">
              <span class="zoom-badge">🔍 Click to Expand</span>
            </div>
          </div>
          <div class="memory-content">
            <span class="memory-tag">${yearTag}</span>
            <h3 class="memory-title">${safeTitle}</h3>
            <p class="memory-desc">${safeCaption}</p>
            <div class="memory-footer">
              <span class="memory-location">${safeLoc}</span>
              <span class="memory-index tabular-nums">Month ${m.monthNum} / ${m.totalMonths}</span>
            </div>
          </div>
        `;
        gridContainer.appendChild(card);
        const gridImg = card.querySelector('img');
        if (gridImg) attachImageFallback(gridImg, p.src);
      });
    });

    observeReveals(gridContainer);
  }

  // Open Calendar Album Modal (filtered by day when filterDay is provided)
  function openCalendarAlbumModal(monthObj, filterDay = null) {
    if (!calendarModal) return;
    activeAlbumMonth = monthObj;
    activeAlbumDay = filterDay;

    const photosToShow = filterDay !== null
      ? monthObj.photos.filter(p => (p.day || Number((p.memory_date || '').split('-')[2])) === filterDay)
      : monthObj.photos;

    albumBadge.textContent = `YEAR ${monthObj.yearNum} • MONTH ${monthObj.monthNum} OF ${monthObj.totalMonths}`;
    albumTitle.textContent = filterDay !== null
      ? `${monthObj.monthName} ${filterDay}, ${monthObj.year}`
      : `${monthObj.monthName} ${monthObj.year} Photo Album`;

    if (albumAddPhotoBtn) {
      albumAddPhotoBtn.textContent = filterDay !== null ? '+ Add Photo to This Date' : '+ Add Photo';
    }

    if (photosToShow.length === 0) {
      albumSubtitle.textContent = filterDay !== null
        ? `No photos recorded yet for ${monthObj.monthName} ${filterDay}, ${monthObj.year}. Click "+ Add Photo to This Date" to add one!`
        : `No photos recorded yet for ${monthObj.monthName} ${monthObj.year}. Click "+ Add Photo" to add one!`;
    } else {
      albumSubtitle.textContent = `Showing ${photosToShow.length} captured moment${photosToShow.length > 1 ? 's' : ''}. Click any picture to view full-screen lightbox.`;
    }

    if (albumShowMonthBtn) {
      if (filterDay !== null) {
        albumShowMonthBtn.classList.remove('hidden');
      } else {
        albumShowMonthBtn.classList.add('hidden');
      }
    }

    if (albumVoiceNotesEl) {
      albumVoiceNotesEl.innerHTML = '';
      const voiceEntries = allMemories.filter(m => m.voice_url && m.memory_date.startsWith(monthObj.id) && (filterDay === null || m.day === filterDay));
      voiceEntries.forEach(vn => {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.5rem;padding:0.5rem 0.75rem;border-radius:12px;border:1px solid rgba(123,94,196,0.24);background:#FCFAFF;';
        row.innerHTML = `<span style="font-size:0.84rem;font-weight:600;color:#2E1D57;">🎙 ${vn.title} (<span class="voice-note-duration tabular-nums">${vn.voice_duration || 0}s</span>)</span><audio controls src="${vn.voice_url}" style="height:32px;"></audio>`;
        albumVoiceNotesEl.appendChild(row);
      });
    }

    albumPhotosGrid.innerHTML = '';

    photosToShow.forEach(p => {
      const globalIndex = allFlattenedPhotos.findIndex(item => item.id === p.id || (item.title === p.title && item.src === p.src));
      const displayDate = p.date || formatLongDate(p.memory_date);
      const isUserAdded = !String(p.id).startsWith('base-');
      const isLocalOnly = String(p.id).startsWith('local-');
      const safeTitle = escapeHtml(p.title);
      const safeCaption = escapeHtml(p.caption || '');
      const safeLoc = escapeHtml(p.location || '');
      const safeSrc = escapeHtml(safeImageUrl(p.src));
      const safeDisplayDate = escapeHtml(displayDate);

      const photoCard = document.createElement('div');
      photoCard.className = 'album-photo-card';
      photoCard.innerHTML = `
        <div class="album-photo-img-wrapper" role="button" tabindex="0" aria-label="View full photo: ${safeTitle} (${safeDisplayDate})">
          <img src="${safeSrc}" alt="${safeTitle} — ${safeDisplayDate}" class="album-photo-img">
          <span class="album-photo-date">${safeDisplayDate}</span>
        </div>
        <div class="album-photo-details">
          <h4 class="album-photo-title">${safeTitle}</h4>
          <p class="album-photo-caption">${safeCaption}</p>
          <span class="album-photo-location">${safeLoc}</span>
          ${isLocalOnly ? '<span class="album-local-badge">Local only — not synced</span>' : ''}
          ${isUserAdded ? `
            <div class="album-photo-actions">
              <button type="button" class="album-delete-btn" aria-label="Delete ${safeTitle}">Delete</button>
              <span class="album-delete-confirm-group hidden">
                <button type="button" class="album-delete-confirm-btn">Confirm Delete</button>
                <button type="button" class="album-delete-cancel-btn">Cancel</button>
              </span>
            </div>
          ` : ''}
        </div>
      `;

      const imgTrigger = photoCard.querySelector('.album-photo-img-wrapper');
      const openPhotoInLightbox = () => {
        closeAccessibleDialog(calendarModal, false);
        openLightboxFromIndex(globalIndex >= 0 ? globalIndex : 0);
      };
      if (imgTrigger) {
        imgTrigger.addEventListener('click', openPhotoInLightbox);
        imgTrigger.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openPhotoInLightbox();
          }
        });
      }

      if (isUserAdded) {
        const delBtn = photoCard.querySelector('.album-delete-btn');
        const confirmGroup = photoCard.querySelector('.album-delete-confirm-group');
        const confirmBtn = photoCard.querySelector('.album-delete-confirm-btn');
        const cancelBtn = photoCard.querySelector('.album-delete-cancel-btn');

        delBtn?.addEventListener('click', (e) => {
          e.stopPropagation();
          delBtn.classList.add('hidden');
          confirmGroup?.classList.remove('hidden');
          confirmBtn?.focus();
        });

        cancelBtn?.addEventListener('click', (e) => {
          e.stopPropagation();
          confirmGroup?.classList.add('hidden');
          delBtn?.classList.remove('hidden');
          delBtn?.focus();
        });

        confirmBtn?.addEventListener('click', async (e) => {
          e.stopPropagation();
          confirmBtn.disabled = true;
          const memId = String(p.id);
          if (memId.startsWith('local-')) {
            await deleteIndexedDBMemory(memId);
            cachedLocalMemories = cachedLocalMemories.filter(item => String(item.id) !== memId);
            showSyncToast(`Removed local-only photo "${p.title}".`);
          } else {
            try {
              const db = await getFirestoreDb();
              await db.collection('calendar_memories').doc(memId).delete();
              if (p.storagePath && window.firebase && typeof window.firebase.storage === 'function') {
                await window.firebase.storage().ref(p.storagePath).delete().catch((stErr) => {
                  console.error('[calendar_memories] Storage delete warning:', stErr);
                });
              }
              firestoreMemories = firestoreMemories.filter(item => String(item.id) !== memId);
              showSyncToast(`Deleted "${p.title}" from Firestore.`);
            } catch (err) {
              console.error('[calendar_memories] Delete failed:', err);
              showSyncToast(`Could not delete from Firestore: ${err.message || err.code || 'unknown error'}`, true);
              confirmBtn.disabled = false;
              return;
            }
          }
          allMemories = mergeAllMemories();
          refreshCalendarAndGallery();
          const refreshedMonth = monthsData.find(m => m.id === monthObj.id);
          if (refreshedMonth) {
            openCalendarAlbumModal(refreshedMonth, activeAlbumDay);
            albumSubtitle.textContent = `Removed "${p.title}". ${albumSubtitle.textContent}`;
          } else {
            closeCalendarAlbumModal();
          }
        });
      }

      albumPhotosGrid.appendChild(photoCard);
      const albumImg = photoCard.querySelector('img');
      if (albumImg) attachImageFallback(albumImg, p.src);
    });

    openAccessibleDialog(calendarModal, calendarModalClose);
  }

  function closeCalendarAlbumModal() {
    closeAccessibleDialog(calendarModal, true);
  }

  if (albumShowMonthBtn) {
    albumShowMonthBtn.addEventListener('click', () => {
      if (activeAlbumMonth) openCalendarAlbumModal(activeAlbumMonth, null);
    });
  }

  if (albumAddPhotoBtn) {
    albumAddPhotoBtn.addEventListener('click', () => {
      if (!activeAlbumMonth) return;
      const dayNum = activeAlbumDay !== null ? activeAlbumDay : 1;
      const prefill = `${activeAlbumMonth.id}-${String(dayNum).padStart(2, '0')}`;
      closeAccessibleDialog(calendarModal, false);
      openAddMemoryModal(prefill);
    });
  }

  if (calendarModalClose) {
    calendarModalClose.addEventListener('click', closeCalendarAlbumModal);
  }
  if (calendarModal) {
    calendarModal.addEventListener('click', (e) => {
      if (e.target === calendarModal) closeCalendarAlbumModal();
    });
  }

  function clearAddMemoryErrors() {
    [
      [addMemoryFilesInput, errAddFiles],
      [addMemoryDateInput, errAddDate],
      [addMemoryTitleInput, errAddTitle]
    ].forEach(([input, errEl]) => {
      if (input) input.removeAttribute('aria-invalid');
      if (errEl) errEl.textContent = '';
    });
  }

  function setUploadProgress(percent) {
    if (!addMemoryProgressWrap || !addMemoryProgressBar || !addMemoryProgressText) return;
    if (percent === null) {
      addMemoryProgressWrap.classList.add('hidden');
      addMemoryProgressWrap.setAttribute('aria-hidden', 'true');
      addMemoryProgressBar.style.width = '0%';
      addMemoryProgressText.textContent = '0%';
      return;
    }
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    addMemoryProgressWrap.classList.remove('hidden');
    addMemoryProgressWrap.setAttribute('aria-hidden', 'false');
    addMemoryProgressBar.style.width = `${clamped}%`;
    addMemoryProgressText.textContent = `${clamped}%`;
  }

  // Add Memory Modal Logic
  function openAddMemoryModal(prefillDate) {
    if (!addMemoryModal) return;
    const todayIso = formatManilaDateKey(new Date());
    if (addMemoryDateInput) addMemoryDateInput.value = prefillDate || todayIso;
    if (addMemoryFilesInput) addMemoryFilesInput.value = '';
    if (addMemoryPreview) addMemoryPreview.innerHTML = '';
    if (addMemoryTitleInput) addMemoryTitleInput.value = '';
    if (addMemoryLocationInput) addMemoryLocationInput.value = '';
    if (addMemoryCaptionInput) addMemoryCaptionInput.value = '';
    if (addMemoryHeroCheckbox) addMemoryHeroCheckbox.checked = false;
    if (addMemoryStatus) addMemoryStatus.textContent = '';
    if (addMemorySubmitBtn) addMemorySubmitBtn.disabled = false;
    clearAddMemoryErrors();
    setUploadProgress(null);
    recordedVoiceBlob = null;
    recordedVoiceSeconds = 0;
    if (addVoiceRecordBtn) addVoiceRecordBtn.textContent = '🎙 Record Voice Note (max 60s)';
    if (addVoiceDurationEl) addVoiceDurationEl.textContent = '';

    openAccessibleDialog(addMemoryModal, addMemoryFilesInput || addMemoryClose);
  }

  function closeAddMemoryModal() {
    closeAccessibleDialog(addMemoryModal, true);
  }

  if (btnAddPhoto) {
    btnAddPhoto.addEventListener('click', () => openAddMemoryModal());
  }
  if (addMemoryClose) {
    addMemoryClose.addEventListener('click', closeAddMemoryModal);
  }
  if (addMemoryCancelBtn) {
    addMemoryCancelBtn.addEventListener('click', closeAddMemoryModal);
  }
  if (addMemoryModal) {
    addMemoryModal.addEventListener('click', (e) => {
      if (e.target === addMemoryModal) closeAddMemoryModal();
    });
  }

  if (addMemoryFilesInput && addMemoryPreview) {
    addMemoryFilesInput.addEventListener('change', async () => {
      addMemoryPreview.innerHTML = '';
      const files = Array.from(addMemoryFilesInput.files || []);
      files.forEach(f => {
        const img = document.createElement('img');
        img.src = URL.createObjectURL(f);
        img.alt = f.name;
        img.onload = () => URL.revokeObjectURL(img.src);
        addMemoryPreview.appendChild(img);
      });
      if (files.length > 0 && addMemoryTitleInput && !addMemoryTitleInput.value.trim()) {
        addMemoryTitleInput.value = files[0].name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      }
      // EXIF DateTimeOriginal auto-detection via exifr
      if (files.length > 0 && window.exifr && typeof window.exifr.parse === 'function') {
        try {
          const parsed = await window.exifr.parse(files[0], ['DateTimeOriginal', 'CreateDate']);
          const dt = parsed && (parsed.DateTimeOriginal || parsed.CreateDate);
          if (dt instanceof Date && !Number.isNaN(dt.getTime()) && addMemoryDateInput) {
            const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
            addMemoryDateInput.value = iso;
            if (addMemoryStatus) addMemoryStatus.textContent = `Date from photo (EXIF): ${iso}`;
          }
        } catch {
          // Ignore EXIF read failures
        }
      }
    });
  }

  function refreshCalendarAndGallery(newHeroPhotos = []) {
    monthsData = buildDynamicMonths(allMemories);
    rebuildFlattenedPhotos();
    renderFilterTabs();
    renderCalendarView(currentActiveFilter);
    renderGridView(currentActiveFilter);

    if (newHeroPhotos.length > 0) {
      newHeroPhotos.forEach(src => {
        if (!HERO_PHOTOS.includes(src)) HERO_PHOTOS.unshift(src);
      });
      initHeroSlideshow();
    }

    lastRenderedMonthKey = formatManilaMonthKey(new Date());
  }

  if (addMemoryForm) {
    addMemoryFilesInput?.addEventListener('change', () => {
      if (addMemoryFilesInput.files?.length) {
        addMemoryFilesInput.removeAttribute('aria-invalid');
        if (errAddFiles) errAddFiles.textContent = '';
      }
    });
    addMemoryDateInput?.addEventListener('input', () => {
      if (addMemoryDateInput.value) {
        addMemoryDateInput.removeAttribute('aria-invalid');
        if (errAddDate) errAddDate.textContent = '';
      }
    });
    addMemoryTitleInput?.addEventListener('input', () => {
      if (addMemoryTitleInput.value.trim()) {
        addMemoryTitleInput.removeAttribute('aria-invalid');
        if (errAddTitle) errAddTitle.textContent = '';
      }
    });

    addMemoryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAddMemoryErrors();

      const files = Array.from(addMemoryFilesInput?.files || []);
      const memoryDate = addMemoryDateInput?.value || '';
      const baseTitle = addMemoryTitleInput?.value.trim() || '';
      const location = addMemoryLocationInput?.value.trim() || '';
      const caption = addMemoryCaptionInput?.value.trim() || '';
      const isHero = Boolean(addMemoryHeroCheckbox?.checked);

      let firstInvalid = null;
      if (files.length === 0) {
        addMemoryFilesInput?.setAttribute('aria-invalid', 'true');
        if (errAddFiles) errAddFiles.textContent = 'Please select at least one JPEG, PNG, or WebP photo.';
        firstInvalid = firstInvalid || addMemoryFilesInput;
      } else if (files.some(f => !['image/jpeg', 'image/png', 'image/webp'].includes(f.type))) {
        addMemoryFilesInput?.setAttribute('aria-invalid', 'true');
        if (errAddFiles) errAddFiles.textContent = 'Only JPEG, PNG, or WebP images are supported.';
        firstInvalid = firstInvalid || addMemoryFilesInput;
      }

      if (!memoryDate) {
        addMemoryDateInput?.setAttribute('aria-invalid', 'true');
        if (errAddDate) errAddDate.textContent = 'Please pick a memory date.';
        firstInvalid = firstInvalid || addMemoryDateInput;
      }

      if (!baseTitle) {
        addMemoryTitleInput?.setAttribute('aria-invalid', 'true');
        if (errAddTitle) errAddTitle.textContent = 'Please add a short title for this memory.';
        firstInvalid = firstInvalid || addMemoryTitleInput;
      }

      if (firstInvalid) {
        if (addMemoryStatus) addMemoryStatus.textContent = 'Please fix the highlighted fields before saving.';
        firstInvalid.focus();
        return;
      }

      if (addMemorySubmitBtn) addMemorySubmitBtn.disabled = true;
      setUploadProgress(5);
      if (addMemoryStatus) addMemoryStatus.textContent = `Connecting to Firestore...`;

      let db;
      try {
        db = await getFirestoreDb();
      } catch (err) {
        console.error('[calendar_memories] Firestore init failed:', err);
        const msg = `Could not connect to Firestore: ${err.message || err.code || 'unknown error'}`;
        if (addMemoryStatus) addMemoryStatus.textContent = msg;
        showSyncToast(msg, true);
        setUploadProgress(null);
        if (addMemorySubmitBtn) addMemorySubmitBtn.disabled = false;
        return;
      }

      const [yearStr, monthStr, dayStr] = memoryDate.split('-');
      const yearNum = Number(yearStr);
      const monthNum = Number(monthStr);
      const dayNum = Number(dayStr);
      const formattedDate = formatLongDate(memoryDate);
      const combinedCaption = (caption && location)
        ? `${caption} (${location})`
        : (caption || location || '');
      const finalCaption = combinedCaption.slice(0, 600);

      const newRecords = [];
      const newHeroUrls = [];

      for (let i = 0; i < files.length; i++) {
        setUploadProgress(((i + 0.3) / files.length) * 100);
        const file = files[i];
        const rawTitle = files.length > 1 ? `${baseTitle} (${i + 1})` : baseTitle;
        const safeTitle = rawTitle.slice(0, 160);

        if (addMemoryStatus) {
          addMemoryStatus.textContent = `Compressing & saving photo ${i + 1} of ${files.length} to Firestore...`;
        }

        try {
          const imageUrl = await compressImageUnder500KB(file, 480000);
          setUploadProgress(((i + 0.7) / files.length) * 100);

          const docRef = await db.collection('calendar_memories').add({
            date: memoryDate,
            year: yearNum,
            month: monthNum,
            day: dayNum,
            title: safeTitle,
            caption: finalCaption,
            imageUrl,
            storagePath: null,
            createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
          });

          const savedRecord = {
            id: docRef.id,
            memory_date: memoryDate,
            day: dayNum,
            date: formattedDate,
            src: imageUrl,
            title: safeTitle,
            location: '',
            caption: finalCaption,
            storagePath: null,
            createdMs: Date.now(),
            source: 'firestore',
            is_hero_slide: isHero
          };
          newRecords.push(savedRecord);
          if (isHero) newHeroUrls.push(savedRecord.src);
          setUploadProgress(((i + 1) / files.length) * 100);
        } catch (err) {
          console.error('[calendar_memories] Save failed:', err);
          const msg = `Failed to save to Firestore: ${err.message || err.code || 'unknown error'}`;
          if (addMemoryStatus) addMemoryStatus.textContent = msg;
          showSyncToast(msg, true);
          setUploadProgress(null);
          if (addMemorySubmitBtn) addMemorySubmitBtn.disabled = false;
          return;
        }
      }

      const existingIds = new Set(firestoreMemories.map(m => String(m.id)));
      newRecords.forEach(r => {
        if (!existingIds.has(String(r.id))) firestoreMemories.push(r);
      });
      allMemories = mergeAllMemories();
      refreshCalendarAndGallery(newHeroUrls);

      const uploadedMonthId = memoryDate.slice(0, 7);
      const targetMonthObj = monthsData.find(m => m.id === uploadedMonthId);

      if (addMemorySubmitBtn) addMemorySubmitBtn.disabled = false;
      closeAccessibleDialog(addMemoryModal, false);
      if (targetMonthObj) {
        openCalendarAlbumModal(targetMonthObj, dayNum);
      }
      const successMsg = `Saved ${newRecords.length} photo${newRecords.length > 1 ? 's' : ''} to Firestore (${formattedDate}).`;
      showSyncToast(successMsg);
      if (memoriesLiveStatus) {
        memoriesLiveStatus.textContent = successMsg;
      }
    });
  }

  // View Switcher (Calendar vs Grid)
  if (btnCalendarView && btnGridView) {
    btnCalendarView.addEventListener('click', () => {
      btnCalendarView.classList.add('active');
      btnCalendarView.setAttribute('aria-pressed', 'true');
      btnGridView.classList.remove('active');
      btnGridView.setAttribute('aria-pressed', 'false');
      currentViewMode = 'calendar';
      calendarContainer.classList.remove('hidden');
      gridContainer.classList.add('hidden');
      observeReveals(calendarContainer);
      if (memoriesLiveStatus) memoriesLiveStatus.textContent = 'Switched to Calendar View.';
    });

    btnGridView.addEventListener('click', () => {
      btnGridView.classList.add('active');
      btnGridView.setAttribute('aria-pressed', 'true');
      btnCalendarView.classList.remove('active');
      btnCalendarView.setAttribute('aria-pressed', 'false');
      currentViewMode = 'grid';
      gridContainer.classList.remove('hidden');
      calendarContainer.classList.add('hidden');
      observeReveals(gridContainer);
      if (memoriesLiveStatus) memoriesLiveStatus.textContent = 'Switched to Photo Grid View.';
    });
  }

  let firestoreMemories = [];
  let cachedLocalMemories = [];
  let calendarUnsubscribe = null;

  function mergeAllMemories() {
    const merged = [...baselineMemories];
    const seenIds = new Set(merged.map(m => String(m.id)));
    [...firestoreMemories, ...cachedLocalMemories].forEach(m => {
      const id = String(m.id);
      if (!seenIds.has(id)) {
        seenIds.add(id);
        merged.push(m);
      }
    });
    return merged;
  }

  // Initial Hydrate: Baseline + pre-existing IndexedDB (labeled local-only) + live Firestore calendar_memories
  async function initDynamicCalendar() {
    cachedLocalMemories = await loadIndexedDBMemories();
    allMemories = mergeAllMemories();
    refreshCalendarAndGallery();

    try {
      const db = await getFirestoreDb();
      if (calendarUnsubscribe) calendarUnsubscribe();
      calendarUnsubscribe = db.collection('calendar_memories').onSnapshot(
        (snapshot) => {
          const items = [];
          snapshot.forEach((doc) => {
            const mapped = mapCalendarMemoryDoc(doc.id, doc.data());
            if (mapped) items.push(mapped);
          });
          items.sort((a, b) => a.memory_date.localeCompare(b.memory_date) || (a.createdMs - b.createdMs));
          firestoreMemories = items;
          allMemories = mergeAllMemories();
          refreshCalendarAndGallery();
          if (calendarModal && calendarModal.classList.contains('active') && activeAlbumMonth) {
            const refreshedMonth = monthsData.find(m => m.id === activeAlbumMonth.id);
            if (refreshedMonth) openCalendarAlbumModal(refreshedMonth, activeAlbumDay);
          }
        },
        (err) => {
          console.error('[calendar_memories] Live sync error:', err);
          showSyncToast(`Could not load Firestore memories: ${err.message || err.code || 'unknown error'}`, true);
        }
      );
    } catch (err) {
      console.error('[calendar_memories] Firestore init error:', err);
      showSyncToast(`Cloud sync unavailable: ${err.message || err.code || 'unknown error'}`, true);
    }
  }

  initDynamicCalendar();

  // Auto-update celebration greeting & calendar cards across midnight PHT (Asia/Manila), visibility change, and tab focus
  function checkMonthRollover() {
    const effective = getEffectiveDate();
    const dateKey = formatDateKey(effective);
    const monthKey = formatManilaMonthKey(new Date());

    if (lastGreetingDateKey && dateKey !== lastGreetingDateKey) {
      updateDynamicTitles(effective);
      updateMilestones();
    }

    if (lastRenderedMonthKey && monthKey !== lastRenderedMonthKey) {
      refreshCalendarAndGallery();
    }
  }

  function scheduleMidnightRollover() {
    const msUntilMidnight = getMsUntilNextManilaMidnight(new Date());
    setTimeout(() => {
      checkMonthRollover();
      scheduleMidnightRollover();
    }, Math.min(msUntilMidnight, 2147483647));
  }

  scheduleMidnightRollover();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkMonthRollover();
  });
  window.addEventListener('focus', checkMonthRollover);

  /* --------------------------------------------------------------------------
     7. High-Resolution Lightbox Modal Engine with Smooth Crisp Zoom
     -------------------------------------------------------------------------- */
  const lightboxModal = document.getElementById('lightbox-modal');
  const lightboxTargetImg = document.getElementById('lightbox-target-img');
  const lightboxTitle = document.getElementById('lightbox-title');
  const lightboxDesc = document.getElementById('lightbox-desc');
  const lightboxCounter = document.getElementById('lightbox-counter');
  const lightboxCloseBtn = document.getElementById('lightbox-close');
  const lightboxPrevBtn = document.getElementById('lightbox-prev');
  const lightboxNextBtn = document.getElementById('lightbox-next');
  const zoomInBtn = document.getElementById('lightbox-zoom-in');
  const zoomOutBtn = document.getElementById('lightbox-zoom-out');
  const zoomResetBtn = document.getElementById('lightbox-zoom-reset');

  let currentGalleryIndex = 0;
  let currentZoomScale = 1;

  window.openLightboxFromIndex = function (index) {
    if (index < 0 || index >= allFlattenedPhotos.length) return;
    currentGalleryIndex = index;
    currentZoomScale = 1;
    updateLightboxContent();
    openAccessibleDialog(lightboxModal, lightboxCloseBtn);
  };

  window.openLightbox = window.openLightboxFromIndex;

  function closeLightbox() {
    closeAccessibleDialog(lightboxModal, true);
    currentZoomScale = 1;
    applyImageZoom();
  }

  function updateLightboxContent() {
    const data = allFlattenedPhotos[currentGalleryIndex];
    if (!data) return;

    lightboxTargetImg.classList.add('is-swapping');
    lightboxTargetImg.src = data.src;
    lightboxTargetImg.alt = data.title;
    attachImageFallback(lightboxTargetImg, data.src);
    lightboxTitle.textContent = data.title;
    lightboxDesc.textContent = data.desc;
    lightboxCounter.textContent = `${currentGalleryIndex + 1} / ${allFlattenedPhotos.length}`;

    currentZoomScale = 1;
    applyImageZoom();
    requestAnimationFrame(() => {
      lightboxTargetImg.classList.remove('is-swapping');
    });
  }

  function applyImageZoom() {
    lightboxTargetImg.style.transform = `scale(${currentZoomScale}) translateZ(0)`;
  }

  function navigateLightbox(dir) {
    currentGalleryIndex = (currentGalleryIndex + dir + allFlattenedPhotos.length) % allFlattenedPhotos.length;
    updateLightboxContent();
  }

  function zoomIn() {
    if (currentZoomScale < 2.5) {
      currentZoomScale += 0.25;
      applyImageZoom();
    }
  }

  function zoomOut() {
    if (currentZoomScale > 0.75) {
      currentZoomScale -= 0.25;
      applyImageZoom();
    }
  }

  function resetZoom() {
    currentZoomScale = 1;
    applyImageZoom();
  }

  // Event Listeners for Lightbox
  if (lightboxCloseBtn) lightboxCloseBtn.addEventListener('click', closeLightbox);
  if (lightboxPrevBtn) lightboxPrevBtn.addEventListener('click', () => navigateLightbox(-1));
  if (lightboxNextBtn) lightboxNextBtn.addEventListener('click', () => navigateLightbox(1));
  if (zoomInBtn) zoomInBtn.addEventListener('click', zoomIn);
  if (zoomOutBtn) zoomOutBtn.addEventListener('click', zoomOut);
  if (zoomResetBtn) zoomResetBtn.addEventListener('click', resetZoom);

  // Close lightbox on backdrop click
  if (lightboxModal) {
    lightboxModal.addEventListener('click', (e) => {
      if (e.target === lightboxModal || e.target.classList.contains('lightbox-stage')) {
        closeLightbox();
      }
    });
  }

  // Keyboard Shortcuts & Touch Swipe / Double-Tap Zoom for Modals & Lightbox
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (addMemoryModal && addMemoryModal.classList.contains('active')) {
        closeAddMemoryModal();
        return;
      }
      if (calendarModal && calendarModal.classList.contains('active')) {
        closeCalendarAlbumModal();
        return;
      }
    }
    if (!lightboxModal || !lightboxModal.classList.contains('active')) return;

    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') navigateLightbox(-1);
    if (e.key === 'ArrowRight') navigateLightbox(1);
    if (e.key === '+' || e.key === '=') zoomIn();
    if (e.key === '-') zoomOut();
  });

  if (lightboxModal) {
    let touchStartX = 0;
    let lastTapTs = 0;
    lightboxModal.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        const now = Date.now();
        if (now - lastTapTs < 300) {
          currentZoomScale = currentZoomScale > 1.2 ? 1 : 2;
          applyImageZoom();
        }
        lastTapTs = now;
      }
    }, { passive: true });

    lightboxModal.addEventListener('touchend', (e) => {
      if (e.changedTouches.length === 1 && currentZoomScale <= 1.1) {
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (dx >= 45) navigateLightbox(-1);
        else if (dx <= -45) navigateLightbox(1);
      }
    }, { passive: true });
  }

  /* --------------------------------------------------------------------------
     8. Ed Sheeran - "Perfect" Real Audio Player (Local MP3 + YouTube IFrame Fallback)
     -------------------------------------------------------------------------- */
  const PERFECT_VIDEO_ID = '2Vv-BfVoq4g';
  const PERFECT_VOLUME = 0.45;
  const musicBtn = document.getElementById('music-btn');
  const musicBtnText = document.getElementById('music-btn-text');
  const soundWave = document.getElementById('sound-wave');
  const bgAudio = document.getElementById('bg-music');

  let isPlayingMusic = false;
  let localAudioAvailable = Boolean(bgAudio);
  let activeMusicSource = null; // 'audio' | 'youtube' | null
  let ytPlayer = null;
  let ytApiRequested = false;
  let ytPlayerReady = false;
  let pendingYtPlay = false;
  let musicStartTimeout = null;

  function clearMusicStartTimeout() {
    if (musicStartTimeout) {
      clearTimeout(musicStartTimeout);
      musicStartTimeout = null;
    }
  }

  function updateMusicBtnLabel() {
    if (!musicBtnText) return;
    const isNarrow = window.innerWidth < 400;
    if (isPlayingMusic) {
      musicBtnText.textContent = isNarrow ? 'Pause' : 'Pause "Perfect"';
    } else {
      musicBtnText.textContent = isNarrow ? 'Play' : 'Play "Perfect"';
    }
    if (musicBtn) musicBtn.setAttribute('aria-pressed', String(isPlayingMusic));
  }

  function setMusicUiState(playing) {
    isPlayingMusic = Boolean(playing);
    if (soundWave) soundWave.classList.toggle('playing', isPlayingMusic);
    updateMusicBtnLabel();
  }

  updateMusicBtnLabel();
  window.addEventListener('resize', updateMusicBtnLabel);

  function armMusicStartTimeout(message) {
    clearMusicStartTimeout();
    musicStartTimeout = setTimeout(() => {
      if (!isPlayingMusic) {
        pendingYtPlay = false;
        setMusicUiState(false);
        showSyncToast(message, true);
      }
    }, 7000);
  }

  function createYouTubePlayer() {
    if (ytPlayer || !document.getElementById('yt-perfect-player')) return;
    if (!window.YT || typeof window.YT.Player !== 'function') return;
    ytPlayer = new window.YT.Player('yt-perfect-player', {
      height: '1',
      width: '1',
      videoId: PERFECT_VIDEO_ID,
      playerVars: {
        autoplay: 0,
        controls: 0,
        disablekb: 1,
        fs: 0,
        iv_load_policy: 3,
        loop: 1,
        modestbranding: 1,
        playlist: PERFECT_VIDEO_ID,
        playsinline: 1,
        rel: 0,
        origin: window.location.origin
      },
      events: {
        onReady: (e) => {
          ytPlayerReady = true;
          try {
            e.target.setVolume(Math.round(PERFECT_VOLUME * 100));
          } catch {
            // ignore volume errors on iOS Safari
          }
          if (pendingYtPlay) {
            pendingYtPlay = false;
            try {
              e.target.playVideo();
            } catch (err) {
              clearMusicStartTimeout();
              setMusicUiState(false);
              showSyncToast('Tap Play "Perfect" once more to start the song.', true);
            }
          }
        },
        onStateChange: (e) => {
          const st = e.data;
          if (st === window.YT.PlayerState.PLAYING) {
            pendingYtPlay = false;
            clearMusicStartTimeout();
            activeMusicSource = 'youtube';
            setMusicUiState(true);
          } else if (st === window.YT.PlayerState.PAUSED) {
            if (activeMusicSource === 'youtube') setMusicUiState(false);
          } else if (st === window.YT.PlayerState.ENDED) {
            try {
              e.target.seekTo(0);
              e.target.playVideo();
            } catch {
              setMusicUiState(false);
            }
          }
        },
        onError: (e) => {
          pendingYtPlay = false;
          clearMusicStartTimeout();
          activeMusicSource = null;
          setMusicUiState(false);
          const code = e && e.data ? ` (${e.data})` : '';
          showSyncToast(`Couldn't play "Perfect" via YouTube${code}. Add assets/audio/perfect.mp3 for direct playback.`, true);
        }
      }
    });
  }

  function ensureYouTubeApiLoaded() {
    if (ytPlayer) return;
    if (window.YT && typeof window.YT.Player === 'function') {
      createYouTubePlayer();
      return;
    }
    if (ytApiRequested) return;
    ytApiRequested = true;
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') prevReady();
      createYouTubePlayer();
    };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.onerror = () => {
      ytApiRequested = false;
      if (pendingYtPlay) {
        pendingYtPlay = false;
        clearMusicStartTimeout();
        setMusicUiState(false);
        showSyncToast('Could not load YouTube player. Check your connection or add assets/audio/perfect.mp3.', true);
      }
    };
    document.head.appendChild(tag);
  }

  function playYouTubeFallback() {
    ensureYouTubeApiLoaded();
    armMusicStartTimeout('Playback was blocked or timed out. Tap Play "Perfect" again.');
    if (ytPlayerReady && ytPlayer && typeof ytPlayer.playVideo === 'function') {
      try {
        ytPlayer.setVolume(Math.round(PERFECT_VOLUME * 100));
        ytPlayer.playVideo();
      } catch {
        clearMusicStartTimeout();
        setMusicUiState(false);
        showSyncToast('Your browser blocked audio playback. Tap Play "Perfect" again.', true);
      }
    } else {
      pendingYtPlay = true;
      showSyncToast('Loading "Perfect"...');
    }
  }

  if (bgAudio) {
    bgAudio.volume = PERFECT_VOLUME;
    bgAudio.addEventListener('playing', () => {
      clearMusicStartTimeout();
      activeMusicSource = 'audio';
      setMusicUiState(true);
    });
    bgAudio.addEventListener('pause', () => {
      if (activeMusicSource === 'audio') setMusicUiState(false);
    });
    bgAudio.addEventListener('ended', () => {
      if (activeMusicSource === 'audio') setMusicUiState(false);
    });
    bgAudio.addEventListener('error', () => {
      localAudioAvailable = false;
      // Preload YouTube API immediately so the first tap can play synchronously inside the user gesture
      ensureYouTubeApiLoaded();
      if (pendingYtPlay || musicStartTimeout) {
        playYouTubeFallback();
      }
    });
  } else {
    ensureYouTubeApiLoaded();
  }

  function playMusic() {
    if (isPlayingMusic) return;
    if (localAudioAvailable && bgAudio) {
      bgAudio.volume = PERFECT_VOLUME;
      const playPromise = bgAudio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            activeMusicSource = 'audio';
            setMusicUiState(true);
          })
          .catch((err) => {
            if (err && err.name === 'NotAllowedError' && bgAudio.readyState >= 2) {
              setMusicUiState(false);
              showSyncToast('Tap Play "Perfect" to allow audio playback.', true);
              return;
            }
            localAudioAvailable = false;
            playYouTubeFallback();
          });
      }
    } else {
      playYouTubeFallback();
    }
  }

  function pauseMusic() {
    pendingYtPlay = false;
    clearMusicStartTimeout();
    if (bgAudio && !bgAudio.paused) bgAudio.pause();
    if (ytPlayerReady && ytPlayer && typeof ytPlayer.pauseVideo === 'function') {
      try {
        ytPlayer.pauseVideo();
      } catch {
        // ignore
      }
    }
    setMusicUiState(false);
  }

  function toggleMusic() {
    if (isPlayingMusic || pendingYtPlay) {
      pauseMusic();
    } else {
      playMusic();
    }
  }

  if (musicBtn) musicBtn.addEventListener('click', toggleMusic);

  /* --------------------------------------------------------------------------
     9. Starlight Sparkles & Glowing Orbs Galaxy Canvas Engine
     -------------------------------------------------------------------------- */
  const canvas = document.getElementById('particles-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    const particles = [];
    const particleCount = 42;

    class StarSparkle {
      constructor() {
        this.reset(true);
      }

      reset(initial = false) {
        this.x = Math.random() * width;
        this.y = initial ? Math.random() * height : height + 16;
        this.isStar = Math.random() > 0.35;
        this.size = this.isStar ? Math.random() * 5.5 + 3.5 : Math.random() * 2.5 + 1.2;
        this.speedY = Math.random() * 0.45 + 0.15;
        this.speedX = (Math.random() - 0.5) * 0.25;
        this.phase = Math.random() * Math.PI * 2;
        this.twinkleSpeed = Math.random() * 0.035 + 0.015;
        const palette = [
          'rgba(253, 224, 71, ',   // #FDE047 warm yellow
          'rgba(254, 240, 138, ',  // #FEF08A soft starlight yellow
          'rgba(255, 255, 255, '   // crisp white
        ];
        this.color = palette[Math.floor(Math.random() * palette.length)];
      }

      update() {
        if (prefersReducedMotion) return;
        this.y -= this.speedY;
        this.x += this.speedX;
        this.phase += this.twinkleSpeed;

        if (this.y < -16) {
          this.reset(false);
        }
      }

      draw() {
        const twinkle = 0.45 + 0.45 * Math.sin(this.phase);
        const alpha = Math.min(0.9, twinkle);
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.fillStyle = this.color + alpha + ')';
        ctx.shadowColor = this.color + '0.7)';
        ctx.shadowBlur = this.isStar ? 8 : 6;

        if (this.isStar) {
          // 4-point starlight sparkle
          const rOuter = this.size;
          const rInner = this.size * 0.28;
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const r = i % 2 === 0 ? rOuter : rInner;
            const angle = (i * Math.PI) / 4;
            const px = Math.cos(angle) * r;
            const py = Math.sin(angle) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          // Tiny glowing starlight orb
          ctx.beginPath();
          ctx.arc(0, 0, this.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    for (let i = 0; i < particleCount; i++) {
      particles.push(new StarSparkle());
    }

    function animateParticles() {
      ctx.clearRect(0, 0, width, height);
      particles.forEach(p => {
        p.update();
        p.draw();
      });
      if (!prefersReducedMotion) {
        requestAnimationFrame(animateParticles);
      }
    }

    animateParticles();
  }

  /* --------------------------------------------------------------------------
     10. Footer Heart Explosion Button
     -------------------------------------------------------------------------- */
  const heartBtn = document.getElementById('heart-burst-btn');
  if (heartBtn) {
    heartBtn.addEventListener('click', (e) => {
      const rect = heartBtn.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      for (let i = 0; i < 16; i++) {
        const heart = document.createElement('div');
        heart.innerHTML = '💖';
        heart.style.position = 'fixed';
        heart.style.left = `${centerX}px`;
        heart.style.top = `${centerY}px`;
        heart.style.fontSize = `${Math.random() * 1.5 + 1}rem`;
        heart.style.pointerEvents = 'none';
        heart.style.zIndex = '9999';
        heart.style.transition = 'transform 1s cubic-bezier(0.16, 1, 0.3, 1), opacity 1s linear';

        document.body.appendChild(heart);

        const angle = Math.random() * Math.PI * 2;
        const velocity = Math.random() * 120 + 40;
        const tx = Math.cos(angle) * velocity;
        const ty = Math.sin(angle) * velocity - 60;

        requestAnimationFrame(() => {
          heart.style.transform = `translate(${tx}px, ${ty}px) scale(1.4)`;
          heart.style.opacity = '0';
        });

        setTimeout(() => {
          heart.remove();
        }, 1000);
      }
    });
  }

  /* --------------------------------------------------------------------------
     11. "Our Story in Numbers" Live Milestone Counter Strip
     -------------------------------------------------------------------------- */
  function updateMilestones() {
    const now = new Date();
    const diffMs = Math.max(0, now - START_DATE);
    const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const totalMonths = getCompletedMonths(START_DATE, now);

    const milestoneDays = document.getElementById('milestone-days');
    if (milestoneDays) {
      milestoneDays.textContent = totalDays.toLocaleString();
    }

    const milestoneMonths = document.getElementById('milestone-months');
    if (milestoneMonths) {
      milestoneMonths.textContent = totalMonths.toLocaleString();
    }
  }

  updateMilestones();

  /* --------------------------------------------------------------------------
     12. "Open When..." Interactive Digital Notes Controller
     -------------------------------------------------------------------------- */
  const OPEN_WHEN_NOTES = {
    'miss-me': {
      title: 'Open when you miss me',
      subtitle: 'A gentle reminder that distance means nothing',
      tag: 'Always With You',
      photo: './assets/photo2.jpg',
      photoCaption: 'Sweet cuddle moments • Holding each other close',
      paragraphs: [
        "Hey my love, if you're reading this, I'm probably missing you just as much—if not a million times more.",
        "Whenever the miles or busy days feel heavy, close your eyes and remember my hands holding yours, our quiet shared giggles, and the comfort of resting on my chest.",
        "I am always only one call or one thought away, and no amount of distance can ever change how deeply and endlessly I love you. You are never truly alone—my heart is right there with you."
      ]
    },
    'exhausting-day': {
      title: 'Open when you had an exhausting day',
      subtitle: 'Unpack your heavy thoughts and breathe',
      tag: 'Safe Haven',
      photo: './assets/photo8.jpg',
      photoCaption: 'Cozy warmth & rest • My safe place',
      paragraphs: [
        "Take a deep breath, drop your shoulders, and let go of everything that drained your energy today.",
        "You worked so hard, and I am so endlessly proud of how resilient and amazing you are. Tonight, let the worries wait. Slip into something soft and warm, drink some water, and allow your mind to completely unwind.",
        "Even on the heaviest days, you are the strongest person I know—and I will always be your soft place to land. Rest well tonight, my favorite person."
      ]
    },
    'cant-sleep': {
      title: "Open when you can't sleep",
      subtitle: 'For the quiet hours when your thoughts keep you awake',
      tag: 'Sweet Dreams',
      photo: './assets/anniversary_walk.jpg',
      photoCaption: 'Under the warm evening lights • Hand in hand',
      paragraphs: [
        "It is late, the world is quiet, and your mind is still racing. I wish I was right beside you to pull the blanket over your shoulders, stroke your hair, and whisper silly stories until your eyes grow heavy.",
        "Put on our song ('Perfect'), close your eyes, and think about all the sunlit days and laughter waiting ahead of us.",
        "Tonight is just for resting. You are completely safe, you are deeply cherished, and I love you to the moon and back. Sleep softly, bebbu."
      ]
    },
    'know-how-loved': {
      title: 'Open when you need to know how loved you are',
      subtitle: 'In case you ever forget for even a heartbeat',
      tag: 'Forever & Always',
      photo: './assets/anniversary_roses.jpg',
      photoCaption: 'Handmade sparkling blue satin roses • Sealed with love',
      paragraphs: [
        "Just in case life gets noisy and you ever doubt it for even a single second: you are the greatest gift of my life.",
        "I love the way your eyes sparkle when you smile, your patient kindness, your gentle heart, and even your playful attitudes that always make me laugh.",
        "Loving you is the easiest and most natural thing I have ever done. You are my home, my best friend, my greatest adventure, and my forever. Never forget how irreplaceable you are to me."
      ]
    },
    'birthday-favorite-year': {
      title: 'Open when you want to know why this year with you was my favorite',
      subtitle: 'December 24 • Birthday Edition',
      tag: 'Birthday Edition',
      photo: '',
      photoCaption: '',
      paragraphs: [
        "Happy 22nd birthday, bebbu!",
        "I wish you nothing but the best, and I really hope my gift makes you smile today. I just want you to know how genuinely happy I am that we met. You still manage to make me smile every single day, even when you don't know you're doing it.",
        "To be honest, I can't find the right words for this letter because you mean so many things to me all at once: you're my girlfriend, my best friend, my wife, and especially my favorite enemy, haha. All jokes aside, I hope every single one of your wishes comes true. I believe in you so much and in everything you're capable of doing.",
        "It's not only the big moments with you that I love. It's the ordinary ones too: the random conversations, the silly arguments, the times we're doing nothing at all and it still feels like enough. You turned regular days into days I want to remember.",
        "That's why I built this website and app for us, so we'll always have a place to keep our memories and hold onto them forever. There's still so much space left in it, and I can't wait to fill it with you.",
        "I hope you know how proud I am of you, not only for everything you do, but for the kind of person you are. You don't always have to be strong around me. You can bring me your tired days, your worries, and your messy moods, and I'll still choose you.",
        "Thank you for being patient with me, for sticking by me through the stressful days, and for loving me in a way that makes me want to be better every day. Being with you has taught me what real comfort feels like. I won't always get things right, but I promise to keep listening, keep showing up, and keep learning how to love you well.",
        "For your birthday this year, I just want you to feel genuinely celebrated, rested, and loved. I wish you peace when life gets loud, good health, every dream you've been quietly working toward, and more reasons to smile than you can count. And wherever 22 takes you, I'll be right here beside you, cheering for you, annoying you a little (okay, maybe a lot), and loving you through all of it.",
        "Happy birthday again, my bebbu. Thank you for being my home. I love you so much.",
        "Always yours,<br>Justin"
      ]
    }
  };

  const openWhenModal = document.getElementById('openwhen-modal');
  const openWhenBackdrop = document.getElementById('openwhen-backdrop');
  const openWhenCloseBtn = document.getElementById('openwhen-modal-close');
  const openWhenTag = document.getElementById('openwhen-modal-tag');
  const openWhenTitle = document.getElementById('openwhen-modal-title');
  const openWhenSubtitle = document.getElementById('openwhen-modal-subtitle');
  const openWhenPhotoContainer = document.getElementById('openwhen-photo-container');
  const openWhenImg = document.getElementById('openwhen-modal-img');
  const openWhenCaption = document.getElementById('openwhen-modal-caption');
  const openWhenText = document.getElementById('openwhen-modal-text');
  const openWhenCards = document.querySelectorAll('.openwhen-card');

  function openNoteModal(noteId) {
    const note = OPEN_WHEN_NOTES[noteId];
    if (!note || !openWhenModal) return;

    if (openWhenTag) openWhenTag.textContent = note.tag;
    if (openWhenTitle) openWhenTitle.textContent = note.title;
    if (openWhenSubtitle) openWhenSubtitle.textContent = note.subtitle;

    if (note.photo && openWhenPhotoContainer && openWhenImg) {
      openWhenImg.src = note.photo;
      openWhenImg.alt = note.title;
      if (openWhenCaption) openWhenCaption.textContent = note.photoCaption || '';
      openWhenPhotoContainer.style.display = 'block';
    } else if (openWhenPhotoContainer) {
      openWhenPhotoContainer.style.display = 'none';
    }

    if (openWhenText) {
      openWhenText.innerHTML = note.paragraphs.map(p => `<p>${p}</p>`).join('');
    }

    openAccessibleDialog(openWhenModal, openWhenCloseBtn);
  }

  function closeNoteModal() {
    closeAccessibleDialog(openWhenModal, true);
  }

  openWhenCards.forEach(card => {
    const noteId = card.getAttribute('data-note-id');
    card.addEventListener('click', () => openNoteModal(noteId));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openNoteModal(noteId);
      }
    });
  });

  if (openWhenCloseBtn) openWhenCloseBtn.addEventListener('click', closeNoteModal);
  if (openWhenBackdrop) openWhenBackdrop.addEventListener('click', closeNoteModal);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openWhenModal && openWhenModal.classList.contains('active')) {
      closeNoteModal();
    }
  });

  /* --------------------------------------------------------------------------
     13. Floating "Send a Virtual Hug" Micro-Interaction
     -------------------------------------------------------------------------- */
  const hugBtn = document.getElementById('virtual-hug-btn');
  const hugToast = document.getElementById('virtual-hug-toast');
  const hugToastText = document.getElementById('virtual-hug-toast-text');
  const hugCountEl = document.getElementById('virtual-hug-count');
  const HUG_STORAGE_KEY = 'bebbu_virtual_hugs_count';

  const VIRTUAL_HUG_MESSAGES = [
    'Sending you the tightest hug, bebbu',
    '10-second virtual hug delivered',
    'I miss you already, my love',
    'Always right here beside you',
    'Drink some water and take a cozy breath, bebbu',
    'You are my favorite thought today and always',
    'Wrapped in my arms, even from afar',
    'So endlessly proud of you, my love'
  ];

  let currentHugMessageIndex = 0;
  let toastTimeout = null;
  let virtualHugCount = Number(localStorage.getItem(HUG_STORAGE_KEY) || 0) || 0;

  function renderHugCount(val) {
    virtualHugCount = Math.max(0, Number(val) || 0);
    if (hugCountEl) {
      hugCountEl.textContent = String(virtualHugCount);
      hugCountEl.setAttribute('aria-label', `${virtualHugCount} hugs sent`);
    }
    try {
      localStorage.setItem(HUG_STORAGE_KEY, String(virtualHugCount));
    } catch {
      // ignore
    }
  }
  renderHugCount(virtualHugCount);

  // Sync shared Hugs Sent counter with Cloud Firestore (site_stats/virtual_hugs)
  (async function initHugCounterSync() {
    try {
      const db = await getFirestoreDb();
      db.collection('site_stats').doc('virtual_hugs').onSnapshot(
        (snap) => {
          if (snap.exists) {
            const c = Number((snap.data() || {}).count);
            if (Number.isFinite(c) && c >= 0) renderHugCount(c);
          }
        },
        (err) => {
          console.error('[virtual_hugs] Live listener error:', err);
        }
      );
    } catch (err) {
      console.error('[virtual_hugs] Offline fallback active:', err);
    }
  })();

  function showHugToast() {
    if (!hugToast || !hugToastText) return;

    const message = VIRTUAL_HUG_MESSAGES[currentHugMessageIndex % VIRTUAL_HUG_MESSAGES.length];
    hugToastText.textContent = message;
    currentHugMessageIndex++;

    hugToast.classList.add('active');

    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      hugToast.classList.remove('active');
    }, 3200);
  }

  function spawnHugHearts(originX, originY) {
    const heartSymbols = ['♥', '💜', '💛', '✨', '🤍'];
    const heartColors = ['#7B5EC4', '#9B7EDE', '#C4B5FD', '#FDE047', '#FDE68A'];
    const count = 16;

    for (let i = 0; i < count; i++) {
      const heart = document.createElement('div');
      heart.className = 'floating-hug-heart';
      heart.textContent = heartSymbols[Math.floor(Math.random() * heartSymbols.length)];

      const color = heartColors[Math.floor(Math.random() * heartColors.length)];
      heart.style.color = color;
      heart.style.fontSize = `${Math.random() * 1.4 + 1.1}rem`;
      heart.style.left = `${originX}px`;
      heart.style.top = `${originY}px`;

      const txMid = (Math.random() - 0.5) * 160;
      const txEnd = (Math.random() - 0.5) * 280;
      const rotMid = (Math.random() - 0.5) * 60;
      const rotEnd = (Math.random() - 0.5) * 120;
      const duration = (Math.random() * 0.8 + 1.4).toFixed(2);

      heart.style.setProperty('--tx-mid', `${txMid}px`);
      heart.style.setProperty('--tx-end', `${txEnd}px`);
      heart.style.setProperty('--rot-mid', `${rotMid}deg`);
      heart.style.setProperty('--rot-end', `${rotEnd}deg`);
      heart.style.setProperty('--duration', `${duration}s`);

      document.body.appendChild(heart);

      setTimeout(() => {
        heart.remove();
      }, parseFloat(duration) * 1000 + 100);
    }
  }

  if (hugBtn) {
    hugBtn.addEventListener('click', async () => {
      const rect = hugBtn.getBoundingClientRect();
      const originX = rect.left + rect.width / 2;
      const originY = rect.top + rect.height / 2;

      spawnHugHearts(originX, originY);
      showHugToast();

      // Optimistic local increment + atomic Firestore increment
      renderHugCount(virtualHugCount + 1);
      try {
        const db = await getFirestoreDb();
        const ref = db.collection('site_stats').doc('virtual_hugs');
        await ref.set(
          { count: window.firebase.firestore.FieldValue.increment(1) },
          { merge: true }
        );
      } catch (err) {
        console.error('[virtual_hugs] Cloud increment failed (saved locally):', err);
      }
    });
  }

  /* --------------------------------------------------------------------------
     14. Hyper-Detailed Botanical & Fantasy Daisy Bouquet (<canvas> High-DPI)
     -------------------------------------------------------------------------- */
  function initBouquetSection() {
    const section = document.getElementById('bouquet');
    const canvasHost = document.getElementById('bouquet-canvas');
    if (!section || !canvasHost) return;

    const countDisplay = document.getElementById('bouquet-count-display');
    const tagInput = document.getElementById('bouquet-tag-input');
    const replayBtn = document.getElementById('bouquet-replay-btn');
    const saveBtn = document.getElementById('bouquet-save-btn');
    const downloadBtn = document.getElementById('bouquet-download-btn');
    const statusMsg = document.getElementById('bouquet-status-msg');
    const countBtns = section.querySelectorAll('[data-stem-count]');
    const flowerTypeBtns = section.querySelectorAll('[data-flower-type]');
    const mixAllBtn = document.getElementById('bouquet-mix-all-btn');
    const shadeBtns = section.querySelectorAll('[data-shade-preset]');
    const ribbonBtns = section.querySelectorAll('[data-ribbon-accent]');

    const ALL_FLOWER_TYPES = ['daisy', 'rose', 'sunflower', 'tulip'];
    const FLOWER_LABELS = { daisy: 'daisies', rose: 'roses', sunflower: 'sunflowers', tulip: 'tulips' };

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const STORAGE_KEY = 'bebbu_custom_bouquet';

    const LOGICAL_W = 460;
    const LOGICAL_H = 480;

    const SHADE_PRESETS = {
      'soft-lilac': [
        { throat: '#F5F0FF', mid: '#E4D4FF', tip: '#C4A7FA', rim: '#FDFBFF' },
        { throat: '#F5F0FF', mid: '#DCC9FF', tip: '#B997F8', rim: '#FFFFFF' },
      ],
      'pastel-orchid': [
        { throat: '#F5F0FF', mid: '#DFC5FF', tip: '#A87CF5', rim: '#F7EFFF' },
        { throat: '#F5F0FF', mid: '#D4B0FE', tip: '#9A6CEB', rim: '#FDFBFF' },
      ],
      'lavender-mix': [
        { throat: '#F5F0FF', mid: '#E4D4FF', tip: '#C4A7FA', rim: '#FFFFFF' },
        { throat: '#F5F0FF', mid: '#DFC5FF', tip: '#A87CF5', rim: '#F7EFFF' },
        { throat: '#F5F0FF', mid: '#CFD5FF', tip: '#9B8CF7', rim: '#FCFAFF' },
      ],
      'natural-bloom': [
        { throat: '#FFFDF7', mid: '#E4D4FF', tip: '#A87CF5', rim: '#FFFFFF' },
        { throat: '#F5F0FF', mid: '#DFC5FF', tip: '#9B7EDE', rim: '#FDFBFF' },
      ],
    };

    const ROSE_PALETTES = {
      'soft-lilac': [
        { outer: '#E9D5FF', mid: '#C4B5FD', inner: '#9F7AEA', core: '#6D28D9', rim: '#FDFBFF' },
        { outer: '#F3E8FF', mid: '#D8B4FE', inner: '#A78BFA', core: '#7C3AED', rim: '#FFFFFF' },
      ],
      'pastel-orchid': [
        { outer: '#F5D0FE', mid: '#E879F9', inner: '#C026D3', core: '#7E22CE', rim: '#FDF4FF' },
        { outer: '#EDE9FE', mid: '#C084FC', inner: '#9333EA', core: '#5B21B6', rim: '#FAF5FF' },
      ],
      'lavender-mix': [
        { outer: '#FCE7F3', mid: '#E9A8D8', inner: '#C084FC', core: '#7E22CE', rim: '#FFF5FB' },
        { outer: '#E9D5FF', mid: '#C4B5FD', inner: '#9B7EDE', core: '#6D28D9', rim: '#FFFFFF' },
      ],
      'natural-bloom': [
        { outer: '#FFE4EC', mid: '#FB7185', inner: '#E11D48', core: '#881337', rim: '#FFF5F7' },
        { outer: '#FCE7F3', mid: '#F472B6', inner: '#BE185D', core: '#701A3E', rim: '#FFF7FA' },
      ],
    };

    const SUNFLOWER_PALETTES = {
      'soft-lilac': { base: '#F59E0B', mid: '#FDE68A', tip: '#FEF9C3', discOuter: '#92400E', discMid: '#78350F', discCore: '#451A03' },
      'pastel-orchid': { base: '#F59E0B', mid: '#FDE047', tip: '#FEF9C3', discOuter: '#92400E', discMid: '#6B3410', discCore: '#3F1D0A' },
      'lavender-mix': { base: '#EAB308', mid: '#FDE047', tip: '#FEF08A', discOuter: '#A16207', discMid: '#78350F', discCore: '#451A03' },
      'natural-bloom': { base: '#EA580C', mid: '#FACC15', tip: '#FEF08A', discOuter: '#92400E', discMid: '#5C2607', discCore: '#2E1002' },
    };

    const TULIP_PALETTES = {
      'soft-lilac': [
        { base: '#C4B5FD', mid: '#DDD6FE', tip: '#F5F3FF', sheen: '#FFFFFF' },
        { base: '#A78BFA', mid: '#D8B4FE', tip: '#FAF5FF', sheen: '#FFFFFF' },
      ],
      'pastel-orchid': [
        { base: '#C084FC', mid: '#E879F9', tip: '#FDF4FF', sheen: '#FFFFFF' },
        { base: '#A855F7', mid: '#D8B4FE', tip: '#F5F3FF', sheen: '#FFFFFF' },
      ],
      'lavender-mix': [
        { base: '#A78BFA', mid: '#D8B4FE', tip: '#FEF9C3', sheen: '#FFFFFF' },
        { base: '#F9A8D4', mid: '#E9D5FF', tip: '#FCFAFF', sheen: '#FFFFFF' },
      ],
      'natural-bloom': [
        { base: '#F472B6', mid: '#FBCFE8', tip: '#FFF1F2', sheen: '#FFFFFF' },
        { base: '#FB923C', mid: '#FDE68A', tip: '#FFFBEB', sheen: '#FFFFFF' },
        { base: '#A78BFA', mid: '#DDD6FE', tip: '#F5F3FF', sheen: '#FFFFFF' },
      ],
    };

    const RIBBON_PALETTES = {
      'sunshine-yellow': {
        light: '#FEF9C3',
        mid: '#FDE047',
        dark: '#EAB308',
        edge: '#CA8A04',
        spec: '#FFFFFF',
      },
      'lilac-satin': {
        light: '#EDE5FF',
        mid: '#B794F6',
        dark: '#8B5CF6',
        edge: '#7B5EC4',
        spec: '#FCFAFF',
      },
      'pearl-cream': {
        light: '#FFFFFF',
        mid: '#FEF9C3',
        dark: '#FDE68A',
        edge: '#D4B96E',
        spec: '#FFFFFF',
      },
    };

    function normalizeFlowerTypes(raw) {
      if (!Array.isArray(raw)) return ['daisy'];
      const cleaned = Array.from(new Set(raw.filter(t => ALL_FLOWER_TYPES.includes(t))));
      return cleaned.length > 0 ? cleaned : ['daisy'];
    }

    const state = {
      stemCount: 12,
      flowerTypes: ['daisy'],
      shadePreset: 'lavender-mix',
      ribbonAccent: 'sunshine-yellow',
      tagNote: 'For my Bebbu ♥',
    };

    const canvas = document.createElement('canvas');
    canvas.className = 'bouquet-renderer';
    canvas.setAttribute('role', 'img');
    canvasHost.innerHTML = '';
    canvasHost.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = LOGICAL_W * dpr;
      canvas.height = LOGICAL_H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeCanvas();
    window.addEventListener('resize', () => {
      resizeCanvas();
      if (prefersReducedMotion) renderFrame(2500);
    });

    function clamp01(v) {
      return v < 0 ? 0 : v > 1 ? 1 : v;
    }

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - clamp01(t), 3);
    }

    function easeOutBack(t) {
      const x = clamp01(t);
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    }

    function updateAriaLabel() {
      const names = normalizeFlowerTypes(state.flowerTypes).map(t => FLOWER_LABELS[t] || t);
      const listText = names.length > 1
        ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
        : names[0];
      canvas.setAttribute(
        'aria-label',
        `Custom bouquet of ${state.stemCount} ${listText} with golden sparkle accents and a hanging paper tag reading "${state.tagNote || 'For my Bebbu ♥'}"`
      );
    }

    function syncControlButtons() {
      state.flowerTypes = normalizeFlowerTypes(state.flowerTypes);
      flowerTypeBtns.forEach(btn => {
        const type = btn.getAttribute('data-flower-type');
        const active = state.flowerTypes.includes(type);
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      if (mixAllBtn) {
        const isAll = ALL_FLOWER_TYPES.every(t => state.flowerTypes.includes(t));
        mixAllBtn.classList.toggle('active', isAll);
        mixAllBtn.setAttribute('aria-pressed', String(isAll));
      }
      if (countDisplay) countDisplay.textContent = String(state.stemCount);
      countBtns.forEach(btn => {
        const active = Number(btn.getAttribute('data-stem-count')) === state.stemCount;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      shadeBtns.forEach(btn => {
        const active = btn.getAttribute('data-shade-preset') === state.shadePreset;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      ribbonBtns.forEach(btn => {
        const active = btn.getAttribute('data-ribbon-accent') === state.ribbonAccent;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      if (tagInput && tagInput.value !== state.tagNote) {
        tagInput.value = state.tagNote;
      }
      updateAriaLabel();
    }

    // Generate organic phyllotaxis dome geometry (7, 9, 12, or 15 daisies)
    let layout = null;
    const pollenMotes = Array.from({ length: 26 }, (_, i) => ({
      x: 55 + ((i * 73) % 350),
      y: 45 + ((i * 119) % 280),
      r: 1.1 + (i % 3) * 0.75,
      phase: i * 0.7,
      speed: 0.0014 + (i % 4) * 0.0004,
      drift: 8 + (i % 5) * 3,
    }));

    const starSparkles = Array.from({ length: 12 }, (_, i) => ({
      x: 42 + ((i * 89) % 376),
      y: 38 + ((i * 97) % 245),
      size: 4 + (i % 3) * 2.2,
      phase: i * 1.1,
    }));

    function buildDomeLayout() {
      const n = state.stemCount;
      const goldenAngle = 137.508 * (Math.PI / 180);
      const cx = 230;
      const cy = 166;
      const daisies = [];

      const types = normalizeFlowerTypes(state.flowerTypes);

      for (let i = 0; i < n; i++) {
        const rNorm = Math.sqrt((i + 0.35) / n);
        const theta = i * goldenAngle + 0.4;
        const rx = rNorm * 132;
        const ry = rNorm * 82;
        const x = cx + Math.cos(theta) * rx;
        const y = cy + Math.sin(theta) * ry - (1 - rNorm) * 14;

        // Outer rim blooms foreshorten & tilt outward naturally
        const dx = (x - cx) / 135;
        const dy = (y - cy) / 95;
        const tiltAngle = Math.atan2(dy, dx);
        const foreshorten = 1 - rNorm * 0.22;
        const scale = 1.12 - rNorm * 0.3 + ((i % 3) - 1) * 0.03;

        daisies.push({
          idx: i,
          flowerType: types[i % types.length],
          x,
          y,
          rNorm,
          tiltAngle,
          foreshorten,
          scale: Math.max(0.78, Math.min(1.14, scale)),
          petalCount: 16 + (i % 7), // 16..22 slender petals
          floretCount: 96 + (i % 45), // 96..140 Fibonacci florets
          dewDrop: i < Math.ceil(n * 0.45) && i % 2 === 0,
          delay: 0.25 + (1 - rNorm) * 0.35 + i * 0.035,
          depth: y + (1 - rNorm) * 22,
        });
      }

      // Depth-sort back-to-front for natural occlusion & contact shadows
      daisies.sort((a, b) => a.depth - b.depth);

      // Feathery eucalyptus sprigs around outer perimeter
      const eucalyptus = [
        { bx: 215, by: 270, tx: 74, ty: 158, bend: -26, leaves: 6 },
        { bx: 245, by: 270, tx: 388, ty: 164, bend: 26, leaves: 6 },
        { bx: 222, by: 268, tx: 112, ty: 88, bend: -18, leaves: 5 },
        { bx: 238, by: 268, tx: 348, ty: 92, bend: 18, leaves: 5 },
      ];

      // Serrated botanical leaves tucked around dome edge
      const leaves = [
        { x: 108, y: 218, angle: -2.4, len: 56, wid: 22 },
        { x: 352, y: 222, angle: -0.72, len: 56, wid: 22 },
        { x: 146, y: 246, angle: -2.1, len: 48, wid: 20 },
        { x: 314, y: 246, angle: -1.04, len: 48, wid: 20 },
        { x: 162, y: 92, angle: -2.15, len: 44, wid: 17 },
        { x: 298, y: 94, angle: -0.98, len: 44, wid: 17 },
      ];

      // Baby's breath clusters with warm-yellow starlight buds
      const babysBreath = [
        { bx: 185, by: 245, cx: 92, cy: 130 },
        { bx: 275, by: 245, cx: 368, cy: 132 },
        { bx: 230, by: 225, cx: 230, cy: 66 },
        { bx: 158, by: 235, cx: 140, cy: 224 },
        { bx: 302, by: 235, cx: 322, cy: 226 },
      ];

      layout = { daisies, eucalyptus, leaves, babysBreath };
    }

    buildDomeLayout();

    // --- Drawing Helpers ---
    function drawBackgroundAtmosphere(tSec, globalBloom) {
      // Volumetric soft nebula halo behind bouquet
      const glow = ctx.createRadialGradient(230, 175, 18, 230, 175, 225);
      glow.addColorStop(0, `rgba(254, 240, 138, ${0.42 * globalBloom})`);
      glow.addColorStop(0.45, `rgba(181, 154, 240, ${0.32 * globalBloom})`);
      glow.addColorStop(1, 'rgba(251, 249, 255, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Delicate curved light wisps
      ctx.save();
      ctx.strokeStyle = `rgba(254, 240, 138, ${0.45 * globalBloom})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(64, 210);
      ctx.bezierCurveTo(115, 75, 210, 42, 315, 68);
      ctx.stroke();

      ctx.strokeStyle = `rgba(196, 181, 253, ${0.45 * globalBloom})`;
      ctx.beginPath();
      ctx.moveTo(395, 200);
      ctx.bezierCurveTo(355, 85, 255, 58, 145, 82);
      ctx.stroke();
      ctx.restore();
    }

    function drawBackWrappingPaper(bloom) {
      const p = easeOutCubic(bloom);
      ctx.save();
      ctx.globalAlpha = p;

      // Soft drop shadow behind cone
      ctx.shadowColor = 'rgba(91, 67, 145, 0.18)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 10;

      // Back pleated frosted vellum fan
      const sheets = [
        { pts: [230, 325, 62, 165, 148, 92, 230, 118], c1: '#EDE5FF', c2: '#D8C8FC' },
        { pts: [230, 325, 398, 165, 312, 92, 230, 118], c1: '#F3EEFF', c2: '#DFD0FF' },
        { pts: [230, 325, 128, 112, 230, 74, 332, 112], c1: '#FCFAFF', c2: '#EAE0FF' },
      ];

      sheets.forEach(s => {
        const g = ctx.createLinearGradient(s.pts[2], s.pts[3], 230, 360);
        g.addColorStop(0, s.c1);
        g.addColorStop(1, s.c2);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(s.pts[0], s.pts[1]);
        ctx.quadraticCurveTo(s.pts[2], s.pts[3], s.pts[4], s.pts[5]);
        ctx.quadraticCurveTo(s.pts[6], s.pts[7], 230, 330);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(123, 94, 196, 0.24)';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // Lower cone body back
      const coneG = ctx.createLinearGradient(170, 260, 290, 445);
      coneG.addColorStop(0, '#E4D8FE');
      coneG.addColorStop(1, '#CDB9FC');
      ctx.fillStyle = coneG;
      ctx.beginPath();
      ctx.moveTo(154, 278);
      ctx.lineTo(306, 278);
      ctx.lineTo(256, 446);
      ctx.quadraticCurveTo(230, 456, 204, 446);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    function drawSerratedLeaf(leaf, growP, breeze) {
      if (growP <= 0.02) return;
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.angle + breeze * 0.6);
      ctx.scale(growP, growP);

      const L = leaf.len;
      const W = leaf.wid;

      const grad = ctx.createLinearGradient(0, 0, L, 0);
      grad.addColorStop(0, '#5F8578');
      grad.addColorStop(0.55, '#7EA496');
      grad.addColorStop(1, '#A7C8BA');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      // Serrated upper edge
      const steps = 6;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const px = t * L;
        const py = -Math.sin(t * Math.PI) * W * 0.52;
        ctx.lineTo(px - 2.5, py + 1.5);
        ctx.lineTo(px, py);
      }
      // Serrated lower edge
      for (let i = steps; i >= 1; i--) {
        const t = i / steps;
        const px = t * L;
        const py = Math.sin(t * Math.PI) * W * 0.52;
        ctx.lineTo(px, py);
        ctx.lineTo(px - 2.5, py - 1.5);
      }
      ctx.closePath();
      ctx.fill();

      // Glossy rim highlight
      ctx.strokeStyle = 'rgba(254, 249, 195, 0.45)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Midrib & lateral veins
      ctx.strokeStyle = 'rgba(246, 242, 255, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(L * 0.92, 0);
      for (let v = 1; v <= 4; v++) {
        const vx = v * (L * 0.19);
        ctx.moveTo(vx, 0);
        ctx.lineTo(vx + 7, -W * 0.28);
        ctx.moveTo(vx, 0);
        ctx.lineTo(vx + 7, W * 0.28);
      }
      ctx.stroke();

      ctx.restore();
    }

    function drawEucalyptusSprig(sprig, growP, breeze) {
      if (growP <= 0.02) return;
      ctx.save();
      const bx = sprig.bx;
      const by = sprig.by;
      const tx = sprig.tx + breeze * 14;
      const ty = sprig.ty;
      const cx = (bx + tx) * 0.5 + sprig.bend;
      const cy = (by + ty) * 0.5;

      // Stem
      ctx.strokeStyle = '#89A79D';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      const curTx = bx + (tx - bx) * growP;
      const curTy = by + (ty - by) * growP;
      const curCx = bx + (cx - bx) * growP;
      const curCy = by + (cy - by) * growP;
      ctx.quadraticCurveTo(curCx, curCy, curTx, curTy);
      ctx.stroke();

      // Paired rounded eucalyptus leaves
      for (let i = 1; i <= sprig.leaves; i++) {
        const t = (i / (sprig.leaves + 0.5)) * growP;
        const mt = 1 - t;
        const lx = mt * mt * bx + 2 * mt * t * curCx + t * t * curTx;
        const ly = mt * mt * by + 2 * mt * t * curCy + t * t * curTy;
        const r = (10 - i * 0.8) * Math.min(1, growP * 1.2);

        [-1, 1].forEach(side => {
          ctx.save();
          ctx.translate(lx + side * (r * 0.85), ly - side * 2);
          ctx.rotate(side * 0.55);
          const lg = ctx.createRadialGradient(-2, -2, 1, 0, 0, r);
          lg.addColorStop(0, '#C7DFD7');
          lg.addColorStop(1, '#7D9E93');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.ellipse(0, 0, r, r * 0.78, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.lineWidth = 0.7;
          ctx.stroke();
          ctx.restore();
        });
      }

      ctx.restore();
    }

    function drawBabysBreath(cluster, growP, breeze) {
      if (growP <= 0.05) return;
      ctx.save();
      ctx.globalAlpha = growP;
      const cx = cluster.cx + breeze * 10;
      const cy = cluster.cy;

      ctx.strokeStyle = 'rgba(137, 167, 157, 0.75)';
      ctx.lineWidth = 1.1;

      const twigs = [
        [-18, -14], [16, -16], [0, -24], [-22, 6], [20, 8], [-8, 12], [10, 14]
      ];
      twigs.forEach(([dx, dy], idx) => {
        const px = cx + dx * growP;
        const py = cy + dy * growP;
        ctx.beginPath();
        ctx.moveTo(cluster.bx, cluster.by);
        ctx.quadraticCurveTo(cx, cy + 16, px, py);
        ctx.stroke();

        // Warm-yellow starlight bud
        const budG = ctx.createRadialGradient(px, py, 0.5, px, py, 5.2);
        budG.addColorStop(0, idx % 2 === 0 ? '#FEF08A' : '#FFFFFF');
        budG.addColorStop(0.6, '#FDE047');
        budG.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = budG;
        ctx.beginPath();
        ctx.arc(px, py, 5.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(px, py, 1.9, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    function drawSingleDaisy(d, bloomTimeSec, breeze) {
      const localP = clamp01((bloomTimeSec - d.delay) / 0.85);
      if (localP <= 0.01) return;

      const paletteList = SHADE_PRESETS[state.shadePreset] || SHADE_PRESETS['lavender-mix'];
      const palette = paletteList[d.idx % paletteList.length];

      const petalUnfurl = easeOutBack(localP);
      const centerPop = easeOutBack(clamp01((localP - 0.35) / 0.65));

      const x = d.x + breeze * (10 + (1 - d.rNorm) * 6);
      const y = d.y;

      // Stem connecting to waist
      ctx.save();
      ctx.strokeStyle = d.rNorm > 0.72 ? '#6E9184' : '#7FA597';
      ctx.lineWidth = 3.2 * d.scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(230 + (x - 230) * 0.14, 305);
      ctx.quadraticCurveTo(230 + (x - 230) * 0.52, (305 + y) * 0.54, x, y);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(x, y);

      // Soft ambient contact shadow beneath foreground blooms
      ctx.save();
      ctx.fillStyle = `rgba(61, 43, 99, ${0.14 * (1 - d.rNorm * 0.4) * localP})`;
      ctx.beginPath();
      ctx.ellipse(2, 6, 36 * d.scale, 28 * d.scale * d.foreshorten, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Bioluminescent golden aura radiating from flower heart
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 44 * d.scale);
      aura.addColorStop(0, `rgba(253, 224, 71, ${0.38 * centerPop})`);
      aura.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 44 * d.scale, 0, Math.PI * 2);
      ctx.fill();

      // Apply foreshortening tilt for natural dome curvature
      ctx.rotate(d.tiltAngle);
      ctx.scale(d.scale, d.scale * d.foreshorten);
      ctx.rotate(-d.tiltAngle);

      // Draw 2 staggered tiers of slender, cupped, tapered ligulate petals
      const tiers = [
        { count: d.petalCount, offsetAngle: 0, len: 33, wid: 5.1, alpha: 0.9, curl: 0.94 },
        { count: d.petalCount, offsetAngle: Math.PI / d.petalCount, len: 29, wid: 4.5, alpha: 0.98, curl: 1.0 },
      ];

      tiers.forEach((tier, tIdx) => {
        const tierProgress = clamp01((localP - tIdx * 0.12) / 0.85);
        const tierScale = easeOutBack(tierProgress);
        if (tierScale <= 0.02) return;

        for (let p = 0; p < tier.count; p++) {
          const angle = (p / tier.count) * Math.PI * 2 + tier.offsetAngle + d.idx * 0.25;
          const pLen = tier.len * tierScale * tier.curl;
          const pWid = tier.wid * (0.55 + 0.45 * tierScale);

          ctx.save();
          ctx.rotate(angle);
          ctx.globalAlpha = tier.alpha * Math.min(1, tierProgress * 1.4);

          const pGrad = ctx.createLinearGradient(5, 0, pLen + 6, 0);
          pGrad.addColorStop(0, palette.throat);
          pGrad.addColorStop(0.55, palette.mid);
          pGrad.addColorStop(0.92, palette.tip);
          pGrad.addColorStop(1, palette.rim);

          // Slender cupped tapered ligulate petal with subtly ruffled tip
          ctx.fillStyle = pGrad;
          ctx.beginPath();
          ctx.moveTo(6, -1.3);
          ctx.bezierCurveTo(pLen * 0.35, -pWid, pLen * 0.82, -pWid * 0.72, pLen + 5, -1.2);
          ctx.quadraticCurveTo(pLen + 7, 0, pLen + 5, 1.2);
          ctx.bezierCurveTo(pLen * 0.82, pWid * 0.72, pLen * 0.35, pWid, 6, 1.3);
          ctx.closePath();
          ctx.fill();

          // Subtle golden subsurface edge backlight + delicate outline
          ctx.strokeStyle = tIdx === 0 ? 'rgba(253, 224, 71, 0.28)' : 'rgba(255, 255, 255, 0.45)';
          ctx.lineWidth = 0.65;
          ctx.stroke();

          // Delicate longitudinal micro-veins
          ctx.strokeStyle = 'rgba(123, 94, 196, 0.16)';
          ctx.lineWidth = 0.45;
          ctx.beginPath();
          ctx.moveTo(8, -0.7);
          ctx.lineTo(pLen * 0.84, -pWid * 0.24);
          ctx.moveTo(8, 0.7);
          ctx.lineTo(pLen * 0.84, pWid * 0.24);
          ctx.stroke();

          ctx.restore();
        }
      });

      // Tiny specular dew droplet on select foreground petals
      if (d.dewDrop && localP > 0.75) {
        ctx.save();
        ctx.translate(19, -11);
        ctx.fillStyle = 'rgba(61, 43, 99, 0.16)';
        ctx.beginPath();
        ctx.ellipse(0.8, 1.2, 2.7, 2.1, 0, 0, Math.PI * 2);
        ctx.fill();

        const dewG = ctx.createRadialGradient(-0.7, -0.7, 0.3, 0, 0, 2.6);
        dewG.addColorStop(0, '#FFFFFF');
        dewG.addColorStop(0.55, 'rgba(245, 240, 255, 0.85)');
        dewG.addColorStop(1, 'rgba(167, 139, 250, 0.55)');
        ctx.fillStyle = dewG;
        ctx.beginPath();
        ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Fibonacci golden-angle spiral (137.5°) disc center (90–140 florets)
      if (centerPop > 0.02) {
        ctx.save();
        ctx.scale(centerPop, centerPop);

        // Warm recessed base
        const baseR = 11.8;
        const cBase = ctx.createRadialGradient(-2, -2, 1, 0, 0, baseR);
        cBase.addColorStop(0, '#FEF08A');
        cBase.addColorStop(0.65, '#FDE047');
        cBase.addColorStop(1, '#D97706');
        ctx.fillStyle = cBase;
        ctx.beginPath();
        ctx.arc(0, 0, baseR, 0, Math.PI * 2);
        ctx.fill();

        const phi = 137.508 * (Math.PI / 180);
        for (let k = 0; k < d.floretCount; k++) {
          const frac = k / d.floretCount;
          const r = Math.sqrt(frac) * (baseR - 0.8);
          const a = k * phi;
          const fx = Math.cos(a) * r;
          const fy = Math.sin(a) * r;
          const fr = 0.78 + frac * 0.45;
          ctx.fillStyle = frac < 0.35 ? '#FEF08A' : frac < 0.78 ? '#FDE047' : '#D97706';
          ctx.beginPath();
          ctx.arc(fx, fy, fr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.restore();
    }

    function drawBloomStem(d, x, y) {
      ctx.save();
      ctx.strokeStyle = d.rNorm > 0.72 ? '#6E9184' : '#7FA597';
      ctx.lineWidth = 3.2 * d.scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(230 + (x - 230) * 0.14, 305);
      ctx.quadraticCurveTo(230 + (x - 230) * 0.52, (305 + y) * 0.54, x, y);
      ctx.stroke();
      ctx.restore();
    }

    function drawSingleRose(d, bloomTimeSec, breeze) {
      const localP = clamp01((bloomTimeSec - d.delay) / 0.9);
      if (localP <= 0.01) return;

      const list = ROSE_PALETTES[state.shadePreset] || ROSE_PALETTES['lavender-mix'];
      const pal = list[d.idx % list.length];
      const x = d.x + breeze * (10 + (1 - d.rNorm) * 6);
      const y = d.y;
      drawBloomStem(d, x, y);

      ctx.save();
      ctx.translate(x, y);

      // Soft contact shadow & luminous aura
      ctx.fillStyle = `rgba(61, 43, 99, ${0.16 * (1 - d.rNorm * 0.35) * localP})`;
      ctx.beginPath();
      ctx.ellipse(2, 6, 34 * d.scale, 26 * d.scale * d.foreshorten, 0, 0, Math.PI * 2);
      ctx.fill();

      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 42 * d.scale);
      aura.addColorStop(0, `rgba(254, 240, 138, ${0.26 * localP})`);
      aura.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 42 * d.scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(d.tiltAngle);
      ctx.scale(d.scale, d.scale * d.foreshorten);
      ctx.rotate(-d.tiltAngle);

      // Small sepal tips peeking behind outer rose petals
      const sepalP = easeOutCubic(localP);
      for (let s = 0; s < 5; s++) {
        ctx.save();
        ctx.rotate((s / 5) * Math.PI * 2 + 0.3 + d.idx * 0.2);
        ctx.fillStyle = '#6E9184';
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.quadraticCurveTo(22 * sepalP, -7, 31 * sepalP, 0);
        ctx.quadraticCurveTo(22 * sepalP, 7, 0, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 4 concentric layered petal rings + tight swirling center
      const rings = [
        { count: 7, r: 27, w: 17, c1: pal.mid, c2: pal.outer, c3: pal.rim, start: 0.0, delay: 0.0 },
        { count: 6, r: 21, w: 14, c1: pal.inner, c2: pal.mid, c3: pal.outer, start: 0.45, delay: 0.12 },
        { count: 5, r: 15, w: 11, c1: pal.core, c2: pal.inner, c3: pal.mid, start: 0.9, delay: 0.24 },
      ];

      rings.forEach(ring => {
        const rp = easeOutBack(clamp01((localP - ring.delay) / 0.78));
        if (rp <= 0.02) return;
        for (let p = 0; p < ring.count; p++) {
          const ang = (p / ring.count) * Math.PI * 2 + ring.start + d.idx * 0.35;
          ctx.save();
          ctx.rotate(ang);
          ctx.scale(rp, rp);
          const g = ctx.createRadialGradient(3, 0, 2, ring.r * 0.6, 0, ring.r * 1.15);
          g.addColorStop(0, ring.c1);
          g.addColorStop(0.68, ring.c2);
          g.addColorStop(1, ring.c3);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(0, -ring.w * 0.42);
          ctx.bezierCurveTo(ring.r * 0.55, -ring.w * 1.15, ring.r * 1.08, -ring.w * 0.7, ring.r, 0);
          ctx.bezierCurveTo(ring.r * 1.08, ring.w * 0.7, ring.r * 0.55, ring.w * 1.15, 0, ring.w * 0.42);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
          ctx.lineWidth = 0.7;
          ctx.stroke();
          ctx.restore();
        }
      });

      // Swirling rosebud heart
      const coreP = easeOutBack(clamp01((localP - 0.35) / 0.65));
      if (coreP > 0.02) {
        ctx.save();
        ctx.scale(coreP, coreP);
        const cg = ctx.createRadialGradient(-1, -1, 1, 0, 0, 10);
        cg.addColorStop(0, pal.outer);
        cg.addColorStop(0.55, pal.inner);
        cg.addColorStop(1, pal.core);
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = pal.rim;
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.78;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc(0, 0, 3 + k * 2.3, k * 1.9, k * 1.9 + 2.3);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (d.dewDrop && localP > 0.78) {
        ctx.save();
        ctx.translate(14, -10);
        const dewG = ctx.createRadialGradient(-0.7, -0.7, 0.2, 0, 0, 2.5);
        dewG.addColorStop(0, '#FFFFFF');
        dewG.addColorStop(1, 'rgba(255, 255, 255, 0.35)');
        ctx.fillStyle = dewG;
        ctx.beginPath();
        ctx.arc(0, 0, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }

    function drawSingleSunflower(d, bloomTimeSec, breeze) {
      const localP = clamp01((bloomTimeSec - d.delay) / 0.88);
      if (localP <= 0.01) return;

      const pal = SUNFLOWER_PALETTES[state.shadePreset] || SUNFLOWER_PALETTES['natural-bloom'];
      const centerPop = easeOutBack(clamp01((localP - 0.3) / 0.7));
      const x = d.x + breeze * (10 + (1 - d.rNorm) * 6);
      const y = d.y;
      drawBloomStem(d, x, y);

      ctx.save();
      ctx.translate(x, y);

      // Soft shadow & warm sunlit glow
      ctx.fillStyle = `rgba(61, 43, 99, ${0.15 * (1 - d.rNorm * 0.35) * localP})`;
      ctx.beginPath();
      ctx.ellipse(2, 6, 38 * d.scale, 30 * d.scale * d.foreshorten, 0, 0, Math.PI * 2);
      ctx.fill();

      const aura = ctx.createRadialGradient(0, 0, 6, 0, 0, 48 * d.scale);
      aura.addColorStop(0, `rgba(253, 224, 71, ${0.44 * centerPop})`);
      aura.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 48 * d.scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(d.tiltAngle);
      ctx.scale(d.scale, d.scale * d.foreshorten);
      ctx.rotate(-d.tiltAngle);

      // 2 staggered tiers of plump golden-yellow petals
      const tiers = [
        { count: 15, offset: 0, len: 34, wid: 6.8, alpha: 0.94 },
        { count: 15, offset: Math.PI / 15, len: 30, wid: 5.8, alpha: 1.0 },
      ];
      tiers.forEach((tier, tIdx) => {
        const ts = easeOutBack(clamp01((localP - tIdx * 0.1) / 0.85));
        if (ts <= 0.02) return;
        for (let p = 0; p < tier.count; p++) {
          const ang = (p / tier.count) * Math.PI * 2 + tier.offset + d.idx * 0.22;
          const pLen = tier.len * ts;
          const pWid = tier.wid * (0.55 + 0.45 * ts);
          ctx.save();
          ctx.rotate(ang);
          ctx.globalAlpha = tier.alpha * Math.min(1, localP * 1.4);
          const g = ctx.createLinearGradient(8, 0, pLen + 4, 0);
          g.addColorStop(0, pal.base);
          g.addColorStop(0.45, pal.mid);
          g.addColorStop(1, pal.tip);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(8, -2.0);
          ctx.bezierCurveTo(pLen * 0.35, -pWid, pLen * 0.78, -pWid * 0.8, pLen + 4, 0);
          ctx.bezierCurveTo(pLen * 0.78, pWid * 0.8, pLen * 0.35, pWid, 8, 2.0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.lineWidth = 0.6;
          ctx.stroke();

          ctx.strokeStyle = 'rgba(180, 83, 9, 0.22)';
          ctx.lineWidth = 0.55;
          ctx.beginPath();
          ctx.moveTo(11, 0);
          ctx.lineTo(pLen * 0.82, 0);
          ctx.stroke();
          ctx.restore();
        }
      });

      // Textured amber-brown Fibonacci disc center
      if (centerPop > 0.02) {
        ctx.save();
        ctx.scale(centerPop, centerPop);
        const baseR = 14.5;
        const cBase = ctx.createRadialGradient(-2, -2, 1, 0, 0, baseR);
        cBase.addColorStop(0, pal.discCore);
        cBase.addColorStop(0.65, pal.discMid);
        cBase.addColorStop(1, pal.discOuter);
        ctx.fillStyle = cBase;
        ctx.beginPath();
        ctx.arc(0, 0, baseR, 0, Math.PI * 2);
        ctx.fill();

        const phi = 137.508 * (Math.PI / 180);
        const count = 110;
        for (let k = 0; k < count; k++) {
          const frac = k / count;
          const r = Math.sqrt(frac) * (baseR - 0.9);
          const a = k * phi;
          ctx.fillStyle = frac < 0.42 ? '#78350F' : frac < 0.8 ? '#B45309' : '#FDE047';
          ctx.beginPath();
          ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 0.95 + frac * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.restore();
    }

    function drawSingleTulip(d, bloomTimeSec, breeze) {
      const localP = clamp01((bloomTimeSec - d.delay) / 0.85);
      if (localP <= 0.01) return;

      const list = TULIP_PALETTES[state.shadePreset] || TULIP_PALETTES['lavender-mix'];
      const pal = list[d.idx % list.length];
      const unfurl = easeOutBack(localP);
      const x = d.x + breeze * (10 + (1 - d.rNorm) * 6);
      const y = d.y;
      drawBloomStem(d, x, y);

      ctx.save();
      ctx.translate(x, y);

      // Gentle outward fan angle so tulips nestle naturally in the dome
      const fanTilt = ((x - 230) / 145) * 0.36 + breeze * 0.25;
      ctx.rotate(fanTilt);
      ctx.scale(d.scale * unfurl, d.scale * unfurl);

      // Soft contact shadow & nectar glow
      const aura = ctx.createRadialGradient(0, -10, 4, 0, -10, 38);
      aura.addColorStop(0, `rgba(254, 240, 138, ${0.3 * localP})`);
      aura.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -10, 38, 0, Math.PI * 2);
      ctx.fill();

      // Slender tulip leaf hugging the lower cup
      ctx.fillStyle = '#7EA496';
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.quadraticCurveTo(-18, 2, -20, -14);
      ctx.quadraticCurveTo(-8, -2, -2, 12);
      ctx.closePath();
      ctx.fill();

      // Back center petal
      const backG = ctx.createLinearGradient(0, 12, 0, -34);
      backG.addColorStop(0, pal.base);
      backG.addColorStop(0.65, pal.mid);
      backG.addColorStop(1, pal.tip);
      ctx.fillStyle = backG;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.bezierCurveTo(-18, 4, -17, -22, 0, -34);
      ctx.bezierCurveTo(17, -22, 18, 4, 0, 14);
      ctx.closePath();
      ctx.fill();

      // Sweeping left & right cupped side petals
      [-1, 1].forEach(side => {
        const sg = ctx.createLinearGradient(side * 6, 12, side * 14, -29);
        sg.addColorStop(0, pal.base);
        sg.addColorStop(0.55, pal.mid);
        sg.addColorStop(1, pal.tip);
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(0, 14);
        ctx.bezierCurveTo(side * 24, 10, side * 27, -14, side * 13, -30);
        ctx.bezierCurveTo(side * 2, -16, side * 2, 2, 0, 14);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      });

      // Plush front central belly petal
      const fg = ctx.createLinearGradient(0, 14, 0, -28);
      fg.addColorStop(0, pal.base);
      fg.addColorStop(0.5, pal.mid);
      fg.addColorStop(1, pal.tip);
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(0, 15);
      ctx.bezierCurveTo(-14, 10, -14, -14, 0, -29);
      ctx.bezierCurveTo(14, -14, 14, 10, 0, 15);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Specular highlight ridge
      ctx.strokeStyle = pal.sheen;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4, 6);
      ctx.quadraticCurveTo(-5, -10, -1, -22);
      ctx.stroke();

      ctx.restore();
    }

    function drawBloom(d, bloomTimeSec, breeze) {
      if (d.flowerType === 'rose') drawSingleRose(d, bloomTimeSec, breeze);
      else if (d.flowerType === 'sunflower') drawSingleSunflower(d, bloomTimeSec, breeze);
      else if (d.flowerType === 'tulip') drawSingleTulip(d, bloomTimeSec, breeze);
      else drawSingleDaisy(d, bloomTimeSec, breeze);
    }

    function drawFrontWrappingAndRibbon(bloom, tSec) {
      const p = easeOutCubic(bloom);
      const ribbon = RIBBON_PALETTES[state.ribbonAccent] || RIBBON_PALETTES['sunshine-yellow'];

      ctx.save();
      ctx.globalAlpha = p;

      // Iridescent front folded frosted vellum wrap with soft drop shadow
      ctx.save();
      ctx.shadowColor = 'rgba(91, 67, 145, 0.2)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;

      // Left organza drape
      const leftG = ctx.createLinearGradient(96, 232, 235, 390);
      leftG.addColorStop(0, 'rgba(252, 250, 255, 0.94)');
      leftG.addColorStop(0.55, 'rgba(237, 229, 255, 0.92)');
      leftG.addColorStop(1, 'rgba(216, 200, 254, 0.95)');
      ctx.fillStyle = leftG;
      ctx.beginPath();
      ctx.moveTo(92, 232);
      ctx.quadraticCurveTo(164, 276, 238, 308);
      ctx.lineTo(256, 444);
      ctx.quadraticCurveTo(212, 452, 184, 428);
      ctx.closePath();
      ctx.fill();

      // Right organza drape
      const rightG = ctx.createLinearGradient(368, 232, 225, 390);
      rightG.addColorStop(0, 'rgba(254, 249, 195, 0.72)');
      rightG.addColorStop(0.45, 'rgba(252, 250, 255, 0.92)');
      rightG.addColorStop(1, 'rgba(225, 211, 254, 0.95)');
      ctx.fillStyle = rightG;
      ctx.beginPath();
      ctx.moveTo(368, 232);
      ctx.quadraticCurveTo(296, 276, 222, 308);
      ctx.lineTo(206, 444);
      ctx.quadraticCurveTo(248, 452, 276, 428);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Crisp fold creases & delicate gold-foil inner border
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(95, 235);
      ctx.quadraticCurveTo(164, 278, 230, 305);
      ctx.quadraticCurveTo(296, 278, 365, 235);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(123, 94, 196, 0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(156, 278);
      ctx.lineTo(214, 434);
      ctx.moveTo(304, 278);
      ctx.lineTo(246, 434);
      ctx.stroke();

      // --- Sculpted 3D Satin Ribbon Bow at Waist (230, 314) ---
      ctx.save();
      ctx.shadowColor = 'rgba(91, 67, 145, 0.22)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;

      // Waist band
      const bandG = ctx.createLinearGradient(184, 306, 276, 322);
      bandG.addColorStop(0, ribbon.dark);
      bandG.addColorStop(0.5, ribbon.light);
      bandG.addColorStop(1, ribbon.dark);
      ctx.fillStyle = bandG;
      ctx.beginPath();
      ctx.roundRect(184, 307, 92, 13, 6);
      ctx.fill();

      // Trailing swallowtail ribbons
      [-1, 1].forEach(side => {
        ctx.fillStyle = ribbon.mid;
        ctx.beginPath();
        ctx.moveTo(230 + side * 6, 318);
        ctx.quadraticCurveTo(230 + side * 24, 362, 230 + side * 34, 396);
        ctx.lineTo(230 + side * 23, 386);
        ctx.lineTo(230 + side * 14, 398);
        ctx.quadraticCurveTo(230 + side * 10, 358, 230, 318);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = ribbon.edge;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      });

      // Curved 3D loops
      [-1, 1].forEach(side => {
        const loopG = ctx.createRadialGradient(
          230 + side * 24,
          304,
          3,
          230 + side * 24,
          310,
          32
        );
        loopG.addColorStop(0, ribbon.spec);
        loopG.addColorStop(0.35, ribbon.light);
        loopG.addColorStop(0.8, ribbon.mid);
        loopG.addColorStop(1, ribbon.dark);
        ctx.fillStyle = loopG;

        ctx.beginPath();
        ctx.moveTo(230, 313);
        ctx.bezierCurveTo(
          230 + side * 44,
          280,
          230 + side * 56,
          326,
          230,
          319
        );
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = ribbon.edge;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      });

      // Central knot with subtle specular highlight
      const knotG = ctx.createRadialGradient(228, 310, 1, 230, 314, 11);
      knotG.addColorStop(0, ribbon.spec);
      knotG.addColorStop(0.5, ribbon.mid);
      knotG.addColorStop(1, ribbon.dark);
      ctx.fillStyle = knotG;
      ctx.beginPath();
      ctx.ellipse(230, 314, 10, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ribbon.edge;
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();

      // --- Hanging Deckle-Edge Paper Tag swinging gently on gold twine ---
      const swing = prefersReducedMotion ? -0.08 : Math.sin(tSec * 1.45) * 0.055 - 0.07;
      ctx.save();
      ctx.translate(234, 320);
      ctx.rotate(swing);

      // Gold twine cord
      ctx.strokeStyle = '#CA8A04';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(10, 16, 16, 30);
      ctx.stroke();

      // Deckle-edge paper tag
      ctx.save();
      ctx.translate(16, 30);
      ctx.shadowColor = 'rgba(91, 67, 145, 0.18)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;

      ctx.fillStyle = '#FCFAFF';
      ctx.strokeStyle = 'rgba(123, 94, 196, 0.36)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(-58, 0, 128, 36, 7);
      ctx.fill();
      ctx.stroke();

      // Gold eyelet
      ctx.fillStyle = '#FDE047';
      ctx.strokeStyle = '#CA8A04';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(0, 7, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tag Note text
      ctx.fillStyle = '#2E1D57';
      ctx.font = 'italic 600 14px "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.tagNote || 'For my Bebbu ♥', 6, 22, 114);
      ctx.restore();

      ctx.restore();
      ctx.restore();
    }

    function drawStarlightAndPollen(tSec, bloom) {
      if (bloom <= 0.1) return;
      ctx.save();

      // Drifting golden pollen motes
      pollenMotes.forEach(m => {
        const yOff = prefersReducedMotion ? 0 : Math.sin(tSec * 1.1 + m.phase) * m.drift;
        const xOff = prefersReducedMotion ? 0 : Math.cos(tSec * 0.8 + m.phase) * (m.drift * 0.6);
        const alpha = (0.45 + 0.35 * Math.sin(tSec * 2 + m.phase)) * bloom;
        ctx.fillStyle = `rgba(253, 224, 71, ${alpha})`;
        ctx.beginPath();
        ctx.arc(m.x + xOff, m.y + yOff, m.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Twinkling 4-point starlight sparkles
      starSparkles.forEach(s => {
        const tw = prefersReducedMotion ? 0.85 : 0.4 + 0.55 * Math.sin(tSec * 2.4 + s.phase);
        const alpha = Math.max(0.15, tw) * bloom;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.fillStyle = `rgba(254, 240, 138, ${alpha})`;
        ctx.shadowColor = 'rgba(253, 224, 71, 0.8)';
        ctx.shadowBlur = 7;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? s.size : s.size * 0.25;
          const a = (i * Math.PI) / 4;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });

      ctx.restore();
    }

    function renderFrame(elapsedMs) {
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
      if (!layout) return;

      const tSec = elapsedMs / 1000;
      const globalBloom = clamp01(tSec / 0.6);
      const foliageBloom = easeOutCubic(clamp01(tSec / 0.75));
      const breeze = prefersReducedMotion ? 0 : Math.sin(tSec * 1.15) * 0.25 * clamp01((tSec - 1.1) / 0.6);

      drawBackgroundAtmosphere(tSec, globalBloom);
      drawBackWrappingPaper(globalBloom);

      // Foliage & eucalyptus behind/between blooms
      layout.eucalyptus.forEach(sp => drawEucalyptusSprig(sp, foliageBloom, breeze));
      layout.leaves.forEach(lf => drawSerratedLeaf(lf, foliageBloom, breeze));
      layout.babysBreath.forEach(bb => drawBabysBreath(bb, clamp01((tSec - 0.3) / 0.7), breeze));

      // Blooms depth-sorted back-to-front (daisies, roses, sunflowers, tulips)
      layout.daisies.forEach(d => drawBloom(d, tSec, breeze));

      drawFrontWrappingAndRibbon(globalBloom, tSec);
      drawStarlightAndPollen(tSec, clamp01((tSec - 0.5) / 0.8));
    }

    let animRaf = null;
    let bloomStartTs = null;
    let hasBeenVisible = false;
    let isLoopingFinite = false;
    const FINITE_BLOOM_MS = 2200;

    function startBloomAnimation(userInitiated = false) {
      if (animRaf) {
        cancelAnimationFrame(animRaf);
        animRaf = null;
      }
      // Respect reduced motion on automatic scroll-triggered playback,
      // but always honor an explicit user click on Replay Bloom / customizers once (no infinite loop).
      if (prefersReducedMotion && !userInitiated) {
        renderFrame(3000);
        return;
      }

      isLoopingFinite = prefersReducedMotion && userInitiated;
      renderFrame(0); // Reset immediately so every click visibly replays from closed buds
      bloomStartTs = performance.now();

      const loop = (now) => {
        const elapsed = now - bloomStartTs;
        if (isLoopingFinite && elapsed >= FINITE_BLOOM_MS) {
          renderFrame(FINITE_BLOOM_MS);
          animRaf = null;
          isLoopingFinite = false;
          return;
        }
        renderFrame(elapsed);
        animRaf = requestAnimationFrame(loop);
      };
      animRaf = requestAnimationFrame(loop);
    }

    function resetAnimation() {
      if (animRaf) {
        cancelAnimationFrame(animRaf);
        animRaf = null;
      }
      isLoopingFinite = false;
      if (!prefersReducedMotion) {
        renderFrame(0);
      }
    }

    // Load saved settings from FastAPI (fallback to localStorage)
    syncControlButtons();
    if (prefersReducedMotion) {
      renderFrame(3000);
    } else {
      renderFrame(2600); // Immediately visible even before scroll observer triggers
    }

    const applyLocalBouquet = () => {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (saved && saved.stemCount) {
          state.stemCount = Number(saved.stemCount) || 12;
          state.flowerTypes = normalizeFlowerTypes(saved.flowerTypes);
          state.shadePreset = saved.shadePreset || 'lavender-mix';
          state.ribbonAccent = saved.ribbonAccent || 'sunshine-yellow';
          state.tagNote = saved.tagNote || 'For my Bebbu ♥';
          buildDomeLayout();
          syncControlButtons();
          renderFrame(2600);
        }
      } catch {
        // ignore
      }
    };

    fetch('/api/bouquet')
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data && data.stem_count && data.updated_at) {
          state.stemCount = Number(data.stem_count) || 12;
          state.flowerTypes = normalizeFlowerTypes(data.flower_types);
          state.shadePreset = data.shade_preset || 'lavender-mix';
          state.ribbonAccent = data.ribbon_accent || 'sunshine-yellow';
          state.tagNote = data.tag_note || 'For my Bebbu ♥';
          buildDomeLayout();
          syncControlButtons();
          if (hasBeenVisible) startBloomAnimation(false);
          else renderFrame(2600);
        } else {
          applyLocalBouquet();
        }
      })
      .catch(applyLocalBouquet);

    // IntersectionObserver replays bloom cleanly every time #bouquet enters from above or below
    if ('IntersectionObserver' in window) {
      let bouquetWasVisible = false;
      const bouquetObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.02) {
            if (!bouquetWasVisible) {
              bouquetWasVisible = true;
              hasBeenVisible = true;
              startBloomAnimation(false);
            }
          } else if (!entry.isIntersecting) {
            if (bouquetWasVisible) {
              bouquetWasVisible = false;
              resetAnimation();
            }
          }
        });
      }, { threshold: [0, 0.02, 0.08], rootMargin: '0px 0px -5% 0px' });

      bouquetObserver.observe(section);
    }

    // Customizer interactions
    flowerTypeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.getAttribute('data-flower-type');
        if (!ALL_FLOWER_TYPES.includes(type)) return;
        const exists = state.flowerTypes.includes(type);
        if (exists) {
          if (state.flowerTypes.length === 1) {
            if (statusMsg) statusMsg.textContent = 'Keep at least one flower type selected 🌸';
            return;
          }
          state.flowerTypes = state.flowerTypes.filter(t => t !== type);
        } else {
          state.flowerTypes = [...state.flowerTypes, type];
        }
        if (statusMsg && statusMsg.textContent.startsWith('Keep at least')) statusMsg.textContent = '';
        buildDomeLayout();
        syncControlButtons();
        startBloomAnimation(true);
      });
    });

    if (mixAllBtn) {
      mixAllBtn.addEventListener('click', () => {
        const isAll = ALL_FLOWER_TYPES.every(t => state.flowerTypes.includes(t));
        state.flowerTypes = isAll ? ['daisy'] : [...ALL_FLOWER_TYPES];
        if (statusMsg && statusMsg.textContent.startsWith('Keep at least')) statusMsg.textContent = '';
        buildDomeLayout();
        syncControlButtons();
        startBloomAnimation(true);
      });
    }

    countBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        state.stemCount = Number(btn.getAttribute('data-stem-count')) || 12;
        buildDomeLayout();
        syncControlButtons();
        startBloomAnimation(true);
      });
    });

    shadeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        state.shadePreset = btn.getAttribute('data-shade-preset') || 'lavender-mix';
        syncControlButtons();
        startBloomAnimation(true);
      });
    });

    ribbonBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        state.ribbonAccent = btn.getAttribute('data-ribbon-accent') || 'sunshine-yellow';
        syncControlButtons();
        if (!animRaf) renderFrame(2600);
      });
    });

    if (tagInput) {
      tagInput.addEventListener('input', () => {
        state.tagNote = tagInput.value.slice(0, 36) || 'For my Bebbu ♥';
        updateAriaLabel();
        if (!animRaf) renderFrame(2600);
      });
    }

    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        buildDomeLayout();
        startBloomAnimation(true);
        if (statusMsg) {
          statusMsg.textContent = 'Replaying bloom ✨';
          setTimeout(() => {
            if (statusMsg.textContent === 'Replaying bloom ✨') statusMsg.textContent = '';
          }, 2300);
        }
      });
    }

    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        try {
          const outW = 1200;
          const outH = 1500;
          const exportCanvas = document.createElement('canvas');
          exportCanvas.width = outW;
          exportCanvas.height = outH;
          const ectx = exportCanvas.getContext('2d');
          if (!ectx) throw new Error('Canvas export unavailable');

          // Soft pastel-lavender galaxy backdrop
          const bg = ectx.createLinearGradient(0, 0, outW, outH);
          bg.addColorStop(0, '#E3D4FF');
          bg.addColorStop(0.5, '#F5F0FF');
          bg.addColorStop(1, '#D8C2FF');
          ectx.fillStyle = bg;
          ectx.fillRect(0, 0, outW, outH);

          const halo = ectx.createRadialGradient(outW / 2, outH * 0.44, 60, outW / 2, outH * 0.44, 580);
          halo.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
          halo.addColorStop(0.55, 'rgba(196, 181, 253, 0.25)');
          halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ectx.fillStyle = halo;
          ectx.fillRect(0, 0, outW, outH);

          // Render crisp fully bloomed snapshot onto the live canvas at 2.5x DPR
          const prevW = canvas.width;
          const prevH = canvas.height;
          canvas.width = LOGICAL_W * 2.5;
          canvas.height = LOGICAL_H * 2.5;
          ctx.setTransform(2.5, 0, 0, 2.5, 0, 0);
          renderFrame(2600);

          const drawW = 1120;
          const drawH = (LOGICAL_H / LOGICAL_W) * drawW;
          ectx.drawImage(canvas, (outW - drawW) / 2, 110, drawW, drawH);

          // Restore live canvas transform/size
          canvas.width = prevW;
          canvas.height = prevH;
          resizeCanvas();
          renderFrame(2600);

          // Subtle keepsake caption footer
          ectx.fillStyle = '#3D2B63';
          ectx.font = 'italic 600 42px "Cormorant Garamond", Georgia, serif';
          ectx.textAlign = 'center';
          ectx.fillText(state.tagNote || 'For my Bebbu ♥', outW / 2, outH - 115);

          ectx.fillStyle = '#584385';
          ectx.font = '500 22px "Inter", system-ui, sans-serif';
          ectx.fillText('Custom Bouquet • Our Memories', outW / 2, outH - 68);

          const link = document.createElement('a');
          link.download = 'bebbu-bouquet.png';
          link.href = exportCanvas.toDataURL('image/png');
          document.body.appendChild(link);
          link.click();
          link.remove();

          if (statusMsg) statusMsg.textContent = 'Downloaded bebbu-bouquet.png';
          showSyncToast('Downloaded bebbu-bouquet.png!');
        } catch (err) {
          console.error('[bouquet] Download PNG failed:', err);
          showSyncToast('Could not export bouquet PNG.', true);
        }
      });
    }

    if (saveBtn) {
      saveBtn.addEventListener('click', async () => {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch {
          // ignore
        }
        if (statusMsg) statusMsg.textContent = 'Saving bouquet...';
        try {
          const token = window.__BEBBU_ID_TOKEN__ || '';
          const headers = { 'Content-Type': 'application/json' };
          if (token) headers['Authorization'] = `Bearer ${token}`;

          const res = await fetch('/api/bouquet', {
            method: 'PATCH',
            headers,
            body: JSON.stringify({
              stem_count: state.stemCount,
              flower_types: normalizeFlowerTypes(state.flowerTypes),
              shade_preset: state.shadePreset,
              ribbon_accent: state.ribbonAccent,
              tag_note: state.tagNote,
            }),
          });
          if (res.ok) {
            if (statusMsg) statusMsg.textContent = 'Saved bouquet to cloud! 💜';
          } else if (res.status === 401 || res.status === 403) {
            if (statusMsg) statusMsg.textContent = 'Saved locally (sign in via Firebase Auth to sync to cloud).';
          } else {
            if (statusMsg) statusMsg.textContent = 'Saved locally on this device.';
          }
        } catch {
          if (statusMsg) statusMsg.textContent = 'Saved locally on this device.';
        }
      });
    }
  }

  initBouquetSection();

  /* --------------------------------------------------------------------------
     15. Birthday Lock Countdown, Voice Player, Candle Wish, Vouchers & PWA
     -------------------------------------------------------------------------- */
  function spawnBirthdaySparkles(originX, originY, count = 22) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const symbols = ['✨', '💛', '💜', '⭐', '🌸'];
    const colors = ['#FDE047', '#FEF08A', '#C4B5FD', '#A78BFA', '#FFF5C2'];
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = 'birthday-unlock-sparkle';
      el.textContent = symbols[i % symbols.length];
      el.style.color = colors[i % colors.length];
      el.style.left = `${originX + (Math.random() - 0.5) * 140}px`;
      el.style.top = `${originY + (Math.random() - 0.5) * 40}px`;
      el.style.setProperty('--dx', `${(Math.random() - 0.5) * 240}px`);
      el.style.setProperty('--dy', `${-100 - Math.random() * 190}px`);
      el.style.setProperty('--rot', `${(Math.random() - 0.5) * 240}deg`);
      el.style.setProperty('--dur', `${(1.3 + Math.random() * 0.9).toFixed(2)}s`);
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 2300);
    }
  }

  // 15a. Dec 24 Midnight (Asia/Manila) Countdown Lock & Unlock Celebration
  function initBirthdayLock() {
    const slot = document.getElementById('birthday-letter-slot');
    const overlay = document.getElementById('birthday-lock-overlay');
    const inner = document.getElementById('birthday-letter-inner');
    const countdownEl = document.getElementById('birthday-countdown');
    if (!slot || !overlay || !inner || !countdownEl) return;

    const UNLOCK_TARGET_MS = Date.parse('2026-12-24T00:00:00+08:00');
    const UNLOCK_FLAG_KEY = 'bebbu_bday_unlocked_2026';
    const rawPreview = new URLSearchParams(window.location.search).get('previewDate');
    const hasValidPreview = rawPreview && /^\d{4}-\d{2}-\d{2}$/.test(rawPreview.trim());
    let wasLocked = false;
    let celebrationPlayed = false;

    function getClockMs() {
      if (hasValidPreview) {
        const eff = getManilaDateParts(getEffectiveDate());
        const nowP = getManilaDateParts(new Date());
        const iso = `${eff.year}-${String(eff.month).padStart(2, '0')}-${String(eff.day).padStart(2, '0')}T${String(nowP.hour).padStart(2, '0')}:${String(nowP.minute).padStart(2, '0')}:${String(nowP.second).padStart(2, '0')}+08:00`;
        return Date.parse(iso);
      }
      return Date.now();
    }

    function celebrateUnlock() {
      if (celebrationPlayed) return;
      celebrationPlayed = true;
      const rect = slot.getBoundingClientRect();
      const ox = rect.width ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const oy = rect.height ? Math.max(80, Math.min(window.innerHeight - 100, rect.top + 80)) : window.innerHeight * 0.4;
      spawnBirthdaySparkles(ox, oy, 26);
    }

    function tick() {
      const remainingMs = UNLOCK_TARGET_MS - getClockMs();
      if (remainingMs > 0) {
        wasLocked = true;
        slot.classList.add('is-locked');
        overlay.classList.remove('hidden');
        inner.setAttribute('aria-hidden', 'true');
        inner.setAttribute('inert', '');

        const totalSec = Math.floor(remainingMs / 1000);
        const days = Math.floor(totalSec / 86400);
        const hours = Math.floor((totalSec % 86400) / 3600);
        const mins = Math.floor((totalSec % 3600) / 60);
        const secs = totalSec % 60;
        const pad = (n) => String(n).padStart(2, '0');
        countdownEl.textContent = `${pad(days)} : ${pad(hours)} : ${pad(mins)} : ${pad(secs)}`;
      } else {
        slot.classList.remove('is-locked');
        overlay.classList.add('hidden');
        inner.removeAttribute('aria-hidden');
        inner.removeAttribute('inert');
        if (wasLocked) {
          wasLocked = false;
          try { localStorage.setItem(UNLOCK_FLAG_KEY, '1'); } catch { /* ignore */ }
          celebrateUnlock();
        } else if (hasValidPreview) {
          celebrateUnlock();
        } else {
          try {
            if (!localStorage.getItem(UNLOCK_FLAG_KEY)) {
              localStorage.setItem(UNLOCK_FLAG_KEY, '1');
              celebrateUnlock();
            }
          } catch { /* ignore */ }
        }
      }
    }

    tick();
    setInterval(tick, 1000);
  }

  initBirthdayLock();

  // 15b. Voice Message Player with Automatic "Perfect" Music Ducking
  function initBirthdayVoicePlayer() {
    // Flip to true once you place the real recording at assets/audio/birthday-message.mp3
    // (keeps page console completely free of 404 errors before the file is uploaded).
    const BIRTHDAY_VOICE_AVAILABLE = false;
    const btn = document.getElementById('bday-voice-btn');
    const icon = document.getElementById('bday-voice-icon');
    const progress = document.getElementById('bday-voice-progress');
    const timeEl = document.getElementById('bday-voice-time');
    const statusEl = document.getElementById('bday-voice-status');
    const audio = document.getElementById('birthday-voice-audio');
    if (!btn || !progress || !timeEl || !statusEl || !audio) return;

    let pausedMusicForVoice = false;

    const fmt = (sec) => {
      if (!Number.isFinite(sec) || sec < 0) return '0:00';
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${m}:${String(s).padStart(2, '0')}`;
    };

    const setUnavailable = () => {
      btn.disabled = true;
      progress.disabled = true;
      if (icon) icon.textContent = '▶';
      timeEl.textContent = '0:00 / 0:00';
      statusEl.textContent = 'Voice message coming soon';
    };

    if (!BIRTHDAY_VOICE_AVAILABLE) {
      setUnavailable();
      return;
    }

    audio.src = audio.getAttribute('data-src') || 'assets/audio/birthday-message.mp3';
    audio.addEventListener('error', setUnavailable);
    audio.addEventListener('loadedmetadata', () => {
      btn.disabled = false;
      progress.disabled = false;
      statusEl.textContent = 'Ready to play';
      timeEl.textContent = `0:00 / ${fmt(audio.duration)}`;
    });

    audio.addEventListener('timeupdate', () => {
      if (!audio.duration) return;
      progress.value = String((audio.currentTime / audio.duration) * 100);
      timeEl.textContent = `${fmt(audio.currentTime)} / ${fmt(audio.duration)}`;
    });

    const restoreBackgroundMusic = () => {
      if (pausedMusicForVoice && !isPlayingMusic) {
        pausedMusicForVoice = false;
        playMusic();
      }
      if (icon) icon.textContent = '▶';
      btn.setAttribute('aria-label', 'Play birthday voice message');
    };

    audio.addEventListener('pause', restoreBackgroundMusic);
    audio.addEventListener('ended', () => {
      progress.value = '0';
      restoreBackgroundMusic();
      statusEl.textContent = 'Replay anytime';
    });

    btn.addEventListener('click', () => {
      if (audio.paused) {
        if (isPlayingMusic) {
          pausedMusicForVoice = true;
          pauseMusic();
        }
        audio.play().then(() => {
          if (icon) icon.textContent = '❚❚';
          btn.setAttribute('aria-label', 'Pause birthday voice message');
          statusEl.textContent = 'Playing voice message...';
        }).catch(setUnavailable);
      } else {
        audio.pause();
        statusEl.textContent = 'Paused';
      }
    });

    progress.addEventListener('input', () => {
      if (audio.duration) {
        audio.currentTime = (Number(progress.value) / 100) * audio.duration;
      }
    });
  }

  initBirthdayVoicePlayer();

  // 15c. Interactive Birthday Cake / Make-a-Wish Candle
  function initBirthdayCandleWish() {
    const candleBtn = document.getElementById('wish-candle-btn');
    const wishMsg = document.getElementById('wish-message');
    const relightBtn = document.getElementById('wish-relight-btn');
    if (!candleBtn || !wishMsg || !relightBtn) return;

    const DEFAULT_PROMPT = 'Close your eyes, think of your sweetest dream, and tap the flame.';
    const WISH_SAVED_MSG = 'Wish saved in the stars for you, bebbu.';

    candleBtn.addEventListener('click', () => {
      if (candleBtn.classList.contains('is-blown')) return;
      candleBtn.classList.add('is-blown');
      candleBtn.setAttribute('aria-pressed', 'true');
      wishMsg.textContent = WISH_SAVED_MSG;
      relightBtn.classList.remove('hidden');

      const rect = candleBtn.getBoundingClientRect();
      spawnBirthdaySparkles(rect.left + rect.width / 2, rect.top + 28, 18);
    });

    relightBtn.addEventListener('click', () => {
      candleBtn.classList.remove('is-blown');
      candleBtn.setAttribute('aria-pressed', 'false');
      wishMsg.textContent = DEFAULT_PROMPT;
      relightBtn.classList.add('hidden');
      candleBtn.focus();
    });
  }

  initBirthdayCandleWish();

  // 15d. Digital Birthday Vouchers (persisted under single Firestore-ready localStorage key)
  function initBirthdayVouchers() {
    const STORAGE_KEY = 'bebbu_birthday_vouchers_2026';
    const cards = document.querySelectorAll('.voucher-card[data-voucher-id]');
    if (!cards.length) return;

    function loadState() {
      try {
        const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (parsed && typeof parsed === 'object' && parsed.vouchers && typeof parsed.vouchers === 'object') {
          return parsed;
        }
      } catch { /* ignore */ }
      return { vouchers: {}, updatedAt: null };
    }

    function saveState(data) {
      data.updatedAt = new Date().toISOString();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch { /* ignore */ }
    }

    const state = loadState();

    function syncCard(card) {
      const id = card.getAttribute('data-voucher-id');
      const claimed = Boolean(state.vouchers[id]?.claimed);
      card.classList.toggle('is-claimed', claimed);
      card.setAttribute('aria-pressed', String(claimed));
      const badge = card.querySelector('.voucher-status');
      if (badge) {
        badge.textContent = claimed ? '✓ Claimed!' : 'Tap to claim';
      }
    }

    cards.forEach((card) => {
      syncCard(card);
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-voucher-id');
        const nextClaimed = !Boolean(state.vouchers[id]?.claimed);
        if (nextClaimed) {
          state.vouchers[id] = { claimed: true, claimedAt: new Date().toISOString() };
          const rect = card.getBoundingClientRect();
          spawnBirthdaySparkles(rect.left + rect.width / 2, rect.top + rect.height / 2, 10);
        } else {
          delete state.vouchers[id];
        }
        saveState(state);
        syncCard(card);
      });
    });
  }

  initBirthdayVouchers();

  // 15e. PWA Service Worker Registration & Install App Prompt (Android Chrome + iOS Safari)
  function initPwaInstall() {
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || isLocalhost)) {
      const hadController = Boolean(navigator.serviceWorker.controller);
      let isReloadingForSw = false;

      // Reload once (never loop) when a newer Service Worker takes over from an existing one
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || isReloadingForSw) return;
        isReloadingForSw = true;
        window.location.reload();
      });

      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
          .then((registration) => {
            registration.update().catch(() => { /* ignore offline update check */ });
            document.addEventListener('visibilitychange', () => {
              if (document.visibilityState === 'visible') {
                registration.update().catch(() => { /* ignore offline update check */ });
              }
            });
          })
          .catch(() => { /* ignore registration failures */ });
      });
    }

    const installBtn = document.getElementById('pwa-install-btn');
    const iosHint = document.getElementById('pwa-ios-hint');
    if (!installBtn || !iosHint) return;

    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    if (isStandalone) return;

    let deferredPrompt = null;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      installBtn.classList.remove('hidden');
      iosHint.classList.add('hidden');
    });

    installBtn.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      try { await deferredPrompt.userChoice; } catch { /* ignore */ }
      deferredPrompt = null;
      installBtn.classList.add('hidden');
    });

    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      installBtn.classList.add('hidden');
      iosHint.classList.add('hidden');
    });

    const ua = window.navigator.userAgent || '';
    const isIosSafari = /iPhone|iPad|iPod/i.test(ua) && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
    if (isIosSafari) {
      iosHint.classList.remove('hidden');
    }
  }

  initPwaInstall();

  // 17. Mobile Bottom Tab Bar Active-State Scroll Spy
  function initMobileBottomNav() {
    const nav = document.getElementById('mobile-bottom-nav');
    if (!nav) return;
    const tabs = Array.from(nav.querySelectorAll('.bottom-nav-tab'));
    const targets = tabs
      .map(tab => ({ tab, el: document.getElementById(tab.getAttribute('data-section')) }))
      .filter(x => x.el);

    const setActiveTab = (sectionId) => {
      tabs.forEach(t => {
        const isMatch = t.getAttribute('data-section') === sectionId;
        t.classList.toggle('active', isMatch);
        if (isMatch) t.setAttribute('aria-current', 'page');
        else t.removeAttribute('aria-current');
      });
    };

    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        setActiveTab(tab.getAttribute('data-section'));
      });
    });

    let lastBottomSection = '';
    let bottomNavTicking = false;
    const updateFromScroll = () => {
      const marker = window.scrollY + window.innerHeight * 0.35;
      let current = targets[0]?.el.id || 'hero';
      targets.forEach(({ el }) => {
        if (el.offsetTop <= marker) current = el.id;
      });
      if (current === lastBottomSection) return;
      lastBottomSection = current;
      setActiveTab(current);
    };

    window.addEventListener('scroll', () => {
      if (bottomNavTicking) return;
      bottomNavTicking = true;
      requestAnimationFrame(() => {
        updateFromScroll();
        bottomNavTicking = false;
      });
    }, { passive: true });
    updateFromScroll();
  }

  initMobileBottomNav();

  // 18. Dec 24 "Unwrap Your Birthday Gift" Welcome Overlay (Asia/Manila + ?previewDate=)
  function initBirthdayUnwrapOverlay() {
    const overlay = document.getElementById('birthday-unwrap-overlay');
    const openBtn = document.getElementById('birthday-unwrap-btn');
    if (!overlay || !openBtn) return;

    const SESSION_KEY = 'bebbu_bday_unwrap_2026';
    const parts = getManilaDateParts(getEffectiveDate());
    const isBirthday = parts.month === 12 && parts.day === 24;
    if (!isBirthday) return;

    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') return;
    } catch {
      // ignore
    }

    overlay.classList.remove('hidden');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    openBtn.addEventListener('click', () => {
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // ignore
      }
      const rect = openBtn.getBoundingClientRect();
      spawnBirthdaySparkles(rect.left + rect.width / 2, rect.top + rect.height / 2, 34);

      // Direct user tap: safely start "Perfect" playback without blocking the gift unwrap
      if (!isPlayingMusic) {
        try {
          playMusic();
        } catch {
          // ignore
        }
      }

      // Release scroll-lock immediately so page is never stuck
      document.body.style.overflow = '';
      overlay.classList.add('is-closing');
      overlay.setAttribute('aria-hidden', 'true');
      setTimeout(() => {
        overlay.classList.add('hidden');
        overlay.classList.remove('is-closing');
      }, 560);
    }, { once: true });
  }

  initBirthdayUnwrapOverlay();

});
