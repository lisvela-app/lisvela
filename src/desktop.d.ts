interface Window {
  lisvelaDesktop?: {
    getMicrosoftToken(): Promise<{ ok: true; accessToken: string; homeAccountId: string } | { ok: false; message: string }>;
    startOAuth(url: string): Promise<string>;
  };
}
