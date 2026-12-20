(function () {
  const allow = [
    'default',
    'midnight-rose',
    'aurora-borealis',
    'cobalt-rush',
    'sakura-bloom',
    'lavender-haze',
    'champagne-noir',
    'neon-circuit',
    'solar-flare',
    'arctic-pearl',
    'ruby-velvet',
  ];
  let id = 'default';
  try {
    const raw = localStorage.getItem('cc-theme');
    if (
      typeof raw === 'string' &&
      raw.length > 0 &&
      raw.length <= 32 &&
      /^[a-z0-9-]+$/.test(raw) &&
      allow.indexOf(raw) !== -1
    ) {
      id = raw;
    }
  } catch {
    id = 'default';
  }
  document.documentElement.setAttribute('data-theme', id);
})();
