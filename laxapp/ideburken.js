(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const groups = [...document.querySelectorAll('.ideasGrid details')];
  const ideas = [...document.querySelectorAll('.ideasGrid li')];
  const jar = document.querySelector('.draw');
  let current = byId('appIdea');
  let remaining = ideas.filter(item => item !== current);

  function show(item) {
    current = item;
    byId('category').textContent = item.closest('details').querySelector('summary span').textContent;
    byId('idea').textContent = (item.querySelector('strong') || item).textContent;
    byId('tip').textContent = item.querySelector('span')?.textContent || '';
  }

  byId('draw').addEventListener('click', () => {
    // At the start of a new round, keep the previous slip out of the first draw.
    const refill = remaining.length === 0;
    if (refill) remaining = ideas.filter(item => item !== current);
    const [next] = remaining.splice(Math.floor(Math.random() * remaining.length), 1);
    if (refill) remaining.push(current);
    show(next);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      jar.querySelector('img').animate?.([
        { transform: 'rotate(0)' }, { transform: 'rotate(-9deg)' },
        { transform: 'rotate(7deg)' }, { transform: 'rotate(0)' }
      ], {duration: 310, easing: 'ease-out'});
    }
  });
  show(current);
  jar.hidden = false;

  const toggle = document.querySelector('.toggleAll');
  function labelToggle() {
    toggle.textContent = groups.every(group => group.open) ? 'Fäll ihop alla' : 'Visa alla';
  }
  const compact = matchMedia('(max-width: 700px)').matches;
  for (const group of groups) {
    group.open = !compact;
    group.addEventListener('toggle', labelToggle);
  }
  toggle.addEventListener('click', () => {
    const expand = groups.some(group => !group.open);
    groups.forEach(group => { group.open = expand; });
    labelToggle();
  });
  labelToggle();
  toggle.hidden = false;
})();
