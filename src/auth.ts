import { appPath } from './paths';

// Popup redirects remain available to the opening MSAL window.
if (!sessionStorage.getItem('lisvela-ms-redirect') && !location.hash && !location.search && !window.opener) {
  document.querySelector<HTMLElement>('#auth-title')!.textContent = 'Waiting for connection';
  document.querySelector<HTMLElement>('#auth-message')!.textContent = 'Start the Microsoft To Do connection from Lisvela.';
  document.querySelector<HTMLElement>('#auth-return')!.hidden = false;
}
if (sessionStorage.getItem('lisvela-ms-redirect') === 'pending') {
  void import('./graph').then(module => module.completeMicrosoftRedirect()).then(() => {
    sessionStorage.setItem('lisvela-ms-redirect', 'ready');
    location.replace(appPath('app.html'));
  }).catch(error => {
    sessionStorage.removeItem('lisvela-ms-redirect');
    sessionStorage.setItem('lisvela-ms-error', 'Microsoft connection failed. Please try again from Lisvela.');
    location.replace(appPath('app.html'));
  });
}
