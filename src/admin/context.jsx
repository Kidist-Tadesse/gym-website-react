import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setCsrf } from './api.js';

const Ctx = createContext(null);
export const useAdmin = () => useContext(Ctx);

/** Login state, menu counters and the green/red message bar. */
export function AdminProvider({ children }) {
    const [me, setMe] = useState(null);                 // null = still loading
    const [counts, setCounts] = useState({ reminders: 0, leads: 0 });
    const [msg, setMsg] = useState(null);               // { text, type }

    const apply = useCallback(data => {
        setCsrf(data.csrf);
        setMe(data);
        if (data.counts) setCounts(data.counts);
    }, []);

    useEffect(() => {
        api('/me').then(apply).catch(() => setMe({ user: null }));
        const out = () => setMe(m => ({ ...(m || {}), user: null }));
        window.addEventListener('admin-logged-out', out);
        return () => window.removeEventListener('admin-logged-out', out);
    }, [apply]);

    useEffect(() => {
        if (!msg) return;
        const t = setTimeout(() => setMsg(null), 7000);
        return () => clearTimeout(t);
    }, [msg]);

    const value = useMemo(() => ({
        me, counts, msg,
        notify: (text, type = 'ok') => setMsg({ text, type, at: Date.now() }),
        clearMsg: () => setMsg(null),
        // On a screen change, keep a message that was just set for the next screen
        // (e.g. "Member registered"), but drop an older one.
        dropStaleMsg: () => setMsg(m => (m && Date.now() - m.at < 1500 ? m : null)),
        refreshCounts: () => api('/counts').then(setCounts).catch(() => {}),
        login: async (username, password) => apply(await api('/login', { method: 'POST', body: { username, password } })),
        logout: async () => {
            await api('/logout', { method: 'POST' }).catch(() => {});
            setMe(m => ({ ...m, user: null }));
        },
    }), [me, counts, msg, apply]);

    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
