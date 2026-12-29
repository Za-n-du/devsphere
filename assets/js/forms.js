/* There is no server yet, so each form opens the visitor's email app with the message filled in. */
const TO = 'sandarulakshitha87@gmail.com';
document.querySelectorAll('form[data-mail]').forEach((form) => {
  const editing = form.closest('[data-editing]'), sent = editing.parentElement.querySelector('[data-sent]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const details = Object.fromEntries(new FormData(form)), extra = window.requestDetails ? window.requestDetails() : {};
    const lines = [...Object.entries(details), ...Object.entries(extra)].map(([k, v]) => k[0].toUpperCase() + k.slice(1) + ': ' + v);
    location.href = 'mailto:' + TO + '?subject=' + encodeURIComponent('DevSphere: ' + form.dataset.mail) + '&body=' + encodeURIComponent(lines.join('\r\n'));
    editing.hidden = true; sent.hidden = false;
  });
  const again = sent.querySelector('[data-again]');
  if (again) again.addEventListener('click', () => { form.reset(); editing.hidden = false; sent.hidden = true; });
});
