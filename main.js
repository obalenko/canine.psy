/* ==========================================================================
   Canine.Psy — Progressive Interactions
   - Sticky header shadow state
   - Native <dialog> scroll-snap mobile drawer (modern-web-guidance)
   - Interactive Telegram / Instagram booking message builder
   - Gentle below-the-fold scroll reveals
   ========================================================================== */

(() => {
  'use strict';

  /* --- 1. Sticky Header State --- */
  const header = document.querySelector('.site-header');
  if (header) {
    const updateHeader = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
    };
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
  }

  /* --- 2. Mobile Navigation Drawer (<dialog> + scroll-snap) --- */
  const drawer = document.getElementById('mobile-drawer');
  const openBtn = document.getElementById('drawer-open');

  if (drawer && openBtn) {
    const scroller = drawer.querySelector('.drawer-scroller');
    const sheet = drawer.querySelector('.drawer-sheet');
    const closeBtn = document.getElementById('drawer-close');

    async function openDrawer() {
      drawer.showModal();

      if (!CSS.supports('scroll-initial-target', 'nearest')) {
        scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' });
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve))
        );
      }

      scroller.scrollTo({ left: 0, behavior: 'auto' });
    }

    function closeDrawer() {
      if (!drawer.open) return;
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
    }

    // Fallback backdrop fade where scroll-driven animations are unavailable
    if (!CSS.supports('animation-timeline: scroll()')) {
      scroller.addEventListener(
        'scroll',
        () => {
          const width = sheet.offsetWidth || 1;
          const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / width));
          drawer.style.setProperty('--drawer-backdrop', String(ratio));
        },
        { passive: true }
      );
    }

    const visibleThreshold = 1 / Math.max(window.innerWidth, 320);
    const drawerObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold && drawer.open) {
          drawer.close();
          openBtn.setAttribute('aria-expanded', 'false');
        }
        if (entry.intersectionRatio === 1 && drawer.open) {
          openBtn.setAttribute('aria-expanded', 'true');
        }
      },
      { root: drawer, threshold: [visibleThreshold, 1] }
    );
    drawerObserver.observe(sheet);

    openBtn.addEventListener('click', openDrawer);
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);

    // Light dismiss on backdrop tap
    drawer.addEventListener('click', (event) => {
      if (!sheet.contains(event.target)) closeDrawer();
    });

    // Slide out cleanly on Escape
    drawer.addEventListener('cancel', (event) => {
      if (event.cancelable) {
        event.preventDefault();
        closeDrawer();
      }
    });

    // Close when selecting any in-page link inside the drawer
    drawer.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', () => {
        closeDrawer();
      });
    });
  }

  /* --- 3. Interactive Quick-Match Booking Builder --- */
  const bookingSection = document.getElementById('booking');
  if (bookingSection) {
    const issueButtons = Array.from(bookingSection.querySelectorAll('[data-issue]'));
    const formatButtons = Array.from(bookingSection.querySelectorAll('[data-format]'));
    const dogNoteInput = document.getElementById('dog-note');
    const previewEl = document.getElementById('booking-preview');
    const telegramLink = document.getElementById('telegram-send');
    const copyBtn = document.getElementById('copy-message');
    const copyStatus = document.getElementById('copy-status');

    const defaultIssue = bookingSection.dataset.defaultIssue || 'Проблеми на прогулянці';
    const defaultFormat = bookingSection.dataset.defaultFormat || 'Онлайн-консультація (1500 грн)';
    const selectedIssues = new Set([defaultIssue]);
    let selectedFormat = defaultFormat;

    const syncButtons = () => {
      issueButtons.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(selectedIssues.has(btn.dataset.issue)));
      });
      formatButtons.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.format === selectedFormat));
      });
    };

    const buildMessage = () => {
      const lines = ['Вітаю! Хочу записатися на роботу з собакою.'];
      if (selectedIssues.size > 0) {
        lines.push(`Запит: ${Array.from(selectedIssues).join(', ')}.`);
      }
      if (selectedFormat) {
        lines.push(`Формат: ${selectedFormat}.`);
      }
      const note = dogNoteInput ? dogNoteInput.value.trim() : '';
      if (note) {
        lines.push(`Про собаку: ${note}`);
      }
      return lines.join('\n');
    };

    const updateOutput = () => {
      const message = buildMessage();
      if (previewEl) previewEl.textContent = message;
      if (telegramLink) {
        telegramLink.href = `https://t.me/canine_psy?text=${encodeURIComponent(message)}`;
      }
      if (copyStatus) copyStatus.textContent = '';
    };

    issueButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const value = btn.dataset.issue;
        if (selectedIssues.has(value)) {
          selectedIssues.delete(value);
        } else {
          selectedIssues.add(value);
        }
        syncButtons();
        updateOutput();
      });
    });

    formatButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedFormat = btn.dataset.format;
        syncButtons();
        updateOutput();
      });
    });

    if (dogNoteInput) {
      dogNoteInput.addEventListener('input', updateOutput);
    }

    // Wire problem cards & pricing CTAs to pre-fill and scroll smoothly to booking
    document.querySelectorAll('[data-pick-issue]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        selectedIssues.clear();
        selectedIssues.add(trigger.dataset.pickIssue);
        syncButtons();
        updateOutput();
        bookingSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    document.querySelectorAll('[data-pick-format]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        selectedFormat = trigger.dataset.pickFormat;
        syncButtons();
        updateOutput();
        bookingSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    if (copyBtn && copyStatus) {
      copyBtn.addEventListener('click', async () => {
        const message = buildMessage();
        try {
          await navigator.clipboard.writeText(message);
          copyStatus.textContent = 'Скопійовано — вставте в Direct';
        } catch {
          const helper = document.createElement('textarea');
          helper.value = message;
          helper.setAttribute('readonly', '');
          helper.style.position = 'fixed';
          helper.style.opacity = '0';
          document.body.appendChild(helper);
          helper.select();
          document.execCommand('copy');
          document.body.removeChild(helper);
          copyStatus.textContent = 'Скопійовано — вставте в Direct';
        }
      });
    }

    syncButtons();
    updateOutput();
  }
})();
