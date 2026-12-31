/* Each message is saved in the database, where the admin reads it, and emailed to TO through FormSubmit.
   If both fail, the visitor can use their email app or copy the message. */
const TO = 'sandarulakshitha87@gmail.com', SEND = 'https://formsubmit.co/ajax/' + TO;
document.querySelectorAll('form[data-mail]').forEach((form) => {
  const editing = form.closest('[data-editing]'), sent = editing.parentElement.querySelector('[data-sent]'), submit = form.querySelector('[type=submit]'), label = submit.textContent;
  const open = sent.querySelector('[data-open]'), copy = sent.querySelector('[data-copy]'), done = sent.querySelector('[data-done]'), failed = sent.querySelector('[data-failed]');
  /* people do not see this box; robots fill it in */
  const trap = Object.assign(document.createElement('input'), { type: 'text', name: '_honey', tabIndex: -1, autocomplete: 'off', hidden: true }); form.append(trap);
  let message = '';
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    const { _honey, ...fields } = Object.fromEntries(new FormData(form)), subject = 'DevSphere: ' + form.dataset.mail, details = { ...fields, ...(window.requestDetails ? window.requestDetails() : {}) };
    message = Object.entries(details).map(([k, v]) => k[0].toUpperCase() + k.slice(1) + ': ' + v).join('\r\n');
    submit.disabled = true; submit.textContent = 'Sending';
    let ok = Boolean(_honey);
    if (!ok) {
      const saved = window.api && api.ready ? api.sendMessage({ name: String(fields.name).trim(), email: String(fields.email).trim(), subject: form.dataset.mail.slice(0, 200), body: message.slice(0, 6000) }).then(() => true, () => false) : false;
      const mailed = fetch(SEND, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...details, _subject: subject, _template: 'table' }), signal: AbortSignal.timeout(12000) })
        .then(async (res) => res.ok && String((await res.json()).success) === 'true').catch(() => false);
      ok = (await saved) || (await mailed);
    }
    submit.disabled = false; submit.textContent = label;
    open.href = 'mailto:' + TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(message); copy.textContent = 'Copy message';
    done.hidden = !ok; failed.hidden = ok; editing.hidden = true; sent.hidden = false;
    if (ok) form.reset();
  });
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(message); copy.textContent = 'Copied'; } catch (err) { copy.textContent = 'Copying is blocked here'; }
  });
  sent.querySelectorAll('[data-again]').forEach((b) => b.addEventListener('click', () => { editing.hidden = false; sent.hidden = true; }));
});
