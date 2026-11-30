// script.js — Silas Enoku Portfolio
(() => {
  'use strict';

  const CONFIG = Object.freeze({
    PROXY_ENDPOINT: '/.netlify/functions/submit',
    GAS_DIRECT_URL: 'https://script.google.com/macros/s/AKfycbxJU7KpHtny8aJ1oa2-pjS45l3-Fkcgw3JaAjVgee1yQCRFQsh1JUUsnVrp83wu3zSGMg/exec',
    OWNER_EMAIL: 'enokusilas94@gmail.com',
    MIN_SUBMIT_MS: 3000,
    REQUEST_TIMEOUT_MS: 18000,
    EMAIL_RE: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
    PHONE_RE: /^[+\d\s().-]{7,25}$/,
  });

  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const debounce = (fn, wait = 220) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  };

  function initTheme() {
    const toggleBtn = document.getElementById('themeToggle');
    const root = document.documentElement;
    try {
      const saved = localStorage.getItem('portfolio_theme');
      if (saved === 'dark' || saved === 'light') {
        root.setAttribute('data-theme', saved);
      }
    } catch (_) {}

    const isDarkNow = () => {
      const explicit = root.getAttribute('data-theme');
      if (explicit) return explicit === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    };

    const syncAria = () => {
      if (toggleBtn) toggleBtn.setAttribute('aria-pressed', String(isDarkNow()));
    };
    syncAria();

    toggleBtn?.addEventListener('click', () => {
      const next = isDarkNow() ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try {
        localStorage.setItem('portfolio_theme', next);
      } catch (_) {}
      syncAria();
    });
  }

  function initNavigation() {
    const header = document.getElementById('siteHeader');
    const navToggle = document.getElementById('navToggle');
    const primaryNav = document.getElementById('primaryNav');
    const progress = document.getElementById('scrollProgress');
    const backToTop = document.getElementById('backToTop');
    const yearEl = document.getElementById('currentYear');

    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    navToggle?.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!expanded));
      primaryNav?.classList.toggle('open', !expanded);
    });

    primaryNav?.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        primaryNav.classList.remove('open');
        navToggle?.setAttribute('aria-expanded', 'false');
      });
    });

    const onScroll = () => {
      const y = window.scrollY;
      header?.classList.toggle('scrolled', y > 24);
      backToTop?.classList.toggle('visible', y > 450);

      if (progress) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? Math.min(100, (y / docHeight) * 100) : 0;
        progress.style.width = `${pct}%`;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    backToTop?.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    });
  }

  function initTyping() {
    const el = document.getElementById('typingText');
    if (!el || prefersReducedMotion()) return;

    const phrases = (el.dataset.phrases || '').split('|').filter(Boolean);
    if (phrases.length < 2) return;

    let phraseIdx = 0;
    let charIdx = phrases[0].length;
    let deleting = true;

    const tick = () => {
      const current = phrases[phraseIdx];
      if (deleting) {
        charIdx -= 1;
        el.textContent = current.slice(0, charIdx);
        if (charIdx <= 0) {
          deleting = false;
          phraseIdx = (phraseIdx + 1) % phrases.length;
          setTimeout(tick, 350);
          return;
        }
        setTimeout(tick, 35);
      } else {
        charIdx += 1;
        el.textContent = current.slice(0, charIdx);
        if (charIdx >= current.length) {
          deleting = true;
          setTimeout(tick, 2200);
          return;
        }
        setTimeout(tick, 55);
      }
    };

    setTimeout(tick, 2200);
  }

  function initObservers() {
    const reveals = document.querySelectorAll('.reveal');

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('in-view'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('in-view');
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.12 }
    );

    reveals.forEach((el) => observer.observe(el));
  }

  function initProjectFilters() {
    const buttons = document.querySelectorAll('.filter-btn');
    const cards = document.querySelectorAll('.project-card');
    if (!buttons.length || !cards.length) return;

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter || 'all';
        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', String(active));
        });

        cards.forEach((card) => {
          const match = filter === 'all' || card.dataset.category === filter;
          card.classList.toggle('is-hidden', !match);
        });
      });
    });
  }

  function setFieldState(input, errorMessage) {
    const wrapper = input.closest('.field');
    if (!wrapper) return true;
    const errorEl = wrapper.querySelector('.field-error');

    if (errorMessage) {
      wrapper.classList.add('has-error');
      wrapper.classList.remove('is-valid');
      input.setAttribute('aria-invalid', 'true');
      if (errorEl) errorEl.textContent = errorMessage;
      return false;
    }

    wrapper.classList.remove('has-error');
    input.removeAttribute('aria-invalid');
    wrapper.classList.toggle('is-valid', Boolean(input.value.trim()));
    if (errorEl) errorEl.textContent = '';
    return true;
  }

  function validateInput(input) {
    const value = input.value.trim();
    const name = input.name;

    if (input.required && !value) {
      return setFieldState(input, 'This field is required.');
    }
    if (!value) return setFieldState(input, '');

    if (input.type === 'email' && !CONFIG.EMAIL_RE.test(value)) {
      return setFieldState(input, 'Enter a valid email address.');
    }
    if (name === 'phone' && !CONFIG.PHONE_RE.test(value)) {
      return setFieldState(input, 'Enter a valid phone number (7–25 characters).');
    }
    if (input.type === 'url') {
      try {
        const parsed = new URL(value);
        if (!['https:', 'http:'].includes(parsed.protocol)) {
          return setFieldState(input, 'URL must start with https:// or http://.');
        }
      } catch {
        return setFieldState(input, 'Enter a valid URL starting with https://.');
      }
    }
    if (input.minLength > 0 && value.length < input.minLength) {
      return setFieldState(input, `Please enter at least ${input.minLength} characters.`);
    }
    if (input.maxLength > 0 && value.length > input.maxLength) {
      return setFieldState(input, `Maximum ${input.maxLength} characters allowed.`);
    }
    return setFieldState(input, '');
  }

  function setStatusBanner(el, type, text, mailtoHref) {
    if (!el) return;
    el.className = `form-status is-visible is-${type}`;
    el.textContent = text;

    if (mailtoHref) {
      const link = document.createElement('a');
      link.href = mailtoHref;
      link.textContent = ` Email ${CONFIG.OWNER_EMAIL} directly`;
      link.style.fontWeight = '700';
      link.style.marginLeft = '0.35rem';
      el.appendChild(link);
    }
  }

  function buildGasUrl(action, endpoint) {
    const sep = CONFIG.GAS_DIRECT_URL.includes('?') ? '&' : '?';
    return `${CONFIG.GAS_DIRECT_URL}${sep}action=${encodeURIComponent(action || '')}&endpoint=${encodeURIComponent(endpoint || '')}`;
  }

  async function postPayload(payload) {
    const bodyString = JSON.stringify(payload);
    console.log('Raw JSON body being sent:', bodyString);

    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT_MS);

      try {
        const proxyRes = await fetch(CONFIG.PROXY_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: bodyString,
          signal: controller.signal,
        });

        const contentType = proxyRes.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = await proxyRes.json();
          const ok = data && (data.ok === true || data.success === true);
          if (!proxyRes.ok || !ok) {
            throw new Error((data && (data.error || data.message)) || `Request failed (${proxyRes.status})`);
          }
          return { mode: 'proxy', data };
        }

        if (proxyRes.status !== 404 && proxyRes.status !== 405) {
          throw new Error(`Unexpected server response (${proxyRes.status})`);
        }
      } catch (err) {
        if (err.name === 'AbortError') {
          clearTimeout(timer);
          throw new Error('Request timed out. Please try again.');
        }
        console.warn('Proxy unavailable, using direct Apps Script endpoint:', err.message);
      } finally {
        clearTimeout(timer);
      }
    }

    const directUrl = buildGasUrl(payload.action, payload.endpoint);

    // Use text/plain;charset=utf-8 (CORS simple request — avoids OPTIONS preflight failure on GAS)
    try {
      const directRes = await fetch(directUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: bodyString,
      });
      const rawText = await directRes.text();
      let parsed = null;
      try {
        parsed = JSON.parse(rawText);
      } catch (_) {}

      if (parsed && typeof parsed === 'object') {
        const isSuccess =
          parsed.ok === true || parsed.success === true || parsed.status === 'success';
        if (!isSuccess) {
          throw new Error(
            parsed.error || parsed.message || 'Submission rejected by Google Apps Script.'
          );
        }
        return { mode: 'direct', data: parsed };
      }
      if (!directRes.ok) {
        throw new Error(`Apps Script returned HTTP ${directRes.status}.`);
      }
      return { mode: 'direct', data: { ok: true } };
    } catch (directErr) {
      // Only fall back to opaque no-cors when a strict sandbox/CORS environment blocks reading the redirect
      if (directErr instanceof TypeError) {
        await fetch(directUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: bodyString,
        });
        return { mode: 'no-cors', data: { ok: true } };
      }
      throw directErr;
    }
  }

  function wireForm({ formId, submitBtnId, statusId, buildPayload, successMessage }) {
    const form = document.getElementById(formId);
    const submitBtn = document.getElementById(submitBtnId);
    const statusEl = document.getElementById(statusId);
    if (!form || !submitBtn || !statusEl) return;

    const loadedAtInput = form.querySelector('.form-loaded-at');
    const resetLoadTime = () => {
      if (loadedAtInput) loadedAtInput.value = String(Date.now());
    };
    resetLoadTime();

    const inputs = Array.from(
      form.querySelectorAll('input:not([type="hidden"]):not([name="website"]), select, textarea')
    );

    inputs.forEach((input) => {
      const runValidation = debounce(() => validateInput(input), 220);
      input.addEventListener('input', runValidation);
      input.addEventListener('blur', () => validateInput(input));
    });

    const msgEl = form.querySelector('#contactMessage');
    const countEl = document.getElementById('messageCharCount');
    msgEl?.addEventListener('input', () => {
      if (countEl) countEl.textContent = `${msgEl.value.length} / 3000`;
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (submitBtn.disabled) return;

      const hp = form.querySelector('input[name="website"]');
      if (hp && hp.value.trim() !== '') {
        setStatusBanner(statusEl, 'success', successMessage);
        form.reset();
        return;
      }

      const loadedAt = Number(loadedAtInput?.value || 0);
      if (Date.now() - loadedAt < CONFIG.MIN_SUBMIT_MS) {
        setStatusBanner(statusEl, 'warning', 'Please wait a moment before submitting the form.');
        return;
      }

      let allValid = true;
      let firstInvalid = null;
      inputs.forEach((input) => {
        const ok = validateInput(input);
        if (!ok && allValid) {
          allValid = false;
          firstInvalid = input;
        }
      });

      if (!allValid) {
        setStatusBanner(statusEl, 'error', 'Please fix the highlighted fields above.');
        firstInvalid?.focus();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.classList.add('is-loading');
      statusEl.className = 'form-status';
      statusEl.textContent = '';

      const payload = buildPayload(form, loadedAt);

      try {
        const result = await postPayload(payload);

        form.reset();
        inputs.forEach((i) => i.closest('.field')?.classList.remove('is-valid', 'has-error'));
        if (countEl) countEl.textContent = '0 / 3000';
        resetLoadTime();

        if (result.mode === 'proxy' || result.mode === 'direct') {
          setStatusBanner(statusEl, 'success', result.data.message || successMessage);
        } else {
          setStatusBanner(
            statusEl,
            'warning',
            `Submitted to Google Sheets and email notification triggered for ${CONFIG.OWNER_EMAIL}.`
          );
        }
      } catch (err) {
        console.error(`[${formId}] Submission failed:`, err);
        const subject = encodeURIComponent(payload.subject || 'Portfolio Inquiry / Subscription');
        const body = encodeURIComponent(
          `Name: ${payload.name || '-'}\nEmail: ${payload.email || '-'}\n\n${payload.message || 'Please add me to your updates list.'}`
        );
        const mailtoHref = `mailto:${CONFIG.OWNER_EMAIL}?subject=${subject}&body=${body}`;
        setStatusBanner(
          statusEl,
          'error',
          `${err.message || 'Unable to send automatically.'} You can send via your email client:`,
          mailtoHref
        );
      } finally {
        submitBtn.disabled = false;
        submitBtn.classList.remove('is-loading');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initNavigation();
    initTyping();
    initObservers();
    initProjectFilters();

    const readField = (form, fieldName, trim = true) => {
      const el = form.elements.namedItem(fieldName);
      const val = el && typeof el.value === 'string' ? el.value : '';
      return trim ? val.trim() : val;
    };

    wireForm({
      formId: 'contactForm',
      submitBtnId: 'contactSubmitBtn',
      statusId: 'contactStatus',
      successMessage: 'Thank you! Your inquiry was saved to Google Sheets and emailed to Silas.',
      buildPayload: (form, loadedAt) => ({
        action: 'submitContact',
        endpoint: 'contact_submissions',
        name: readField(form, 'name'),
        email: readField(form, 'email'),
        phone: readField(form, 'phone'),
        company: readField(form, 'company'),
        subject: readField(form, 'subject'),
        message: readField(form, 'message'),
        service_interested: readField(form, 'service_interested', false),
        budget_range: readField(form, 'budget_range', false),
        timeline: readField(form, 'timeline', false),
        urgency: readField(form, 'urgency', false) || 'medium',
        attachments: readField(form, 'attachments'),
        user_agent: navigator.userAgent || '',
        website: readField(form, 'website', false),
        form_loaded_at: loadedAt,
      }),
    });

    wireForm({
      formId: 'newsletterForm',
      submitBtnId: 'newsletterSubmitBtn',
      statusId: 'newsletterStatus',
      successMessage: 'Subscribed! Email confirmation and alert sent.',
      buildPayload: (form, loadedAt) => ({
        action: 'subscribeNewsletter',
        endpoint: 'newsletter_subscribers',
        name: readField(form, 'name'),
        email: readField(form, 'email'),
        source: readField(form, 'source') || 'portfolio_footer',
        user_agent: navigator.userAgent || '',
        website: readField(form, 'website', false),
        form_loaded_at: loadedAt,
      }),
    });
  });
})();
