const sections = ['hero', 'works', 'statement', 'bio', 'contact'].map(id => document.getElementById(id));
const links = Array.from(document.querySelectorAll('[data-link]'));
const scrollbar = document.getElementById('scrollbar');
let pageUpdateQueued = false;
function onScroll() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  scrollbar.style.width = `${Math.min(1, y / Math.max(1, max)) * 100}%`;
  let active = sections[0].id;
  const probe = y + window.innerHeight * 0.34;
  for (const section of sections) if (section.offsetTop <= probe) active = section.id;
  document.body.dataset.activeSection = active;
  links.forEach(link => {
    const selected = link.dataset.link === active;
    link.classList.toggle('active', selected);
    if (selected) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function requestPageUpdate() {
  if (pageUpdateQueued) return;
  pageUpdateQueued = true;
  requestAnimationFrame(() => { pageUpdateQueued = false; onScroll(); });
}
window.addEventListener('scroll', requestPageUpdate, { passive: true });
window.addEventListener('resize', requestPageUpdate);
for (const event of ['load', 'pageshow', 'hashchange']) {
  window.addEventListener(event, () => { requestPageUpdate(); updateTunnel(); });
}

function tick() {
  const time = new Date().toLocaleTimeString('en-GB', { hour12: false, timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit' });
  document.getElementById('clock').textContent = `${ui('clock.city')} · ${time} KST`;
}
const langToggle = document.getElementById('lang-toggle');
function applyLanguage() {
  document.documentElement.dataset.lang = currentLang;
  document.documentElement.lang = currentLang;
  try { localStorage.setItem('jaehong-lang', currentLang); } catch { /* Private storage may be unavailable. */ }
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const value = ui(el.dataset.i18n);
    if (el.dataset.i18nHtml === 'true') el.innerHTML = value;
    else el.textContent = value;
  });
  document.querySelectorAll('[data-lang-choice]').forEach(el => el.classList.toggle('active', el.dataset.langChoice === currentLang));
  document.querySelectorAll('.tunnel-frame').forEach(frame => { frame.dataset.enterLabel = ui('works.clickEnter'); });
  langToggle.setAttribute('aria-label', ui('aria.language'));
  if (works.length) {
    const index = Math.max(0, currentRoom);
    setApproachLabel('now', works[index].idx);
    syncWorkNavigationLabels(index);
  }
  syncPlayerLanguage();
  tick();
  updateTunnel();
  requestPageUpdate();
}
langToggle.addEventListener('click', () => {
  currentLang = currentLang === 'en' ? 'ko' : 'en';
  applyLanguage();
});
applyLanguage();
onScroll();
setInterval(tick, 30000);
