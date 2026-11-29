export const DATA_MODE = import.meta.env.VITE_DATA_MODE || 'demo';
// Until server authentication/storage and a privacy policy are ready, remote hosts are read-only.
export const IS_PUBLIC_HOST=typeof window!=='undefined'&&/^https?:$/.test(window.location?.protocol||'')&&!['localhost','127.0.0.1','[::1]'].includes(window.location?.hostname);
