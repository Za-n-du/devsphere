/* Admin dashboard. The database checks that the visitor is an admin; this page only sends others away. */
const $ = (id) => document.getElementById(id), view = $('view');
const KINDS = { web: 'Websites', mobile: 'Mobile apps', store: 'Online stores', design: 'Design', qa: 'Testing' };
const STATUS = { pending: 'Waiting', approved: 'Active', off: 'Turned off', declined: 'Declined' };
const TITLES = { overview: 'Overview', applications: 'Applications', developers: 'Developers', messages: 'Messages', projects: 'Projects', notifications: 'Notifications' };
let me, data, last = '', seen = 0, freshSince = 0, who = 'all', find = '', mail = 'new', opened = new Set();

const when = (t) => (t ? new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Never');
const say = (text, bad) => { $('note').textContent = text; $('note').className = 'note' + (bad ? ' bad' : ''); $('note').hidden = !text; };
const explain = (e) => (e.status ? e.message : 'No connection to the server. Try again in a moment.');
const mailto = (email, subject) => 'mailto:' + encodeURIComponent(email).replace('%40', '@') + (subject ? '?subject=' + encodeURIComponent(subject) : '');
/* a local number such as 077... needs the country code for WhatsApp */
const whatsapp = (phone) => { const d = phone.replace(/\D/g, ''); return 'https://wa.me/' + (/^0\d{9}$/.test(d) ? '94' + d.slice(1) : d.replace(/^00/, '')); };
const count = (n, one, many) => n + ' ' + (n === 1 ? one : many);

async function load() {
  const [people, contacts, messages, projects] = await Promise.all([api.everyone(), api.contacts(), api.messages(), api.projects()]);
  const by = new Map(contacts.map((c) => [c.id, c])); people.forEach((p) => Object.assign(p, { email: '', phone: '' }, by.get(p.id)));
  data = { people, messages, projects };
  const now = JSON.stringify(data), changed = now !== last; last = now; return changed;
}
const pending = () => data.people.filter((p) => p.status === 'pending' && p.id !== me.id), unread = () => data.messages.filter((m) => !m.done), name = (id) => (data.people.find((p) => p.id === id) || { name: 'A developer' }).name;
const alerts = () => [
  ...data.messages.map((m) => ({ at: m.created_at, to: 'messages', title: 'Message from ' + m.name, text: m.subject })),
  ...data.people.filter((p) => p.id !== me.id).map((p) => ({ at: p.created_at, to: p.status === 'pending' ? 'applications' : 'developers', title: p.name + ' joined as a developer', text: STATUS[p.status] })),
  ...data.projects.filter((p) => p.owner !== me.id).map((p) => ({ at: p.created_at, to: 'projects', title: name(p.owner) + ' added a project', text: p.title }))
].map((a) => ({ ...a, time: Date.parse(a.at) })).sort((a, b) => b.time - a.time).slice(0, 100);

/* run an action with its button locked, then reload */
const act = (label, title, work, className = 'small') => make('button', { type: 'button', className, 'aria-label': label + ': ' + title, onclick: async (e) => {
  const b = e.currentTarget; b.disabled = true; say('');
  try { const text = await work(); await load(); draw(); say(text); } catch (err) { b.disabled = false; say(explain(err), true); }
} }, label);
/* the first press asks, the second deletes */
function deleter(title, work) {
  const b = act('Delete', title, work), go = b.onclick; let sure = false;
  const reset = () => { sure = false; b.textContent = 'Delete'; b.setAttribute('aria-label', 'Delete: ' + title); };
  b.onclick = (e) => { if (sure) return go(e); sure = true; b.textContent = 'Really delete?'; b.setAttribute('aria-label', 'Really delete ' + title + '?'); setTimeout(reset, 4000); };
  return b;
}
const status = (p, label, value, done, main) => act(label, p.name, async () => { await api.setStatus(p.id, value); return p.name + done; }, 'small' + (main ? ' go' : ''));
const approve = (p, label = 'Approve') => status(p, label, 'approved', ' is now active and visible on the website.', true);
const fact = (term, value, full) => make('div', { className: full ? 'full' : '' }, make('dt', {}, term), make('dd', { className: 'keep' }, value || 'Not given'));
const items = (list, draw1, none) => (list.length ? make('ul', { className: 'items' }, list.map(draw1)) : make('p', { className: 'empty' }, none));

function person(p, whole) {
  const own = p.id === me.id, work = data.projects.filter((x) => x.owner === p.id);
  const contact = [fact('Email', p.email && make('a', { href: mailto(p.email) }, p.email)), fact('Phone', p.phone && make('a', { href: 'tel:' + p.phone.replace(/[^\d+]/g, '') }, p.phone))];
  const rest = [fact('Location', p.location), fact('Joined', when(p.created_at)), fact('Last sign-in', when(p.last_sign_in_at)), fact('Type of work', p.kinds.map((k) => KINDS[k]).join(', ')),
    fact('Skills', p.skills.join(', '), true), fact('About', p.bio, true), fact('Projects', work.map((w) => w.title).join(', ') || 'None yet', true)];
  const more = make('details', { open: opened.has(p.id), ontoggle: (e) => { e.target.open ? opened.add(p.id) : opened.delete(p.id); } }, make('summary', {}, 'All details'), make('dl', { className: 'facts' }, rest));
  return make('li', {}, make('div', { className: 'who' }, portrait(p, 'thumb'), make('div', { className: 'grow' }, make('h3', {}, p.name + (own ? ' (you)' : '')), make('p', { className: 'soft' }, p.role || 'No role yet')), make('span', { className: 'badge ' + p.status }, STATUS[p.status])),
    make('dl', { className: 'facts' }, contact, whole && rest), !whole && more,
    make('div', { className: 'acts' }, !own && p.status !== 'approved' && approve(p, p.status === 'off' ? 'Turn on' : 'Approve'), !own && p.status === 'pending' && status(p, 'Decline', 'declined', ' was declined. You can still approve them later under Developers.'),
      !own && p.status === 'approved' && status(p, 'Turn off', 'off', ' is turned off and hidden from the website.'),
      p.phone && !own && make('a', { className: 'small', href: whatsapp(p.phone), target: '_blank', rel: 'noopener', 'aria-label': 'WhatsApp ' + p.name }, 'WhatsApp'), make('a', { className: 'small', href: 'profile.html?id=' + p.id, 'aria-label': 'View profile of ' + p.name }, 'View profile')));
}
const message = (m) => make('li', {}, make('div', { className: 'who' }, make('div', { className: 'grow' }, make('h3', {}, m.name), make('p', { className: 'soft' }, m.subject + ', ' + when(m.created_at))), make('span', { className: 'badge' + (m.done ? '' : ' new') }, m.done ? 'Done' : 'New')),
  make('p', { className: 'keep body' }, m.body),
  make('div', { className: 'acts' }, make('a', { className: 'small go', href: mailto(m.email, 'Re: ' + m.subject), 'aria-label': 'Reply to ' + m.name }, 'Reply by email'),
    act(m.done ? 'Mark as new' : 'Mark as done', m.name, async () => { await api.markMessage(m.id, !m.done); return m.done ? 'Marked as new.' : 'Marked as done.'; }), deleter('message from ' + m.name, async () => { await api.removeMessage(m.id); return 'Message deleted.'; })));
const chips = (options, now, pick) => Object.entries(options).map(([k, v]) => make('button', { type: 'button', className: 'choice chip', 'aria-pressed': String(k === now), onclick: () => { pick(k); draw(); } }, v));
const part = (title, link, label, body) => make('section', { className: 'part' }, make('div', { className: 'head' }, make('h2', {}, title), make('a', { href: '#' + link }, label)), body);

const VIEWS = {
  overview() {
    const wait = pending(), fresh = unread(), stat = (n, label, to, due) => make('a', { href: '#' + to, className: due && n ? 'due' : '' }, make('b', {}, String(n)), label);
    return [make('div', { className: 'stats' }, stat(data.people.length, 'Developers in total', 'developers'), stat(data.people.filter((p) => p.approved).length, 'Active developers', 'developers'), stat(wait.length, 'Applications waiting', 'applications', true), stat(fresh.length, 'New messages', 'messages', true)),
      part('Applications waiting', 'applications', 'All applications', items(wait.slice(0, 3), (p) => person(p), 'No applications are waiting.')), part('New messages', 'messages', 'All messages', items(fresh.slice(0, 3), message, 'No new messages.'))];
  },
  applications: () => [items(pending(), (p) => person(p, true), 'No applications are waiting. New developers who create an account appear here.')],
  developers() {
    const n = (s) => data.people.filter((p) => p.status === s).length, box = make('div'), search = make('input', { type: 'search', value: find, placeholder: 'Search name, email, phone or skill', 'aria-label': 'Search developers' });
    const fill = () => { const q = find.trim().toLowerCase(); box.replaceChildren(items(data.people.filter((p) => (who === 'all' || p.status === who) && [p.name, p.email, p.phone, p.role, p.location, ...p.skills].join(' ').toLowerCase().includes(q)), (p) => person(p), 'No developers match.')); };
    search.oninput = () => { find = search.value; fill(); }; fill();
    return [make('div', { className: 'tools' }, chips({ all: 'All ' + data.people.length, approved: 'Active ' + n('approved'), pending: 'Waiting ' + n('pending'), off: 'Turned off ' + n('off'), declined: 'Declined ' + n('declined') }, who, (k) => { who = k; }), search), box];
  },
  messages() {
    const fresh = unread().length, list = data.messages.filter((m) => mail === 'all' || m.done === (mail === 'done'));
    return [make('div', { className: 'tools' }, chips({ new: 'New ' + fresh, done: 'Done ' + (data.messages.length - fresh), all: 'All ' + data.messages.length }, mail, (k) => { mail = k; })), items(list, message, mail === 'new' ? 'No new messages.' : 'No messages here.')];
  },
  projects: () => [items(data.projects, (p) => make('li', {}, make('div', { className: 'who' }, p.image ? make('img', { className: 'shot-s', src: api.picture(p.image), alt: '', loading: 'lazy' }) : make('span', { className: 'shot-s' }), make('div', { className: 'grow' }, make('h3', {}, p.title), make('p', { className: 'soft' }, 'By ' + name(p.owner) + ', ' + when(p.created_at)))),
    p.summary && make('p', { className: 'keep body' }, p.summary), make('div', { className: 'acts' }, /^https?:\/\//i.test(p.link || '') && make('a', { className: 'small', href: p.link, target: '_blank', rel: 'noopener', 'aria-label': 'Open ' + p.title }, 'Open'), deleter(p.title, async () => { await api.removeProject(p.id); if (p.owner === me.id) await api.removeFile(p.image); return 'Project deleted.'; }))), 'No developer has added a project yet.')],
  notifications: () => [items(alerts(), (a) => make('li', { className: 'tight' }, make('a', { className: 'alert', href: '#' + a.to }, make('div', { className: 'grow' }, make('h3', {}, a.title), make('p', { className: 'soft' }, a.text + ', ' + when(a.at))), a.time > freshSince && make('span', { className: 'badge new' }, 'New'))), 'No notifications yet. New messages, developers and projects appear here.')]
};
const page = () => (TITLES[location.hash.slice(1)] ? location.hash.slice(1) : 'overview');
function counts() {
  const all = { applications: pending().length, messages: unread().length, notifications: alerts().filter((a) => a.time > seen).length };
  document.querySelectorAll('[data-count]').forEach((e) => { const n = all[e.dataset.count] || 0; e.hidden = !n; e.textContent = n > 99 ? '99+' : n; });
  document.querySelector('.bell').setAttribute('aria-label', all.notifications ? count(all.notifications, 'new notification', 'new notifications') : 'Notifications');
  document.title = (all.notifications ? '(' + all.notifications + ') ' : '') + TITLES[page()] + ' | DevSphere admin';
}
function draw() {
  const now = page();
  if (now === 'notifications') { const top = alerts()[0]; if (top && top.time > seen) { seen = top.time; api.saveDetails(me.id, { seen_at: top.at }).catch(() => {}); } }
  document.querySelectorAll('aside nav a, .bell').forEach((a) => (a.hash === '#' + now ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  $('title').textContent = TITLES[now]; view.replaceChildren(...VIEWS[now]().filter(Boolean)); counts();
}
window.addEventListener('hashchange', () => { if (!data) return; say(''); freshSince = seen; draw(); scrollTo(0, 0); $('title').focus({ preventScroll: true }); });
/* look for news every half minute while the page is open */
async function poll() {
  if (document.hidden || !data) return;
  const before = Math.max(0, ...alerts().map((a) => a.time)), typing = document.activeElement && document.activeElement.type === 'search';
  try { if (await load()) { const news = alerts().filter((a) => a.time > before); typing ? counts() : draw(); if (news.length) say(news.length === 1 ? 'New: ' + news[0].title : count(news.length, '', 'new notifications')); } } catch (e) { if (!api.user) location.replace('account.html'); }
}
setInterval(poll, 30000); document.addEventListener('visibilitychange', poll);
$('sign-out').onclick = async () => { await api.signOut(); location.replace('account.html'); };
(async () => {
  if (!api.ready || !api.user) { location.replace('account.html'); return; }
  try {
    me = await api.developer(api.user.id);
    if (!me || !me.is_admin) { location.replace('account.html'); return; }
    const [mine] = await Promise.all([api.details(me.id), load()]); seen = freshSince = Date.parse(mine.seen_at);
    $('wait').hidden = true; $('shell').hidden = false; draw();
  } catch (e) { if (!api.user) { location.replace('account.html'); return; } $('wait').replaceChildren(explain(e) + ' ', make('button', { type: 'button', className: 'small', onclick: () => location.reload() }, 'Try again')); }
})();
