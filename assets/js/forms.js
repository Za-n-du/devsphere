/* There is no server yet. Each form writes an email and opens the visitor's email app.
   Some phones and browsers block that, so the message can also be copied. */
const TO = 'sandarulakshitha87@gmail.com';
document.querySelectorAll('form[data-mail]').forEach((form) => {
  const editing = form.closest('[data-editing]'), sent = editing.parentElement.querySelector('[data-sent]');
  const open = sent.querySelector('[data-open]'), copy = sent.querySelector('[data-copy]');
  let message = '';
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const details = Object.fromEntries(new FormData(form)), extra = window.requestDetails ? window.requestDetails() : {};
    message = [...Object.entries(details), ...Object.entries(extra)].map(([k, v]) => k[0].toUpperCase() + k.slice(1) + ': ' + v).join('\r\n');
    open.href = 'mailto:' + TO + '?subject=' + encodeURIComponent('DevSphere: ' + form.dataset.mail) + '&body=' + encodeURIComponent(message);
    copy.textContent = 'Copy message';
    editing.hidden = true; sent.hidden = false;
    open.click();
  });
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(message); copy.textContent = 'Copied'; } catch (err) { copy.textContent = 'Copying is blocked here'; }
  });
  sent.querySelector('[data-again]').addEventListener('click', () => { editing.hidden = false; sent.hidden = true; });
});
