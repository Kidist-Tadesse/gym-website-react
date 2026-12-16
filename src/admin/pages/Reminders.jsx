import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAdmin } from '../context.jsx';
import { fmtDate, money, waLink } from '../utils.js';

/** Payment reminders shown in the panel: call / WhatsApp, then "Mark as reminded". */
export default function Reminders() {
    const { notify, refreshCounts } = useAdmin();
    const [data, setData] = useState(null);

    const load = useCallback(() => api('/reminders').then(setData).catch(e => notify(e.message, 'err')), []);
    useEffect(() => { load(); }, [load]);

    if (!data) return <p className="muted">Loading…</p>;
    const { list, reminderDays } = data;
    const open = list.filter(m => !m.marked_at).length;

    const groups = [
        { title: 'Overdue', icon: 'ri-error-warning-line', cls: 'red', rows: list.filter(m => m.days < 0) },
        { title: 'Due today', icon: 'ri-calendar-check-line', cls: 'amber', rows: list.filter(m => m.days === 0) },
        { title: `Due in the next ${reminderDays} days`, icon: 'ri-alarm-line', cls: 'blue', rows: list.filter(m => m.days > 0) },
    ];

    const toggle = async m => {
        try {
            if (m.marked_at) await api(`/reminders/${m.id}/mark`, { method: 'DELETE' });
            else notify((await api(`/reminders/${m.id}/mark`, { method: 'POST' })).message);
            await load();
            refreshCounts();
        } catch (e) { notify(e.message, 'err'); }
    };

    return (
        <>
            <div className="rem-head">
                <h2><i className="ri-notification-3-line" /> Payment reminders</h2>
                <p className="muted">
                    {open ? <><b>{open}</b> member{open === 1 ? '' : 's'} still need{open === 1 ? 's' : ''} a reminder.</> : 'Everyone has been reminded. 👍'}{' '}
                    Call or WhatsApp them, then click <b>Mark as reminded</b>. When they pay, they leave this list automatically.
                </p>
            </div>

            {groups.map(g => (
                <div className="card rem-group" key={g.title}>
                    <h3><span className={`pill ${g.cls}`}><i className={g.icon} /> {g.title}</span> <small className="muted">{g.rows.length}</small></h3>
                    {g.rows.length === 0 && <p className="muted">Nobody.</p>}
                    {g.rows.map(m => {
                        const when = m.days < 0 ? `${-m.days} day${m.days === -1 ? '' : 's'} overdue` : m.days === 0 ? 'Due today' : `Due in ${m.days} day${m.days === 1 ? '' : 's'}`;
                        const wa = waLink(m.phone, m.wa_text);
                        return (
                            <div className={`rem ${m.marked_at ? 'done' : ''}`} key={m.id}>
                                <div className="rem-who"><b>{m.full_name}</b><small>{m.plan}</small></div>
                                <div className="rem-due"><b>{money(m.monthly_fee)}</b><small>{fmtDate(m.expiry_date)} · {when}</small></div>
                                <div className="rem-actions">
                                    <a className="btn sm" href={`tel:${m.phone}`} title="Call"><i className="ri-phone-line" /> {m.phone}</a>
                                    {wa && <a className="btn sm wa" href={wa} target="_blank" rel="noopener noreferrer" title="Send reminder on WhatsApp"><i className="ri-whatsapp-line" /></a>}
                                    <Link className="btn sm green" to={`/pay/${m.id}`}><i className="ri-money-dollar-circle-line" /> Pay</Link>
                                    {m.marked_at
                                        ? <button className="btn sm" title="Undo" onClick={() => toggle(m)}><i className="ri-check-double-line" /> Reminded {fmtDate(m.marked_at).slice(0, 5)} {m.marked_at.slice(11, 16)}</button>
                                        : <button className="btn sm primary" onClick={() => toggle(m)}><i className="ri-check-line" /> Mark as reminded</button>}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ))}
        </>
    );
}
