/* Customize page: choose work and skills, and see which developer fits. */
const JOBS = {
  web: ['Website', 'website', ['Next.js', 'React', 'WordPress', 'Elementor', 'Tailwind CSS']],
  store: ['Online store', 'online store', ['Shopify', 'WooCommerce', 'Liquid', 'Payment setup']],
  app: ['Mobile app', 'mobile app', ['Flutter', 'Dart', 'React Native', 'Swift', 'Firebase']],
  system: ['Web application', 'web application', ['TypeScript', 'React', 'Node.js', 'PostgreSQL']],
  design: ['UI design', 'UI design', ['Figma', 'Prototyping', 'Design systems']],
  qa: ['Testing and QA', 'QA', ['Manual testing', 'Bug tracking', 'Automated tests']],
  data: ['Database', 'database', ['MySQL', 'Firebase', 'PostgreSQL']],
  support: ['IT support', 'IT support', ['Troubleshooting', 'Maintenance']]
};
/* the owner is built in; approved developers join from the database */
const TEAM = [{ name: 'W.A. Sandaru Lakshitha', href: 'profile.html', skills: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'WordPress', 'Elementor', 'Flutter', 'Dart', 'Firebase', 'MySQL', 'Manual testing', 'Bug tracking', 'Troubleshooting', 'Maintenance'] }];
const $ = (id) => document.getElementById(id);
const state = { jobs: ['web', 'app'], skills: ['Next.js', 'React', 'Flutter', 'Dart'], level: 'Mid-level', time: 'One project' };

function toggleJob(id) {
  const list = JOBS[id][2];
  if (state.jobs.includes(id)) {
    state.jobs = state.jobs.filter((j) => j !== id);
    const kept = new Set(state.jobs.flatMap((j) => JOBS[j][2]));
    state.skills = state.skills.filter((k) => !list.includes(k) || kept.has(k));
  } else {
    state.jobs = Object.keys(JOBS).filter((j) => j === id || state.jobs.includes(j));
    state.skills = [...new Set([...state.skills, ...list.slice(0, 2)])];
  }
}
function toggleSkill(k) {
  state.skills = state.skills.includes(k) ? state.skills.filter((x) => x !== k) : [...state.skills, k];
}
/* data-key lets the keyboard focus stay on the same button after a redraw */
function button(label, className, key, onClick, pressed) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = className; b.textContent = label; b.dataset.key = key;
  if (pressed !== undefined) b.setAttribute('aria-pressed', String(pressed));
  b.addEventListener('click', () => { onClick(); render(); });
  return b;
}
const chip = (label, key, on, onClick) => button(label, 'choice chip', key, onClick, on);

function render() {
  const focus = document.activeElement && document.activeElement.dataset.key;
  const { jobs, skills, level, time } = state;
  $('jobs').replaceChildren(...Object.keys(JOBS).map((id) => chip(JOBS[id][0], 'job ' + id, jobs.includes(id), () => toggleJob(id))));
  $('levels').replaceChildren(...['Junior', 'Mid-level', 'Senior'].map((v) => chip(v, 'level ' + v, level === v, () => { state.level = v; })));
  $('times').replaceChildren(...['One project', 'Part time', 'Full time'].map((v) => chip(v, 'time ' + v, time === v, () => { state.time = v; })));
  $('no-work').hidden = jobs.length > 0;
  $('skill-groups').replaceChildren(...jobs.map((id) => {
    const group = document.createElement('div'), title = document.createElement('h3'), row = document.createElement('div');
    title.className = 'skill-title'; title.textContent = JOBS[id][0]; row.className = 'skill-row';
    row.append(...JOBS[id][2].map((k) => chip(k, 'skill ' + id + k, skills.includes(k), () => toggleSkill(k))));
    group.append(title, row);
    return group;
  }));

  const names = jobs.map((j) => JOBS[j][1]);
  const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
  const n = skills.length, score = (d) => skills.filter((k) => d.skills.some((s) => s.toLowerCase() === k.toLowerCase())).length;
  const best = TEAM.reduce((a, b) => (score(b) > score(a) ? b : a)), hit = score(best), fits = n > 0 && hit / n >= 0.5;
  $('role').textContent = list ? list[0].toUpperCase() + list.slice(1) + ' developer' : 'Choose some work to begin';
  $('terms').textContent = level + ', ' + time.toLowerCase();
  $('skill-count').textContent = n === 1 ? '1 skill' : n + ' skills';
  $('picked').replaceChildren(...skills.map((k) => {
    const b = button(k + ' ×', 'tag', 'picked ' + k, () => toggleSkill(k));
    b.setAttribute('aria-label', 'Remove ' + k);
    return b;
  }));
  $('match').hidden = !fits; $('no-match').hidden = fits;
  $('match-name').textContent = best.name; $('match-link').href = best.href; if (best.face !== shown) $('match-face').replaceChildren(shown = best.face);
  $('match-text').textContent = hit === n ? 'Covers every skill you chose' : 'Covers ' + hit + ' of your ' + n + ' skills';
  $('no-match').textContent = n ? 'Nobody on our team page covers this mix yet. Send it and we will look for someone who does.' : 'Add a few skills to see who fits.';
  if (focus) { const again = [...document.querySelectorAll('[data-key]')].find((b) => b.dataset.key === focus); if (again) again.focus(); }
}
$('add-skill').addEventListener('submit', (e) => {
  e.preventDefault();
  const box = e.currentTarget.elements.other, v = box.value.trim();
  if (v && !state.skills.some((k) => k.toLowerCase() === v.toLowerCase())) { toggleSkill(v); render(); }
  box.value = '';
});
/* forms.js adds this to the email */
window.requestDetails = () => ({ Developer: $('role').textContent, Skills: state.skills.join(', '), Experience: state.level, Time: state.time });
TEAM[0].face = $('match-face').firstElementChild; let shown = TEAM[0].face;
render();
if (api.ready) api.team().then((people) => {
  if (people.some((p) => p.is_admin)) TEAM.shift();
  TEAM.push(...people.map((p) => ({ name: p.name, href: 'profile.html?id=' + p.id, skills: p.skills, face: portrait(p, 'match-photo') })));
  render();
}).catch((e) => console.warn('Developers did not load:', e.message));
