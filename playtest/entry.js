// Egen knapp i ordinarie startmeny. Inga testinställningar läses i vanliga spelet.
(() => {
  const panel = document.getElementById('slotPick');
  if (!panel) return;
  const add = () => {
    const menu = panel.querySelector('.menu');
    if (!menu || menu.querySelector('[data-hosted-playtest]')) return;
    const button = document.createElement('button');
    button.type = 'button'; button.dataset.hostedPlaytest = '';
    const title = document.createElement('b'), message = document.createElement('small');
    title.textContent = 'Admin Playtest';
    message.textContent = 'PIN required · separate test saves';
    button.append(title, message);
    button.addEventListener('click', () => location.assign('/admin-playtest/index.html'));
    menu.append(button);
  };
  new MutationObserver(add).observe(panel, { childList: true });
  add();
})();
