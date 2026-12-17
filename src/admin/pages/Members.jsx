import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAdmin } from '../context.jsx';
import { downloadCsv, fmtDate, memberState, money, today } from '../utils.js';

const TABS = { all: 'All', soon: 'Due soon', overdue: 'Overdue', active: 'Paid up', cancelled: 'Cancelled' };

export default function Members() {
    const { me, notify } = useAdmin();
    const [sp, setSp] = useSearchParams();
    const f = sp.get('f') || 'all';
    const q = sp.get('q') || '';
    const sport = sp.get('sport') || '0';

    const [data, setData] = useState(null);
    const [sports, setSports] = useState([]);
    const [search, setSearch] = useState(q);

    const load = useCallback(() => {
        api(`/members?${new URLSearchParams({ f, q, sport })}`).then(setData).catch(e => notify(e.message, 'err'));
    }, [f, q, sport]);
    useEffect(load, [load]);
    useEffect(() => { api('/sports').then(d => setSports(d.sports)).catch(() => {}); }, []);

    const set = (key, value) => {
        const n = new URLSearchParams(sp);
        value && value !== '0' ? n.set(key, value) : n.delete(key);
        setSp(n);
    };
    const tabTo = k => {
        const n = new URLSearchParams(sp);
        k === 'all' ? n.delete('f') : n.set('f', k);
        return `?${n}`;
    };

    const remind = async m => {
        if (!confirm(`Send a reminder SMS to ${m.full_name} now?`)) return;
        try { notify((await api(`/members/${m.id}/remind`, { method: 'POST' })).message); }
        catch (e) { notify(e.message, 'err'); }
    };

    if (!data) return <p className="muted">Loading…</p>;
    const { members, stats, smsToday, toRemind } = data;

    return (
        <>
            {toRemind > 0 && (
                <Link to="/reminders" className="remind-bar">
                    <i className="ri-notification-3-line" />
                    <span><b>{toRemind} member{toRemind === 1 ? '' : 's'}</b> need{toRemind === 1 ? 's' : ''} a payment reminder (overdue, due today or due soon).</span>
                    <span className="go">Open reminders <i className="ri-arrow-right-line" /></span>
                </Link>
            )}

            <div className="stats">
                <Link to={tabTo('all')} className="stat"><i className="ri-team-line" /><div><b>{stats.total}</b><span>Members</span></div></Link>
                <Link to={tabTo('active')} className="stat green"><i className="ri-checkbox-circle-line" /><div><b>{stats.active}</b><span>Paid up</span></div></Link>
                <Link to={tabTo('soon')} className="stat amber"><i className="ri-alarm-warning-line" /><div><b>{stats.soon}</b><span>Due in 7 days</span></div></Link>
                <Link to={tabTo('overdue')} className="stat red"><i className="ri-error-warning-line" /><div><b>{stats.overdue}</b><span>Overdue</span></div></Link>
                {me.smsEnabled
                    ? <Link to="/sms-log" className="stat blue"><i className="ri-message-3-line" /><div><b>{smsToday}</b><span>SMS today</span></div></Link>
                    : <Link to="/reminders" className="stat blue"><i className="ri-notification-3-line" /><div><b>{toRemind}</b><span>To remind</span></div></Link>}
            </div>

            <div className="toolbar">
                <div className="tabs">
                    {Object.entries(TABS).map(([k, label]) => <Link key={k} to={tabTo(k)} className={f === k ? 'on' : ''}>{label}</Link>)}
                </div>
                <form className="search" onSubmit={e => { e.preventDefault(); set('q', search.trim()); }}>
                    <i className="ri-search-line" />
                    <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name or phone" />
                    <select className="sport-filter" value={sport} onChange={e => set('sport', e.target.value)}>
                        <option value="0">All sports</option>
                        {sports.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                </form>
                <button type="button" className="btn" title="Download this list for Excel" disabled={!members.length} onClick={() => downloadCsv(`members-${today()}.csv`, [
                    ['Name', m => m.full_name], ['Phone', m => m.phone], ['Sports', m => m.plan], ['Monthly fee', m => m.monthly_fee],
                    ['Start date', m => m.start_date], ['Due date', m => m.expiry_date], ['Status', m => memberState(m)[1]], ['Notes', m => m.notes],
                ], members)}><i className="ri-file-excel-2-line" /> Export</button>
                <Link to="/member" className="btn primary"><i className="ri-user-add-line" /> Register member</Link>
            </div>

            <div className="card table-card">
                <table>
                    <thead><tr><th>Member</th><th>Sports</th><th>Monthly fee</th><th>Due date</th><th>Status</th><th className="right">Actions</th></tr></thead>
                    <tbody>
                        {members.length === 0 && <tr><td colSpan="6" className="empty">No members here yet. <Link to="/member">Register the first member</Link>.</td></tr>}
                        {members.map(m => {
                            const [cls, txt] = memberState(m);
                            return (
                                <tr key={m.id}>
                                    <td><b>{m.full_name}</b><small>{m.phone}{!m.sms_enabled && <> · <i className="ri-notification-off-line" title="Reminders off" /></>}</small></td>
                                    <td>{m.plan}</td>
                                    <td className="nowrap">{money(m.monthly_fee)}</td>
                                    <td className="nowrap">{fmtDate(m.expiry_date)}</td>
                                    <td><span className={`pill ${cls}`}>{txt}</span></td>
                                    <td className="right actions">
                                        <Link to={`/pay/${m.id}`} className="btn sm green" title="Record payment"><i className="ri-money-dollar-circle-line" /> Pay</Link>
                                        {me.smsEnabled
                                            ? <button className="btn sm" title="Send reminder SMS now" disabled={!m.sms_enabled} onClick={() => remind(m)}><i className="ri-message-2-line" /></button>
                                            : <a href={`tel:${m.phone}`} className="btn sm" title="Call"><i className="ri-phone-line" /></a>}
                                        <Link to={`/member/${m.id}`} className="btn sm" title="Edit"><i className="ri-pencil-line" /></Link>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </>
    );
}
