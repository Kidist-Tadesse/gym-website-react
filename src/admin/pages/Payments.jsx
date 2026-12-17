import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAdmin } from '../context.jsx';
import { downloadCsv, fmtDate, money, today } from '../utils.js';

/** Payments report: totals by payment method for a date range. */
export default function Payments() {
    const { notify } = useAdmin();
    const [sp, setSp] = useSearchParams();
    const [data, setData] = useState(null);
    const [form, setForm] = useState({ from: '', to: '', method: '' });

    useEffect(() => {
        api(`/payments?${sp}`).then(d => {
            setData(d);
            setForm({ from: d.from, to: d.to, method: d.method });
        }).catch(e => notify(e.message, 'err'));
    }, [sp]);

    if (!data) return <p className="muted">Loading…</p>;
    const t = today();
    const go = (from, to, method) => setSp(new URLSearchParams(method ? { from, to, method } : { from, to }));

    return (
        <>
            <form className="toolbar filters" onSubmit={e => { e.preventDefault(); go(form.from, form.to, form.method); }}>
                <label>From <input type="date" value={form.from} onChange={e => setForm({ ...form, from: e.target.value })} /></label>
                <label>To <input type="date" value={form.to} onChange={e => setForm({ ...form, to: e.target.value })} /></label>
                <label>Method
                    <select value={form.method} onChange={e => setForm({ ...form, method: e.target.value })}>
                        <option value="">All methods</option>
                        {data.methods.map(p => <option key={p.id}>{p.name}</option>)}
                    </select>
                </label>
                <button className="btn primary"><i className="ri-filter-3-line" /> Show</button>
                <button type="button" className="btn" onClick={() => go(t, t)}>Today</button>
                <button type="button" className="btn" onClick={() => go(t.slice(0, 8) + '01', t)}>This month</button>
                <button type="button" className="btn" disabled={!data.rows.length} title="Download for Excel" onClick={() => downloadCsv(`payments-${data.from}-to-${data.to}.csv`, [
                    ['Date', p => p.paid_on], ['Member', p => p.full_name], ['Phone', p => p.phone], ['Sports', p => p.plan],
                    ['Months', p => p.months], ['Method', p => p.method], ['Reference', p => p.reference], ['Amount', p => p.amount],
                ], data.rows)}><i className="ri-file-excel-2-line" /> Export</button>
            </form>

            <div className="stats">
                <div className="stat green"><i className="ri-money-dollar-circle-line" /><div><b>{money(data.grand)}</b><span>Total received</span></div></div>
                {data.byMethod.map(x => (
                    <a key={x.method} className="stat" href="#" onClick={e => { e.preventDefault(); go(data.from, data.to, x.method); }}>
                        <i className="ri-wallet-3-line" /><div><b>{money(x.total)}</b><span>{x.method} · {x.n}</span></div>
                    </a>
                ))}
            </div>

            <div className="card table-card">
                <table>
                    <thead><tr><th>Date</th><th>Member</th><th>Sports</th><th>Months</th><th>Method</th><th>Reference</th><th className="right">Amount</th></tr></thead>
                    <tbody>
                        {data.rows.length === 0 && <tr><td colSpan="7" className="empty">No payments in this period.</td></tr>}
                        {data.rows.map(p => (
                            <tr key={p.id}>
                                <td className="nowrap">{fmtDate(p.paid_on)}</td>
                                <td><Link to={`/member/${p.member_id}`}><b>{p.full_name}</b></Link><small>{p.phone}</small></td>
                                <td><small>{p.plan}</small></td>
                                <td>{p.months}</td>
                                <td><span className="pill grey">{p.method}</span></td>
                                <td>{p.reference}</td>
                                <td className="right nowrap"><b>{money(p.amount)}</b></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
}
