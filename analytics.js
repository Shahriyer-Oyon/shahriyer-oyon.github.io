/* Optional analytics: no Google script or analytics storage before opt-in. */
(() => {
  'use strict';
  const ID = 'G-GVKN5PPX6F';
  if (!/^G-[A-Z0-9]+$/.test(ID) || location.hostname !== 'shahriyer-oyon.github.io') return;
  const KEY = 'oyon-analytics-consent-v1';
  const MAX_AGE = 180 * 24 * 60 * 60 * 1000;
  let active = false;
  let observer;
  const seen = new Set();
  const projects = new Set(['swarm','rtl','cmos','meta','neuro','steps']);
  const sections = ['about','research','results','education','experience','leadership','expertise','recognition','contact'];
  function readChoice() {
    try {
      const c = JSON.parse(localStorage.getItem(KEY));
      if (c && (c.choice === 'granted' || c.choice === 'denied') && Date.now() - c.date < MAX_AGE) return c.choice;
    } catch (_) {}
    return null;
  }
  function saveChoice(choice) {
    try { localStorage.setItem(KEY, JSON.stringify({choice,date:Date.now()})); } catch (_) {}
  }
  function event(name, params = {}) {
    if (active && typeof window.gtag === 'function') window.gtag('event', name, params);
  }
  function clearCookies() {
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.split('=')[0].trim();
      if (!/^_ga(?:_|$)/.test(name)) continue;
      for (const domain of ['', location.hostname, '.' + location.hostname]) {
        document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax; Secure' + (domain ? '; Domain=' + domain : '');
      }
    }
  }
  function activate() {
    if (active) return;
    active = true;
    window['ga-disable-' + ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ window.dataLayer.push(arguments); };
    const gtag = window.gtag;
    gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    gtag('js', new Date());
    let referrer = '';
    try { if (document.referrer) referrer = new URL(document.referrer).origin + '/'; } catch (_) {}
    gtag('config', ID, {
      allow_google_signals:false, allow_ad_personalization_signals:false,
      page_location:location.origin + location.pathname,
      page_referrer:referrer, cookie_expires:15552000, cookie_update:false,
      cookie_domain:location.hostname
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID);
    document.head.append(script);
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const name = entry.target.closest('section[id]')?.id;
          if (!name || seen.has(name)) continue;
          seen.add(name);
          observer.unobserve(entry.target);
          event('section_view',{section_id:name});
        }
      }, {threshold:0.25});
      for (const id of sections) {
        const section = document.getElementById(id);
        const heading = section?.querySelector('h2, h3');
        if (heading) observer.observe(heading);
      }
    }
    const dialog = document.getElementById('project-dialog');
    if (dialog?.open) {
      const title = dialog.querySelector('#modal-heading')?.textContent;
      const match = [...document.querySelectorAll('[data-project]')].find(b => b.closest('.project')?.querySelector('h3')?.textContent === title);
      if (match && projects.has(match.dataset.project)) event('research_project_open',{project_id:match.dataset.project});
    }
  }
  function choose(choice) {
    saveChoice(choice);
    panel.hidden = true;
    settings.setAttribute('aria-expanded','false');
    if (panel.contains(document.activeElement)) settings.focus({preventScroll:true});
    if (choice === 'granted') { activate(); return; }
    window['ga-disable-' + ID] = true;
    if (observer) observer.disconnect();
    clearCookies();
    if (active) {
      active = false;
      // Reload without loading Google again. The disabled flag blocks new hits immediately.
      location.reload();
    }
  }
  const settings = document.getElementById('analytics-settings');
  const panel = document.getElementById('analytics-consent');
  if (!settings || !panel) return;
  settings.hidden = false;
  settings.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    settings.setAttribute('aria-expanded', String(!panel.hidden));
    if (!panel.hidden) panel.querySelector('button').focus();
  });
  document.getElementById('analytics-accept').addEventListener('click', () => choose('granted'));
  document.getElementById('analytics-reject').addEventListener('click', () => choose('denied'));
  document.addEventListener('click', e => {
    if (!active || !(e.target instanceof Element)) return;
    // The existing data-open controls forward to data-project; count the latter only.
    const project = e.target.closest('[data-project]');
    if (project && projects.has(project.dataset.project)) {
      event('research_project_open',{project_id:project.dataset.project}); return;
    }
    const filter = e.target.closest('[data-filter]');
    if (filter && ['all','robotics','vlsi','ai'].includes(filter.dataset.filter)) {
      event('research_filter',{filter_id:filter.dataset.filter}); return;
    }
    const anchor = e.target.closest('a[href]');
    if (!anchor) return;
    const url = new URL(anchor.href, location.href);
    if (url.protocol === 'mailto:' || url.protocol === 'tel:') {
      event('contact_click',{contact_type:url.protocol === 'mailto:' ? 'email' : 'phone'}); return;
    }
    if (!['https:','http:'].includes(url.protocol)) return;
    if (url.origin === location.origin && ['/Oyon_CV.pdf','/alu-results.csv'].includes(url.pathname)) {
      const file = url.pathname.substring(1);
      event('file_download',{file_name:file,file_extension:file.split('.').pop(),file_type:file === 'Oyon_CV.pdf' ? 'research_cv' : 'research_results'});
    } else if (url.origin !== location.origin) {
      event('outbound_click',{destination_domain:url.hostname});
    }
  }, true);
  window.addEventListener('storage', e => {
    if (e.key === KEY && readChoice() !== 'granted' && active) {
      window['ga-disable-' + ID] = true;
      active = false;
      observer?.disconnect();
      clearCookies();
      location.reload();
    }
  });
  const choice = readChoice();
  if (choice === 'granted') activate();
  else if (choice === 'denied') { window['ga-disable-' + ID] = true; clearCookies(); }
  else { clearCookies(); panel.hidden = false; settings.setAttribute('aria-expanded','true'); }
})();