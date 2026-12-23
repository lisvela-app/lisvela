// Popup redirects remain available to the opening MSAL window.
if (!sessionStorage.getItem('lisvela-ms-redirect') && !location.hash && !location.search && !window.opener) {
  document.querySelector<HTMLElement>('#auth-title')!.textContent = 'Bağlantı bekleniyor';
  document.querySelector<HTMLElement>('#auth-message')!.textContent = 'Microsoft To Do bağlantısını Lisvela içinden başlatabilirsin.';
  document.querySelector<HTMLElement>('#auth-return')!.hidden = false;
}
if (sessionStorage.getItem('lisvela-ms-redirect') === 'pending') {
  void import('./graph').then(module => module.completeMicrosoftRedirect()).then(() => {
    sessionStorage.setItem('lisvela-ms-redirect', 'ready');
    location.replace('/app.html');
  }).catch(error => {
    sessionStorage.removeItem('lisvela-ms-redirect');
    sessionStorage.setItem('lisvela-ms-error', 'Microsoft bağlantısı tamamlanamadı. Lisvela’dan yeniden deneyebilirsin.');
    location.replace('/app.html');
  });
}
