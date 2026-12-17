import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAdmin } from '../context.jsx';
import { fmtDate, money, today } from '../utils.js';

const calc = (fee, months, discounts) => Math.round(fee * months * (1 - discounts[months] / 100) / 10) * 10;

export default function Pay() {
    const { id } = useParams();
    const nav = useNavigate();
    const { notify } = useAdmin();

    const [info, setInfo] = useState(null);
    const [months, setMonths] = useState('1');
    const [amount, setAmount] = useState('');
    const [method, setMethod] = useState('');
    const [reference, setReference] = useState('');
    const [paidOn, setPaidOn] = useState(today());
    const [receipt, setReceipt] = useState(true);
    const [errors, setErrors] = useState([]);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        api(`/members/${id}/pay-info`).then(d => {
            setInfo(d);
            setMethod(d.methods[0]?.name || '');
            setAmount(calc(Number(d.member.monthly_fee), 1, d.discounts));
        }).catch(e => { notify(e.message, 'err'); nav('/members'); });
    }, [id]);

    if (!info) return <p className="muted">Loading…</p>;
    const { member: m, sports, methods, isFirst, dues, discounts, canReceiptSms } = info;
    const needsRef = !!methods.find(x => x.name === method)?.needs_ref;

    const changeMonths = v => { setMonths(v); setAmount(calc(Number(m.monthly_fee), Number(v), discounts)); };

    const submit = async e => {
        e.preventDefault();
        setBusy(true);
        setErrors([]);
        try {
            const r = await api(`/members/${id}/payments`, {
                method: 'POST',
                body: { months: Number(months), amount: Number(amount), method, reference, paid_on: paidOn, send_receipt: receipt },
            });
            notify(r.message);
            nav('/members');
        } catch (err) {
            setErrors(err.errors);
        } finally {
            setBusy(false);
        }
    };

    return (
        <form className="card form narrow" onSubmit={submit}>
            <h2>Record payment</h2>
            {errors.map(x => <div className="flash err" key={x}>{x}</div>)}
            <p className="muted"><b>{m.full_name}</b> · {m.phone} · {isFirst ? 'first payment' : `currently due ${fmtDate(m.expiry_date)}`}</p>

            {sports.length > 0 && (
                <table className="breakdown">
                    <tbody>
                        {sports.map(s => [
                            <tr key={s.id}><td>{s.name}</td><td className="right">{money(s.fee)}</td></tr>,
                            s.needs_rent ? <tr className="sub" key={`${s.id}r`}><td>+ {s.rent_item || 'Rent'} rent</td><td className="right">{money(s.rent_fee)}</td></tr> : null,
                        ])}
                        <tr className="total"><td>Monthly fee</td><td className="right">{money(m.monthly_fee)}</td></tr>
                    </tbody>
                </table>
            )}

            <div className="row">
                <label>Period
                    <select value={months} onChange={e => changeMonths(e.target.value)}>
                        {Object.entries(discounts).map(([mo, off]) => (
                            <option key={mo} value={mo}>{mo} month{mo > 1 ? 's' : ''}{off ? ` (-${off}%)` : ''}</option>
                        ))}
                    </select>
                </label>
                <label>Amount paid (ETB)
                    <input type="number" min="0" step="10" required value={amount} onChange={e => setAmount(e.target.value)} />
                </label>
            </div>

            <label>Payment method</label>
            <div className="methods">
                {methods.map(p => (
                    <label className="method" key={p.id}>
                        <input type="radio" name="method" value={p.name} checked={method === p.name} onChange={() => setMethod(p.name)} />
                        <span>{p.name}</span>
                    </label>
                ))}
                {methods.length === 0 && <p className="muted">No payment methods. <Link to="/settings">Add them in Settings</Link>.</p>}
            </div>

            <div className="row">
                {needsRef
                    ? <label>Transaction / receipt number
                        <input value={reference} onChange={e => setReference(e.target.value)} maxLength={80} required placeholder="e.g. Telebirr ID or bank ref" />
                      </label>
                    : <label>Reference (optional)
                        <input value={reference} onChange={e => setReference(e.target.value)} maxLength={80} />
                      </label>}
                <label>Paid on<input type="date" value={paidOn} onChange={e => setPaidOn(e.target.value)} /></label>
            </div>

            {canReceiptSms && <label className="check"><input type="checkbox" checked={receipt} onChange={e => setReceipt(e.target.checked)} /> Send thank-you SMS</label>}
            <p className="muted">Next payment will be due on {fmtDate(dues[months])}</p>
            <div className="form-actions">
                <button className="btn green" disabled={busy}><i className="ri-check-line" /> Save payment</button>
                <Link to="/members" className="btn">Cancel</Link>
            </div>
        </form>
    );
}
