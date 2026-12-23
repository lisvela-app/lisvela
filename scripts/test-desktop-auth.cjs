const assert = require('node:assert/strict');
const { test } = require('node:test');
const { PublicClientApplication } = require('@azure/msal-node');
const { interactiveRequest, microsoftFailure, resultPage } = require('../desktop/microsoft-auth.cjs');

test('Desktop interactive requests leave the loopback redirect to MSAL', async () => {
  const openBrowser = async () => {};
  const request = interactiveRequest(openBrowser);
  assert.equal('redirectUri' in request, false);
  assert.deepEqual(request.scopes, ['Tasks.Read']);
  assert.equal(request.openBrowser, openBrowser);
  const client = new PublicClientApplication({ auth: {
    clientId: '11111111-1111-4111-8111-111111111111',
    authority: 'https://login.microsoftonline.com/consumers',
  } });
  await assert.rejects(client.acquireTokenInteractive({ ...request, redirectUri: 'http://localhost' }),
    error => error.errorCode === 'redirect_uri_not_supported');
});

test('Callback screens and errors are branded and localized', () => {
  assert.match(resultPage(true), /Bağlantı tamamlandı/);
  assert.match(resultPage(false, true), /Giriş tamamlanamadı/);
  assert.match(microsoftFailure({ errorCode: 'redirect_uri_not_supported' }), /yapılandırılamadı/);
  assert.match(microsoftFailure({ errorCode: 'access_denied' }), /iptal edildi/);
});
