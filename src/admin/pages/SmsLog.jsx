import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAdmin } from '../context.jsx';

const CLS = { sent: 'green', 'dry-run': 'amber', failed: 'red' };

/** Only reachable when smsEnabled is true in server/config.js. */
export default function SmsLog() {
    const { me, notify } = useAdmin();
    const [data, setData] = useState(null);
    const [phone, setPhone] = useState('');

    const load = useCallback(() => api('/sms-log').then(setData).catch(() => setData(false)), []);
    useEffect(() => { load(); }, [load]);

    if (data === false || !me.smsEnabled) return <div className="card"><p className="muted">SMS is switched off. Set <code>smsEnabled: true</code> in server/config.js to use it.</p></div>;
    if (!data) return <p className="muted">Loading…</p>;
    const { rules, rows } = data;

    const run = async (fn) => {
        try { const r = await fn(); notify(r.message, r.ok ? 'ok' : 'err'); }
        catch (e) { notify(e.message, 'err'); }
        load();
    };

    return (
        <>
            <div className="grid-2">
                <div className="card">
                    <h3>Reminder rules</h3>
                    <ul className="rules">
                        {rules.before > 0 && <li><i className="ri-alarm-line" /> {rules.before} days before the due date</li>}
                        {rules.onDue && <li><i className="ri-calendar-check-line" /> On the due date</li>}
                        {rules.after > 0 && <li><i className="ri-error-warning-line" /> {rules.after} days after, if still unpaid</li>}
                        {rules.receipt && <li><i className="ri-checkbox-circle-line" /> Thank-you SMS after each payment</li>}
                    </ul>
                    <p className="muted">Reminders run automatically once a day. Each reminder is sent only once per due date.</p>
                    <button className="btn primary" style={{ marginTop: '1rem' }} onClick={() => run(() => api('/sms/run', { method: 'POST' }))}>
                        <i className="ri-play-line" /> Run today's reminders now
                    </button>
                </div>
                <form className="card form" onSubmit={e => { e.preventDefault(); run(() => api('/sms/test', { method: 'POST', body: { phone } })); }}>
                    <h3>Send test SMS</h3>
                    <label>Phone number<input value={phone} onChange={e => setPhone(e.target.value)} placeholder="0911223344" required /></label>
                    <button className="btn"><i className="ri-send-plane-line" /> Send test</button>
                </form>
            </div>
            <div className="card table-card">
                <table>
                    <thead><tr><th>Time</th><th>To</th><th>Type</th><th>Message</th><th>Status</th></tr></thead>
                    <tbody>
                        {rows.length === 0 && <tr><td colSpan="5" className="empty">No SMS yet.</td></tr>}
                        {rows.map(l => (
                            <tr key={l.id}>
                                <td className="nowrap">{l.created_at}</td>
                                <td>{l.full_name && <b>{l.full_name}</b>}<small>{l.phone}</small></td>
                                <td>{l.type}</td>
                                <td className="msg" style={{ whiteSpace: 'pre-line' }}>{l.message}</td>
                                <td><span className={`pill ${CLS[l.status] || 'grey'}`} title={l.response}>{l.status}</span></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
}
