import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAdmin } from '../context.jsx';

const NEW_SPORT = { id: null, name: '', monthly_fee: '', rent_item: '', rent_fee: '', sort_order: 99, is_active: 1 };
const NEW_METHOD = { id: null, name: '', needs_ref: 1, sort_order: 99, is_active: 1 };

export default function Settings() {
    const { notify } = useAdmin();
    const [sports, setSports] = useState(null);
    const [methods, setMethods] = useState(null);

    const load = () => api('/settings').then(d => {
        setSports([...d.sports, { ...NEW_SPORT, sort_order: d.sports.length + 1 }]);
        setMethods([...d.methods, { ...NEW_METHOD, sort_order: d.methods.length + 1 }]);
    }).catch(e => notify(e.message, 'err'));
    useEffect(() => { load(); }, []);

    if (!sports || !methods) return <p className="muted">Loading…</p>;

    const save = async (path, rows, okMsg) => {
        try { await api(path, { method: 'PUT', body: { rows } }); notify(okMsg); await load(); }
        catch (e) { notify(e.message, 'err'); }
    };
    const edit = (list, setList, i, patch) => setList(list.map((r, j) => (j === i ? { ...r, ...patch } : r)));

    return (
        <>
            <form className="card" onSubmit={e => { e.preventDefault(); save('/settings/sports', sports, 'Sports saved. New prices apply when you register or edit a member.'); }}>
                <h2><i className="ri-run-line" /> Sports &amp; prices</h2>
                <p className="muted">If a sport has a <b>rent item</b>, registration asks “Needs … rent?” for that sport. Leave it empty if there is nothing to rent.
                    Untick “Active” to hide a sport (members who already have it keep it). The last empty row adds a new sport.</p>
                <div className="table-card">
                    <table className="edit">
                        <thead><tr><th>Sport</th><th>Monthly fee (ETB)</th><th>Rent item</th><th>Rent / month (ETB)</th><th>Order</th><th>Active</th></tr></thead>
                        <tbody>
                            {sports.map((s, i) => (
                                <tr key={s.id ?? 'new'} className={s.id ? '' : 'new-row'}>
                                    <td><input value={s.name} maxLength={60} required={!!s.id} placeholder={s.id ? '' : '+ New sport (e.g. Swimming)'} onChange={e => edit(sports, setSports, i, { name: e.target.value })} /></td>
                                    <td><input type="number" min="0" step="10" value={s.monthly_fee} placeholder="0" onChange={e => edit(sports, setSports, i, { monthly_fee: e.target.value })} /></td>
                                    <td><input value={s.rent_item ?? ''} maxLength={60} placeholder={s.id ? 'e.g. Boxing gloves' : 'optional'} onChange={e => edit(sports, setSports, i, { rent_item: e.target.value })} /></td>
                                    <td><input type="number" min="0" step="10" value={s.rent_fee} placeholder="0" onChange={e => edit(sports, setSports, i, { rent_fee: e.target.value })} /></td>
                                    <td><input type="number" className="xs" value={s.sort_order} onChange={e => edit(sports, setSports, i, { sort_order: e.target.value })} /></td>
                                    <td><input type="checkbox" checked={!!s.is_active} onChange={e => edit(sports, setSports, i, { is_active: e.target.checked ? 1 : 0 })} /></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="form-actions"><button className="btn primary"><i className="ri-save-line" /> Save sports</button></div>
            </form>

            <form className="card" onSubmit={e => { e.preventDefault(); save('/settings/methods', methods, 'Payment methods saved.'); }}>
                <h2><i className="ri-bank-card-line" /> Payment methods</h2>
                <p className="muted">Tick “Ask reference” to require a transaction / receipt number (recommended for Telebirr and bank payments).</p>
                <div className="table-card">
                    <table className="edit">
                        <thead><tr><th>Method</th><th>Ask reference</th><th>Order</th><th>Active</th></tr></thead>
                        <tbody>
                            {methods.map((p, i) => (
                                <tr key={p.id ?? 'new'} className={p.id ? '' : 'new-row'}>
                                    <td><input value={p.name} maxLength={40} required={!!p.id} placeholder={p.id ? '' : '+ New method (e.g. Bank transfer – Wegagen)'} onChange={e => edit(methods, setMethods, i, { name: e.target.value })} /></td>
                                    <td><input type="checkbox" checked={!!p.needs_ref} onChange={e => edit(methods, setMethods, i, { needs_ref: e.target.checked ? 1 : 0 })} /></td>
                                    <td><input type="number" className="xs" value={p.sort_order} onChange={e => edit(methods, setMethods, i, { sort_order: e.target.value })} /></td>
                                    <td><input type="checkbox" checked={!!p.is_active} onChange={e => edit(methods, setMethods, i, { is_active: e.target.checked ? 1 : 0 })} /></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="form-actions"><button className="btn primary"><i className="ri-save-line" /> Save payment methods</button></div>
            </form>

            <PasswordForm />
        </>
    );
}

function PasswordForm() {
    const { notify } = useAdmin();
    const [f, setF] = useState({ current: '', new1: '', new2: '' });

    const submit = async e => {
        e.preventDefault();
        try {
            notify((await api('/settings/password', { method: 'POST', body: f })).message);
            setF({ current: '', new1: '', new2: '' });
        } catch (err) { notify(err.message, 'err'); }
    };

    return (
        <form className="card form narrow" onSubmit={submit}>
            <h2><i className="ri-lock-password-line" /> Change admin password</h2>
            <label>Current password<input type="password" value={f.current} required autoComplete="current-password" onChange={e => setF({ ...f, current: e.target.value })} /></label>
            <div className="row">
                <label>New password<input type="password" value={f.new1} required minLength={8} autoComplete="new-password" onChange={e => setF({ ...f, new1: e.target.value })} /></label>
                <label>Repeat new password<input type="password" value={f.new2} required minLength={8} autoComplete="new-password" onChange={e => setF({ ...f, new2: e.target.value })} /></label>
            </div>
            <div className="form-actions"><button className="btn primary"><i className="ri-save-line" /> Change password</button></div>
        </form>
    );
}
