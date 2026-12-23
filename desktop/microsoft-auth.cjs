const logo = `<svg viewBox="0 0 180 180" width="48" height="48" aria-hidden="true"><rect width="180" height="180" rx="41" fill="#10756e"/><path d="M42 53h72M42 90h94M111 67l25 23-25 23M42 126h44" fill="none" stroke="white" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function resultPage(success, account = false) {
  const title = account ? (success ? 'Giriş tamamlandı' : 'Giriş tamamlanamadı') : (success ? 'Bağlantı tamamlandı' : 'Bağlantı tamamlanamadı');
  const text = success ? 'Lisvela’ya dönebilirsin.' : 'Lisvela’ya dönüp yeniden deneyebilirsin.';
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Lisvela</title><style>
  *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;background:radial-gradient(ellipse at top right,#d4ebdf,transparent 60%),#f2f6f0;color:#18332e;font:16px/1.55 system-ui,sans-serif}.card{width:min(100%,440px);padding:32px;border:1px solid #d6e5da;border-radius:24px;background:white;box-shadow:0 16px 45px #1d49351a}.brand{display:flex;align-items:center;gap:10px;font-size:25px;font-weight:750;letter-spacing:-.06em}.tag{margin-top:28px;color:#0b7167;font-size:12px;font-weight:700;letter-spacing:.12em}h1{margin:6px 0;font-size:30px;line-height:1.2;letter-spacing:-.04em}p{color:#536760;margin:8px 0 0}.note{margin-top:20px;padding:12px;background:#e9f4eb;border-radius:12px;font-size:14px}</style></head><body><main class="card"><div class="brand">${logo}lisvela</div><div class="tag">MICROSOFT TO DO</div><h1>${title}</h1><p>${text}</p><p class="note">Bu pencereyi kapatabilirsin.</p></main></body></html>`;
}

function interactiveRequest(openBrowser) {
  // MSAL Node owns the loopback redirect URI and selects an available port.
  return { scopes: ['Tasks.Read'], openBrowser, successTemplate: resultPage(true), errorTemplate: resultPage(false) };
}

function microsoftFailure(error) {
  const detail = `${error?.errorCode ?? ''} ${error?.message ?? ''}`;
  if (/cancel|access_denied|user.denied/i.test(detail)) return 'Microsoft bağlantısı iptal edildi. Yeniden deneyebilirsin.';
  if (/network|fetch|enotfound|timeout/i.test(detail)) return 'Microsoft’a bağlanılamadı. İnternet bağlantını kontrol edip yeniden dene.';
  if (/redirect_uri|invalid_client|unauthorized_client/i.test(detail)) return 'Microsoft bağlantısı yapılandırılamadı. Lisvela’yı güncelleyip yeniden dene.';
  return 'Microsoft To Do bağlantısı tamamlanamadı. Yeniden deneyebilirsin.';
}

module.exports = { interactiveRequest, microsoftFailure, resultPage };
