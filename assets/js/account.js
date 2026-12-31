/* Developer account page: sign in, edit a profile, add projects. An admin also approves developers. */
const $ = (id) => document.getElementById(id), KINDS = { web: 'Websites', mobile: 'Mobile apps', store: 'Online stores', design: 'Design', qa: 'Testing' };
const list = (text) => text.split(',').map((s) => s.trim()).filter((s, i, all) => s && all.findIndex((x) => x.toLowerCase() === s.toLowerCase()) === i);
let me = null, editing = null;
const show = (id) => ['no-setup', 'enter', 'new-password', 'dashboard'].forEach((x) => { $(x).hidden = x !== id; });
const say = (el, text, bad) => { el.textContent = text; el.className = 'note' + (bad ? ' bad' : ''); el.hidden = !text; };
const WORDS = { invalid_credentials: 'The email or password is not right.', user_already_exists: 'This email already has an account. Sign in instead.', email_not_confirmed: 'Confirm your email first. We sent you a link.', email_address_not_authorized: 'Emails are not set up yet. Contact DevSphere for help.', over_email_send_rate_limit: 'Too many emails were sent. Try again in an hour.', weak_password: 'Choose a stronger password.' };
const explain = (e) => WORDS[e.code] || (e.status ? e.message : 'No connection to the server. Try again in a moment.');
/* run a form's work with its button locked, and show what went wrong */
function wire(form, work) {
  const note = form.querySelector('.note'), button = form.querySelector('[type=submit]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (button.disabled) return;
    button.disabled = true; say(note, '');
    try { const text = await work(form.elements); if (text) say(note, text); } catch (err) { say(note, explain(err), true); if (err.status === 401 && me && !api.user) { me = null; enter('in'); } }
    button.disabled = false;
  });
}
/* shrink a picture before upload */
async function shrink(file, max) {
  if (!/^image\/(jpeg|png|webp|heic|heif|gif)$/.test(file.type)) throw Object.assign(new Error('Choose a JPG, PNG or WebP picture.'), { status: 1 });
  let bmp; try { bmp = await createImageBitmap(file); } catch (e) { throw Object.assign(new Error('This picture could not be opened. Try a JPG or PNG.'), { status: 1 }); }
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const x = c.getContext('2d'); x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.86));
}
function enter(mode) {
  show('enter'); const up = mode === 'up';
  $('sign-in').hidden = up; $('sign-up').hidden = !up; $('tab-in').setAttribute('aria-pressed', String(!up)); $('tab-up').setAttribute('aria-pressed', String(up));
}
const picks = (box, chosen) => box.replaceChildren(...Object.entries(KINDS).map(([k, v]) => make('label', { className: 'tick' }, make('input', { type: 'checkbox', name: 'kinds', value: k, checked: chosen.includes(k) }), v)));

async function dashboard() {
  me = await api.developer(api.user.id);
  if (!me) { await api.signOut(); enter('in'); return; }
  show('dashboard'); header();
  const f = $('profile-form').elements; for (const k of ['name', 'role', 'location', 'bio']) f[k].value = me[k]; f.skills.value = me.skills.join(', '); picks($('kinds'), me.kinds);
  $('admin').hidden = $('inbox').hidden = !me.is_admin;
  await Promise.all([work(), me.is_admin && team(), me.is_admin && inbox()]);
}
function header() {
  $('hello').textContent = me.name; $('my-face').replaceChildren(portrait(me, 'face'));
  $('state').textContent = me.approved ? 'Your profile is live on the website.' : 'Your profile is waiting for approval. Fill it in now, and customers will see it once DevSphere approves it.';
  $('state').className = 'state' + (me.approved ? ' live' : ''); $('my-page').hidden = !me.approved; $('my-page').href = 'profile.html?id=' + me.id;
}
async function work() {
  const mine = await api.projects(me.id);
  $('my-projects').replaceChildren(...mine.map((p) => make('li', {}, p.image ? make('img', { className: 'thumb', src: api.picture(p.image), alt: '' }) : make('span', { className: 'thumb' }),
    make('span', { className: 'grow' }, make('b', {}, p.title), make('br'), p.client),
    make('button', { type: 'button', className: 'small', 'aria-label': 'Edit ' + p.title, onclick: () => edit(p) }, 'Edit'), remove(p))));
  $('no-projects').hidden = mine.length > 0;
}
/* the first press asks, the second deletes */
const remove = (p) => deleter(p.title, $('work-note'), async () => { await api.removeProject(p.id); await api.removeFile(p.image); if (editing && editing.id === p.id) edit(null); await work(); });
function deleter(title, note, act) {
  const b = make('button', { type: 'button', className: 'small', 'aria-label': 'Delete ' + title }, 'Delete'); let sure = false;
  b.onclick = async () => {
    if (!sure) { sure = true; b.textContent = 'Really delete?'; b.setAttribute('aria-label', 'Really delete ' + title + '?'); setTimeout(() => { sure = false; b.textContent = 'Delete'; b.setAttribute('aria-label', 'Delete ' + title); }, 4000); return; }
    b.disabled = true; try { await act(); } catch (e) { b.disabled = false; say(note, explain(e), true); }
  };
  return b;
}
function edit(p) {
  editing = p; const form = $('project-form'), f = form.elements; form.reset(); say(form.querySelector('.note'), '');
  if (p) { f.title.value = p.title; f.client.value = p.client; f.summary.value = p.summary; f.skills.value = p.skills.join(', '); f.link.value = p.link || ''; }
  $('project-title').textContent = p ? 'Edit project' : 'Add a project'; form.querySelector('[type=submit]').textContent = p ? 'Save project' : 'Add project'; $('cancel').hidden = !p;
  if (p) { form.scrollIntoView({ block: 'start' }); f.title.focus({ preventScroll: true }); }
}
async function inbox() {
  const all = await api.messages(), note = $('inbox-note');
  $('messages').replaceChildren(...all.map((m) => make('li', { className: m.done ? 'done' : '' }, make('div', { className: 'grow' },
    make('b', {}, m.name), ' ', make('a', { href: 'mailto:' + encodeURIComponent(m.email).replace('%40', '@') + '?subject=' + encodeURIComponent('Re: ' + m.subject) }, m.email), make('br'),
    make('span', { className: 'soft' }, new Date(m.created_at).toLocaleString() + ', ' + m.subject), make('p', { className: 'keep' }, m.body)),
    make('button', { type: 'button', className: 'small', 'aria-label': (m.done ? 'Mark as new: ' : 'Mark as done: ') + m.name, onclick: async () => { try { await api.markMessage(m.id, !m.done); await inbox(); } catch (e) { say(note, explain(e), true); } } }, m.done ? 'Mark as new' : 'Mark as done'),
    deleter('message from ' + m.name, note, async () => { await api.removeMessage(m.id); await inbox(); }))));
  $('no-inbox').hidden = all.length > 0;
}
async function team() {
  const all = (await api.everyone()).filter((d) => d.id !== me.id).sort((a, b) => a.approved - b.approved);
  $('team').replaceChildren(...all.map((d) => make('li', {}, portrait(d, 'thumb'), make('span', { className: 'grow' }, make('a', { href: 'profile.html?id=' + d.id }, d.name), make('br'), d.role || 'No role yet'),
    make('span', { className: 'soft' }, d.approved ? 'Live' : 'Waiting'),
    make('button', { type: 'button', className: 'small', 'aria-label': (d.approved ? 'Hide ' : 'Approve ') + d.name, onclick: async (e) => { e.target.disabled = true; try { await api.approve(d.id, !d.approved); await team(); } catch (err) { e.target.disabled = false; say($('team-note'), explain(err), true); } } }, d.approved ? 'Hide' : 'Approve'))));
  $('no-team').hidden = all.length > 0;
}

$('tab-in').onclick = () => enter('in'); $('tab-up').onclick = () => enter('up'); $('cancel').onclick = () => edit(null);
$('sign-out').onclick = async () => { await api.signOut(); me = null; edit(null); enter('in'); };
wire($('sign-in'), async (f) => { await api.signIn(f.email.value.trim(), f.password.value); $('sign-in').reset(); await dashboard(); });
wire($('sign-up'), async (f) => {
  const inside = await api.signUp(f.name.value.trim(), f.email.value.trim(), f.password.value); $('sign-up').reset();
  if (inside) { await dashboard(); return ''; } return 'Check your email and open the link to finish.';
});
wire($('new-password'), async (f) => { await api.setPassword(f.password.value); $('new-password').reset(); await dashboard(); });
$('forgot').onclick = async () => {
  const note = $('sign-in').querySelector('.note'), email = $('sign-in').elements.email.value.trim();
  if (!email) { say(note, 'Type your email above first.', true); return; }
  try { await api.forgot(email); say(note, 'If this email has an account, a reset link is on its way.'); } catch (e) { say(note, explain(e), true); }
};
wire($('profile-form'), async (f) => {
  const values = { skills: list(f.skills.value), kinds: [...$('kinds').querySelectorAll(':checked')].map((x) => x.value) }, file = f.photo.files[0], old = me.photo;
  for (const k of ['name', 'role', 'location', 'bio']) values[k] = f[k].value.trim();
  if (file) values.photo = await api.upload(await shrink(file, 900), 'photo');
  me = await api.saveProfile(me.id, values); f.photo.value = ''; header(); if (file) api.removeFile(old);
  return me.approved ? 'Saved. The website shows your changes now.' : 'Saved.';
});
wire($('project-form'), async (f) => {
  const now = editing, file = f.image.files[0], values = { title: f.title.value.trim(), client: f.client.value.trim(), summary: f.summary.value.trim(), skills: list(f.skills.value), link: f.link.value.trim() || null };
  if (file) values.image = await api.upload(await shrink(file, 1600), 'work');
  await api.saveProject(now && now.id, values); if (file && now) api.removeFile(now.image);
  edit(null); await work(); return me.approved ? 'Saved. It is now on the Our Work page.' : 'Saved. It will appear on Our Work once your profile is approved.';
});
(async () => {
  if (!api.ready) { show('no-setup'); return; }
  try {
    const link = await api.fromLink();
    if (link && link.type === 'recovery') { show('new-password'); return; }
    if (api.user) await dashboard(); else enter(location.hash === '#join' ? 'up' : 'in');
    if (link && link.error) say($('sign-in').querySelector('.note'), link.error, true);
  } catch (e) { enter('in'); say($('sign-in').querySelector('.note'), explain(e), true); }
})();
