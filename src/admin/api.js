/** Tiny client for the Node.js backend (/api/admin/...). */
let csrf = '';
export const setCsrf = token => { csrf = token || ''; };

export async function api(path, { method = 'GET', body } = {}) {
    const res = await fetch('/api/admin' + path, {
        method,
        credentials: 'same-origin',
        headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), 'X-CSRF-Token': csrf },
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    let data = null;
    try { data = await res.json(); } catch { /* empty / not JSON */ }

    if (res.status === 401 && path !== '/login') window.dispatchEvent(new Event('admin-logged-out'));
    if (!res.ok) {
        const err = new Error(data?.error || data?.errors?.[0] || `Error ${res.status}`);
        err.status = res.status;
        err.errors = data?.errors || (data?.error ? [data.error] : [err.message]);
        throw err;
    }
    return data;
}
