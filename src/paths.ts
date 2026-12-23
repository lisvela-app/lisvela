export const appPath = (path = '') => import.meta.env.BASE_URL + path.replace(/^\/+/, '');
export const appUrl = (path = '') => new URL(appPath(path), location.origin).href;
