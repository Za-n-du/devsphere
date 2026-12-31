/* A small client for Supabase: sign in, database and picture storage. */
window.api = (() => {
  const { url, key } = window.DEVSPHERE, base = url.replace(/\/+$/, ''), STORE = 'devsphere-session';
  let session = null;
  try { session = JSON.parse(localStorage.getItem(STORE)); } catch (e) { /* storage is blocked: signed out */ }
  const keep = (s) => {
    session = s && s.access_token ? { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() / 1000 + (Number(s.expires_in) || 3600), user: s.user || (session && session.user) } : null;
    try { session ? localStorage.setItem(STORE, JSON.stringify(session)) : localStorage.removeItem(STORE); } catch (e) { /* stays signed in on this page only */ }
  };
  async function call(path, { method = 'GET', body, headers = {}, open = false } = {}) {
    if (!open) await fresh();
    const file = body instanceof Blob;
    const res = await fetch(base + path, {
      method, body: file ? body : body === undefined ? undefined : JSON.stringify(body),
      headers: { apikey: key, ...(session && !open ? { Authorization: 'Bearer ' + session.access_token } : {}), ...(file ? { 'Content-Type': body.type } : body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers }
    });
    const text = await res.text(); let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = { message: text }; }
    if (!res.ok) { const err = new Error((data && (data.msg || data.message || data.error_description || data.error)) || 'The server answered ' + res.status); err.status = res.status; err.code = data && (data.error_code || data.code); throw err; }
    return data;
  }
  let renewing = null;
  async function fresh() {
    if (!session || session.expires_at - Date.now() / 1000 > 60) return;
    renewing = renewing || call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', open: true, body: { refresh_token: session.refresh_token } })
      .then(keep, (e) => { if (e.status) keep(null); else throw e; }).finally(() => { renewing = null; });
    await renewing;
  }
  const one = { Prefer: 'return=representation' }, here = () => encodeURIComponent(location.origin + location.pathname);
  return {
    ready: Boolean(base && key),
    get user() { return session && session.user; },
    picture: (path) => (path ? base + '/storage/v1/object/public/media/' + path.split('/').map(encodeURIComponent).join('/') : ''),
    async signUp(name, phone, email, password) { const s = await call('/auth/v1/signup?redirect_to=' + here(), { method: 'POST', open: true, body: { email, password, data: { name, phone } } }); if (s.access_token) keep(s); return Boolean(s.access_token); },
    async signIn(email, password) { keep(await call('/auth/v1/token?grant_type=password', { method: 'POST', open: true, body: { email, password } })); },
    async signOut() { try { await call('/auth/v1/logout', { method: 'POST' }); } catch (e) { /* signed out here in any case */ } keep(null); },
    forgot: (email) => call('/auth/v1/recover?redirect_to=' + here(), { method: 'POST', open: true, body: { email } }),
    setPassword: (password) => call('/auth/v1/user', { method: 'PUT', body: { password } }),
    /* links in Supabase emails come back with the session after the # */
    async fromLink() {
      const p = new URLSearchParams(location.hash.slice(1)); if (!p.get('access_token')) return p.get('error_description') ? { error: p.get('error_description') } : null;
      history.replaceState(null, '', location.pathname);
      keep({ access_token: p.get('access_token'), refresh_token: p.get('refresh_token'), expires_in: p.get('expires_in') });
      session.user = await call('/auth/v1/user'); keep({ ...session, expires_in: p.get('expires_in') });
      return { type: p.get('type') };
    },
    developers: () => call('/rest/v1/profiles?select=*&approved=eq.true&order=created_at.asc'),
    /* the owner's built-in entry stays until their account has skills and an introduction */
    team: async () => (await call('/rest/v1/profiles?select=*&approved=eq.true&order=created_at.asc')).filter((d) => !d.is_admin || (d.bio && d.skills.length)),
    everyone: () => call('/rest/v1/profiles?select=*&order=created_at.desc'),
    developer: async (id) => (await call('/rest/v1/profiles?select=*&id=eq.' + encodeURIComponent(id)))[0],
    saveProfile: async (id, values) => (await call('/rest/v1/profiles?id=eq.' + id, { method: 'PATCH', headers: one, body: values }))[0],
    setStatus: (developer, value) => call('/rest/v1/rpc/set_status', { method: 'POST', body: { developer, value } }),
    contacts: () => call('/rest/v1/rpc/admin_contacts', { method: 'POST', body: {} }),
    details: async (id) => (await call('/rest/v1/private_details?select=*&id=eq.' + id))[0],
    saveDetails: (id, values) => call('/rest/v1/private_details?id=eq.' + id, { method: 'PATCH', body: values }),
    projects: (owner) => call('/rest/v1/projects?select=*&order=created_at.desc' + (owner ? '&owner=eq.' + encodeURIComponent(owner) : '')),
    saveProject: async (id, values) => (await call('/rest/v1/projects' + (id ? '?id=eq.' + id : ''), { method: id ? 'PATCH' : 'POST', headers: one, body: values }))[0],
    sendMessage: (values) => call('/rest/v1/messages', { method: 'POST', open: true, headers: { Prefer: 'return=minimal' }, body: values }),
    messages: () => call('/rest/v1/messages?select=*&order=created_at.desc&limit=500'),
    markMessage: (id, done) => call('/rest/v1/messages?id=eq.' + id, { method: 'PATCH', body: { done } }),
    removeMessage: (id) => call('/rest/v1/messages?id=eq.' + id, { method: 'DELETE' }),
    removeProject: (id) => call('/rest/v1/projects?id=eq.' + id, { method: 'DELETE' }),
    async upload(blob, kind) { const path = session.user.id + '/' + kind + '-' + Date.now().toString(36) + (blob.type === 'image/webp' ? '.webp' : '.jpg'); await call('/storage/v1/object/media/' + path, { method: 'POST', body: blob, headers: { 'cache-control': 'max-age=31536000' } }); return path; },
    removeFile: (path) => (path ? call('/storage/v1/object/media', { method: 'DELETE', body: { prefixes: [path] } }).catch(() => {}) : undefined)
  };
})();

/* build an element: make('p', { className: 'x' }, 'text', child) - text is never read as HTML */
window.make = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined && v !== null) (k.includes('-') || k === 'for' ? e.setAttribute(k, v) : (e[k] = v));
  e.append(...kids.flat().filter((k) => k !== null && k !== undefined && k !== false));
  return e;
};
window.portrait = (person, className) => (person.photo ? make('img', { className, src: api.picture(person.photo), alt: 'Portrait of ' + person.name, loading: 'lazy' })
  : make('span', { className: className + ' initials', 'aria-hidden': 'true' }, person.name.split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase()));
/* one project, used on Our Work and on profiles */
window.projectCard = (p, by) => make('article', { className: 'project' },
  p.image ? make('img', { className: 'shot', src: api.picture(p.image), alt: 'Picture of ' + p.title, loading: 'lazy' }) : make('div', { className: 'shot blank', 'aria-hidden': 'true' }, p.title),
  make('div', { className: 'about' }, make('h2', {}, p.title), p.client && make('p', { className: 'soft' }, p.client), p.summary && make('p', { className: 'keep' }, p.summary),
    p.skills.length > 0 && make('p', { className: 'stack' }, p.skills.join(', ')),
    by && make('p', {}, 'Built by ', make('a', { href: 'profile.html?id=' + by.id }, by.name)),
    /^https?:\/\//i.test(p.link || '') && make('p', {}, make('a', { href: p.link, target: '_blank', rel: 'noopener nofollow' }, 'Open the project'))));
