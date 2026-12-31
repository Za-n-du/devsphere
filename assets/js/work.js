/* Our Work: projects added by approved developers appear above the built-in ones. */
if (api.ready) Promise.all([api.projects(), api.developers()]).then(([projects, people]) => {
  const by = new Map(people.map((d) => [d.id, d]));
  document.getElementById('work-list').prepend(...projects.filter((p) => by.has(p.owner)).map((p) => projectCard(p, by.get(p.owner))));
}).catch((e) => console.warn('Developer projects did not load:', e.message));
