(() => {
  try {
    const saved = localStorage.getItem('breatheeasy-theme');
    const mode = ['light', 'dark', 'system'].includes(saved) ? saved : 'system';
    const resolved =
      mode === 'system'
        ? matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : mode;
    document.documentElement.dataset.theme = resolved;
  } catch {
    document.documentElement.dataset.theme = 'light';
  }
})();
