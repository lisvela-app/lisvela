import { PublicClientApplication, type AccountInfo } from '@azure/msal-browser';
import { mapLimit } from './concurrency';
import { graphDateTimeToUtc, normalizeDue } from './graph-time';
import { appUrl } from './paths';

const clientId = import.meta.env.VITE_MICROSOFT_CLIENT_ID as string | undefined;
const scopes = ['Tasks.Read'];
let client: PublicClientApplication | undefined;

type Page<T> = { value: T[]; '@odata.nextLink'?: string };
type GraphList = { id: string; displayName: string };
type GraphTask = { id: string; title: string; status: string; dueDateTime?: { dateTime: string; timeZone: string };
  isReminderOn?: boolean; reminderDateTime?: { dateTime: string; timeZone: string } };
type GraphStep = { displayName: string; isChecked: boolean };

async function msal() {
  if (!clientId) throw new Error('The Microsoft application ID is missing from .env.');
  if (!client) {
    const instance = new PublicClientApplication({
      auth: {
        clientId,
        authority: 'https://login.microsoftonline.com/consumers',
        redirectUri: appUrl('auth.html'),
        navigateToLoginRequestUrl: false,
      },
      cache: { cacheLocation: 'sessionStorage' },
    });
    await instance.initialize();
    client = instance;
  }
  return client;
}

const useRedirect = () => matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
export async function completeMicrosoftRedirect() {
  const app = await msal();
  const result = await app.handleRedirectPromise();
  if (!result?.account) throw new Error('No Microsoft account was selected.');
  app.setActiveAccount(result.account);
}

async function token(): Promise<{ accessToken: string; account: Pick<AccountInfo, 'homeAccountId'> }> {
  if (window.lisvelaDesktop) {
    const result = await window.lisvelaDesktop.getMicrosoftToken();
    if (!result.ok) throw new Error(result.message);
    return { accessToken: result.accessToken, account: { homeAccountId: result.homeAccountId } };
  }
  const app = await msal();
  const account = app.getActiveAccount() ?? app.getAllAccounts()[0];
  if (account) {
    try {
      const result = await app.acquireTokenSilent({ scopes, account });
      return { accessToken: result.accessToken, account };
    } catch {
      if (useRedirect()) {
        sessionStorage.setItem('lisvela-ms-redirect', 'pending');
        await app.acquireTokenRedirect({ scopes, account });
        throw new Error('Redirecting to Microsoft sign-in.');
      }
      const result = await app.acquireTokenPopup({ scopes, account });
      if (!result.account) throw new Error('No Microsoft account was selected.');
      app.setActiveAccount(result.account);
      return { accessToken: result.accessToken, account: result.account };
    }
  }
  if (useRedirect()) {
    sessionStorage.setItem('lisvela-ms-redirect', 'pending');
    await app.loginRedirect({ scopes });
    throw new Error('Redirecting to Microsoft sign-in.');
  }
  const result = await app.loginPopup({ scopes });
  if (!result.account) throw new Error('No Microsoft account was selected.');
  app.setActiveAccount(result.account);
  return { accessToken: result.accessToken, account: result.account };
}

async function pages<T>(path: string, accessToken: string): Promise<T[]> {
  let url: string | undefined = 'https://graph.microsoft.com/v1.0' + path;
  const all: T[] = [];
  while (url) {
    const parsed = new URL(url);
    if (parsed.origin !== 'https://graph.microsoft.com') throw new Error('Invalid Graph URL.');
    let response: Response | undefined;
    for (let attempt = 0; attempt < 4; attempt++) {
      response = await fetch(url, { headers: { Authorization: 'Bearer ' + accessToken } });
      if (response.status !== 429 && response.status !== 503) break;
      if (attempt < 3) {
        const seconds = Number(response.headers.get('Retry-After')) || 2 ** attempt;
        await new Promise(resolve => setTimeout(resolve, Math.min(seconds, 30) * 1000));
      }
    }
    if (!response?.ok) throw new Error('Microsoft Graph request failed (' + response?.status + ').');
    const page: Page<T> = await response.json();
    all.push(...page.value);
    url = page['@odata.nextLink'];
  }
  return all;
}

// Steps are read a few at a time; a large To Do account would otherwise wait for one request per task.
export async function readToDo(onProgress?: (done: number, total: number) => void) {
  const { accessToken, account } = await token();
  const lists = await pages<GraphList>('/me/todo/lists', accessToken);
  const result = [];
  for (const [index, list] of lists.entries()) {
    const base = '/me/todo/lists/' + encodeURIComponent(list.id) + '/tasks';
    const tasks = await pages<GraphTask>(base, accessToken);
    const mapped = await mapLimit(tasks, 4, async task => {
      const steps = await pages<GraphStep>(base + '/' + encodeURIComponent(task.id) + '/checklistItems', accessToken);
      return {
        id: task.id,
        title: task.title,
        completed: task.status === 'completed',
        due_at: normalizeDue(task.dueDateTime),
        reminder_at: reminderUtc(task),
        steps: steps.map(step => ({ title: step.displayName, completed: step.isChecked })),
      };
    });
    result.push({ id: account.homeAccountId + ':' + list.id, title: list.displayName, tasks: mapped });
    onProgress?.(index + 1, lists.length);
  }
  return result;
}

function reminderUtc(task: GraphTask): string | null {
  const value = task.reminderDateTime;
  if (!task.isReminderOn || !value) return null;
  return graphDateTimeToUtc(value);
}
