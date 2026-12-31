/* profile.html shows the owner; profile.html?id=... shows a developer from the database. */
(async () => {
  const id = new URLSearchParams(location.search).get('id'), root = document.documentElement, $ = (n) => document.getElementById(n);
  if (!id) return;
  try {
    const p = api.ready && /^[0-9a-f-]{36}$/i.test(id) ? await api.developer(id) : null;
    if (!p) throw new Error('not found');
    const first = (p.name.split(/\s+/).find((w) => !w.includes(".") && w.length > 1) || p.name), work = await api.projects(id);
    document.title = p.name + ' | DevSphere';
    $('p-photo').replaceWith(portrait(p, 'big-face')); $('p-name').textContent = p.name; $('p-role').textContent = p.role; $('p-place').textContent = p.location;
    $('p-about').textContent = p.bio || first + ' has not written an introduction yet.'; $('p-about').classList.add('keep');
    $('p-skills').replaceWith(make('ul', { className: 'tags' }, p.skills.map((s) => make('li', {}, s)))); if (!p.skills.length) $('p-skills-box').hidden = true;
    $('p-work').replaceChildren(...work.map((w) => projectCard(w))); if (!work.length) $('p-work-box').hidden = true;
    $('p-hire').textContent = 'Hire ' + first; document.querySelector('form[data-mail]').dataset.mail = 'Quote request for ' + p.name; window.requestDetails = () => ({ Developer: p.name });
  } catch (e) {
    document.querySelector('[data-profile]').replaceChildren(make('div', { className: 'missing' }, make('h1', {}, 'This profile is not available'), make('p', {}, 'It may be waiting for approval, or the link may be wrong.'), make('a', { className: 'button', href: 'agents.html' }, 'See all developers')));
  }
  root.classList.remove('loading');
})();
