/* Developer Agents page: approved developers from the database, and a filter by type of work. */
const filters = document.querySelectorAll('[data-filter]'), none = document.getElementById('no-agents');
let kind = 'all';
function filter() {
  let shown = 0;
  filters.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === kind)));
  document.querySelectorAll('[data-kinds]').forEach((row) => { row.hidden = kind !== 'all' && !row.dataset.kinds.split(' ').includes(kind); if (!row.hidden) shown++; });
  none.hidden = shown > 0;
}
filters.forEach((button) => button.addEventListener('click', () => { kind = button.dataset.filter; filter(); }));
document.getElementById('join').hidden = !api.ready;
if (api.ready) api.team().then((people) => {
  const list = document.getElementById('agent-list');
  /* once the owner has an account, it takes the place of the built-in entry */
  if (people.some((p) => p.is_admin)) list.querySelector('[data-builtin]').remove();
  list.append(...people.sort((a, b) => b.is_admin - a.is_admin).map((p) => { const row = make('article', { className: 'agent' }, portrait(p, 'face'),
    make('div', { className: 'who' }, make('h2', {}, p.name), make('p', { className: 'soft' }, p.role)), make('p', { className: 'what' }, p.skills.slice(0, 6).join(', ')),
    make('a', { className: 'button', href: 'profile.html?id=' + p.id, 'aria-label': 'View profile of ' + p.name }, 'View profile')); row.dataset.kinds = p.kinds.join(' '); return row; }));
  filter();
}).catch((e) => console.warn('Developers did not load:', e.message));
