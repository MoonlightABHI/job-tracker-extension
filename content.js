(function () {
  'use strict';
  if (typeof chrome === 'undefined' || !chrome.storage) return;

  // ─── Portal definitions ───────────────────────────────────────────────────
  // For each portal: which elements look like "apply" buttons,
  // and which selectors pull the job title + company name from the page.
  const PORTALS = {
    'naukri.com': {
      name: 'Naukri',
      applySelectors: [
        '#apply-button',
        '.apply-button',
        'button[class*="apply"]',
        'a[class*="apply"]',
        '[class*="applyBtn"]',
      ],
      titleSelectors: [
        '.jd-header-title',
        'h1.title',
        '[class*="jobTitle"] h1',
        '[class*="job-title"] h1',
        'h1',
      ],
      companySelectors: [
        '.jd-header-comp-name a',
        '[class*="comp-name"] a',
        '[class*="companyName"] a',
        '[class*="comp-name"]',
        '[class*="companyName"]',
      ],
    },
    'monsterindia.com': {
      name: 'Monster',
      applySelectors: ['[class*="apply-btn"]', 'button[class*="apply"]', 'a[class*="apply"]'],
      titleSelectors: ['h1[class*="jobTitle"]', 'h1[class*="job-title"]', '[class*="jobTitle"]', 'h1'],
      companySelectors: ['[class*="companyName"]', '[class*="company-name"]', 'a[class*="company"]'],
    },
    'monster.com': {
      name: 'Monster',
      applySelectors: ['[class*="apply"]', 'button[id*="apply"]'],
      titleSelectors: ['h1[class*="title"]', 'h1'],
      companySelectors: ['[class*="company"]'],
    },
    'indeed.com': {
      name: 'Indeed',
      applySelectors: [
        '#indeedApplyButton',
        '.ia-IndeedApply-button',
        '[data-testid="indeedApply"]',
        'button[class*="apply"]',
      ],
      titleSelectors: [
        'h1[class*="jobTitle"]',
        'h1.jobsearch-JobInfoHeader-title',
        '[data-testid="jobsearch-JobInfoHeader-title"]',
        'h1',
      ],
      companySelectors: [
        '.jobsearch-CompanyInfoContainer a',
        '[data-testid="inlineHeader-companyName"] a',
        '[class*="companyName"] a',
        '[class*="companyName"]',
      ],
    },
    'linkedin.com': {
      name: 'LinkedIn',
      applySelectors: [
        '.jobs-apply-button',
        '[class*="apply-button"]',
        'button[class*="apply"]',
      ],
      titleSelectors: [
        'h1.job-details-jobs-unified-top-card__job-title',
        '.topcard__title',
        'h1',
      ],
      companySelectors: [
        '.job-details-jobs-unified-top-card__company-name a',
        '.topcard__org-name-link',
        '[class*="company-name"] a',
      ],
    },
    'shine.com': {
      name: 'Shine',
      applySelectors: ['[class*="apply"]', 'button[id*="apply"]', 'a[id*="apply"]'],
      titleSelectors: ['h1[class*="jobtitle"]', 'h1[class*="job-title"]', '[class*="job-title"]', 'h1'],
      companySelectors: ['[class*="company-name"]', 'a[class*="company"]'],
    },
    'foundit.in': {
      name: 'Foundit',
      applySelectors: ['[class*="apply"]', 'button[class*="apply"]', 'a[class*="apply"]'],
      titleSelectors: ['h1[class*="title"]', '[class*="designTitle"]', 'h1'],
      companySelectors: ['[class*="company"]', '[class*="orgName"]'],
    },
    'instahyre.com': {
      name: 'Instahyre',
      applySelectors: ['button[class*="apply"]', 'a[class*="apply"]', '[class*="apply-btn"]'],
      titleSelectors: ['h1[class*="title"]', '[class*="job-title"]', 'h1'],
      companySelectors: ['[class*="company"]', '[class*="org-name"]'],
    },
    'timesjobs.com': {
      name: 'TimesJobs',
      applySelectors: ['[class*="apply"]', 'a[id*="apply"]'],
      titleSelectors: ['h1[class*="job"]', '[class*="jd-header"]', 'h1'],
      companySelectors: ['[class*="company"]', 'label[title]'],
    },
    'glassdoor.com': {
      name: 'Glassdoor',
      applySelectors: ['[data-test="apply-btn"]', 'button[class*="apply"]', '[class*="applyButton"]'],
      titleSelectors: ['[data-test="job-title"]', 'h1[class*="title"]', 'h1'],
      companySelectors: ['[data-test="employer-name"]', '[class*="employer-name"]', 'h4'],
    },
    'wellfound.com': {
      name: 'Wellfound',
      applySelectors: ['button[class*="apply"]', '[data-test*="apply"]', 'a[class*="apply"]'],
      titleSelectors: ['h1[class*="role"]', 'h2[class*="role"]', 'h1'],
      companySelectors: ['[class*="startup-name"]', 'h2', '[class*="company"]'],
    },
    'internshala.com': {
      name: 'Internshala',
      applySelectors: ['#apply_now_btn', 'button[class*="apply"]', 'a[class*="apply"]'],
      titleSelectors: ['h1.profile', '.profile', 'h1'],
      companySelectors: ['.company-name a', '.company_name', '[class*="company"]'],
    },
    'hirist.tech': {
      name: 'Hirist',
      applySelectors: ['button[class*="apply"]', '[class*="apply"]'],
      titleSelectors: ['h1', '[class*="title"]'],
      companySelectors: ['[class*="company"]'],
    },
    'iimjobs.com': {
      name: 'IIMJobs',
      applySelectors: ['[class*="apply"]', 'button[id*="apply"]'],
      titleSelectors: ['h1[class*="title"]', '.job-heading', 'h1'],
      companySelectors: ['[class*="company"]', '.company-name'],
    },
  };

  // ─── Helpers ──────────────────────────────────────────────────────────────
  function getPortalConfig() {
    const host = window.location.hostname;
    for (const [domain, cfg] of Object.entries(PORTALS)) {
      if (host.includes(domain)) return cfg;
    }
    return null;
  }

  function extractText(selectors) {
    for (const sel of selectors) {
      try {
        const el = document.querySelector(sel);
        if (el) {
          const t = (el.textContent || el.innerText || '').trim().replace(/\s+/g, ' ');
          if (t) return t;
        }
      } catch (_) {}
    }
    return '';
  }

  // Does this element look like an apply button?
  function isApplyButton(el, cfg) {
    // 1. selector match
    for (const sel of cfg.applySelectors) {
      try { if (el.matches(sel)) return true; } catch (_) {}
    }
    // 2. text match (exact)
    const txt = (el.textContent || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const applyTexts = ['apply', 'apply now', 'apply online', 'easy apply', 'apply for this job', 'apply to job', 'apply to this job'];
    return applyTexts.includes(txt);
  }

  function cleanText(t) {
    return t.replace(/\s*[|–\-—]\s*.*/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);
  }

  // ─── Toast notification ───────────────────────────────────────────────────
  function showToast(company, role) {
    const id = 'jt-toast-overlay';
    const existing = document.getElementById(id);
    if (existing) existing.remove();

    const el = document.createElement('div');
    el.id = id;
    el.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px">
        <div style="background:#0D5F4F;border-radius:8px;width:28px;height:28px;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:14px">✓</div>
        <div>
          <div style="font-weight:600;font-size:13px;line-height:1.3">${escHtml(role)}</div>
          <div style="font-size:12px;opacity:0.85;margin-top:1px">${escHtml(company)} · logged</div>
        </div>
      </div>
    `;
    Object.assign(el.style, {
      position: 'fixed', bottom: '28px', right: '28px',
      zIndex: '2147483647', background: '#117A65', color: '#fff',
      padding: '12px 16px', borderRadius: '14px',
      fontFamily: 'system-ui,-apple-system,BlinkMacSystemFont,sans-serif',
      boxShadow: '0 6px 24px rgba(0,0,0,0.22)',
      opacity: '0', transition: 'opacity 0.25s ease',
      maxWidth: '300px', lineHeight: '1',
    });
    document.body.appendChild(el);
    requestAnimationFrame(() => { el.style.opacity = '1'; });
    setTimeout(() => { el.style.opacity = '0'; }, 3000);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 3400);
  }

  function escHtml(s) {
    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  // ─── Storage ──────────────────────────────────────────────────────────────
  function saveApplication({ company, role, portal, url }) {
    chrome.storage.local.get(['jobApplications'], (data) => {
      if (chrome.runtime.lastError) return;
      const apps = data.jobApplications || [];
      const today = new Date().toISOString().slice(0, 10);

      // De-duplicate: same company + role applied today
      const exists = apps.some(a =>
        a.company.toLowerCase() === company.toLowerCase() &&
        a.role.toLowerCase() === role.toLowerCase() &&
        a.appliedDate === today
      );
      if (exists) return;

      const newApp = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        company, role, portal,
        appliedDate: today,
        status: 'Applied',
        interviewDate: '',
        notes: '',
        url: (url || '').slice(0, 500),
      };

      apps.unshift(newApp);
      chrome.storage.local.set({ jobApplications: apps }, () => {
        if (!chrome.runtime.lastError) showToast(company, role);
      });
    });
  }

  // ─── Main listener ────────────────────────────────────────────────────────
  const portalCfg = getPortalConfig();
  if (!portalCfg) return;

  let debounce = false;
  document.addEventListener('click', (e) => {
    const el = e.target.closest('button, a, [role="button"]');
    if (!el) return;
    if (!isApplyButton(el, portalCfg)) return;
    if (debounce) return;

    debounce = true;
    setTimeout(() => { debounce = false; }, 3000);

    // Small delay: let any modal/page update settle before we read DOM
    setTimeout(() => {
      const company = cleanText(extractText(portalCfg.companySelectors)) || 'Unknown Company';
      const role    = cleanText(extractText(portalCfg.titleSelectors))    || 'Unknown Role';
      saveApplication({ company, role, portal: portalCfg.name, url: window.location.href });
    }, 700);
  }, true);

})();
