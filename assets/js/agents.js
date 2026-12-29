/* Developer Agents page: filter the list by type of work. */
const filters = document.querySelectorAll('[data-filter]');
filters.forEach((button) => button.addEventListener('click', () => {
  const kind = button.dataset.filter;
  filters.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
  document.querySelectorAll('[data-kinds]').forEach((row) => { row.hidden = kind !== 'all' && !row.dataset.kinds.split(' ').includes(kind); });
}));
