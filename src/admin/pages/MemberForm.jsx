import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAdmin } from '../context.jsx';
import { fmtDate, money, today } from '../utils.js';

const STATUSES = { active: 'Active', frozen: 'Frozen (no reminders)', cancelled: 'Cancelled' };

/** Register a new member, or edit one (route /member and /member/:id). */
export default function MemberForm() {
    const { id } = useParams();
    const [sp] = useSearchParams();
    const nav = useNavigate();
    const { notify } = useAdmin();

    const [sports, setSports] = useState(null);
    const [f, setF] = useState({ full_name: '', phone: '', start_date: today(), expiry_date: today(), status: 'active', sms_enabled: true, notes: '' });
    const [chosen, setChosen] = useState({});      // sportId -> { rent: true/false } (only ticked sports)
    const [fee, setFee] = useState(null);          // null = follow the calculated total
    const [history, setHistory] = useState([]);
    const [lead, setLead] = useState(0);
    const [errors, setErrors] = useState([]);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let alive = true;
        (async () => {
            try {
                const { sports: all } = await api('/sports');
                let member = null, picked = {};
                if (id) {
                    const d = await api(`/members/${id}`);
                    member = d.member;
                    setHistory(d.history);
                    d.sports.forEach(s => { picked[s.sport_id] = { rent: !!s.needs_rent }; });
                } else if (sp.get('lead')) {
                    const { lead: l } = await api(`/requests/${sp.get('lead')}`);
                    member = { full_name: l.name, phone: l.phone, notes: (l.message || '').slice(0, 255) };
                    setLead(l.id);
                }
                if (!alive) return;
                setSports(all);
                setChosen(picked);
                if (member) {
                    setF(old => ({
                        ...old, ...member,
                        sms_enabled: member.sms_enabled === undefined ? true : !!member.sms_enabled,
                        notes: member.notes || '',
                    }));
                    // A saved fee that differs from the calculated total = a discount: keep it
                    if (id) {
                        const t = totalOf(all, picked);
                        if (Number(member.monthly_fee) !== t) setFee(String(member.monthly_fee));
                    }
                }
            } catch (e) { notify(e.message, 'err'); nav('/members'); }
        })();
        return () => { alive = false; };
    }, [id]);

    if (!sports) return <p className="muted">Loading…</p>;

    const visible = sports.filter(s => s.is_active || chosen[s.id]);
    const total = totalOf(sports, chosen);
    const shownFee = fee ?? total;

    const setField = key => e => setF({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
    const toggle = s => setChosen(c => {
        const n = { ...c };
        n[s.id] ? delete n[s.id] : (n[s.id] = { rent: false });
        return n;
    });
    const setRent = (s, rent) => setChosen(c => ({ ...c, [s.id]: { rent } }));

    const submit = async e => {
        e.preventDefault();
        setBusy(true);
        setErrors([]);
        const body = {
            ...f, lead,
            monthly_fee: fee ?? '',
            sports: Object.entries(chosen).map(([sid, v]) => ({ id: Number(sid), rent: v.rent })),
        };
        try {
            const r = await api(id ? `/members/${id}` : '/members', { method: id ? 'PUT' : 'POST', body });
            if (id) { notify('Member updated.'); nav('/members'); }
            else { notify('Member registered. Now record the first payment.'); nav(`/pay/${r.id}`); }
        } catch (err) {
            setErrors(err.errors);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } finally {
            setBusy(false);
        }
    };

    const remove = async () => {
        if (!confirm('Delete this member and all their history? This cannot be undone.')) return;
        await api(`/members/${id}`, { method: 'DELETE' });
        notify('Member deleted.');
        nav('/members');
    };

    return (
        <div className="grid-2">
            <form className="card form" onSubmit={submit}>
                <h2>{id ? 'Edit member' : 'Register new member'}</h2>
                {errors.map(x => <div className="flash err" key={x}>{x}</div>)}

                <div className="row">
                    <label>Full name<input value={f.full_name} onChange={setField('full_name')} required maxLength={100} /></label>
                    <label>Mobile number<input value={f.phone} onChange={setField('phone')} required placeholder="0911223344" /></label>
                </div>

                <fieldset className="sports">
                    <legend>Sports <small className="muted">(choose one or more)</small></legend>
                    {visible.length === 0 && <p className="muted">No sports yet. <Link to="/settings">Add sports in Settings</Link>.</p>}
                    {visible.map(s => {
                        const on = !!chosen[s.id];
                        return (
                            <div className={`sport-row ${on ? 'on' : ''}`} key={s.id}>
                                <label className="sport-pick">
                                    <input type="checkbox" checked={on} onChange={() => toggle(s)} />
                                    <span className="sport-name">{s.name}{!s.is_active && <small className="muted"> (inactive)</small>}</span>
                                    <span className="sport-fee">{money(s.monthly_fee)} / month</span>
                                </label>
                                {s.rent_item && (
                                    <div className="rent-ask">
                                        <span>Needs <b>{s.rent_item}</b> rent?</span>
                                        <label><input type="radio" name={`rent_${s.id}`} checked={!chosen[s.id]?.rent} onChange={() => setRent(s, false)} /> No</label>
                                        <label><input type="radio" name={`rent_${s.id}`} checked={!!chosen[s.id]?.rent} onChange={() => setRent(s, true)} /> Yes (+{money(s.rent_fee)} / month)</label>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                    <div className="sum">
                        <div>Calculated total: <b>{money(total)}</b> / month</div>
                        <label>Monthly fee to charge (ETB)
                            <input type="number" min="0" step="10" value={shownFee} onChange={e => setFee(e.target.value)} />
                        </label>
                        <small className="muted">Filled in automatically. Change it only if you give a discount.</small>
                    </div>
                </fieldset>

                <div className="row">
                    <label>Start date<input type="date" value={f.start_date} onChange={setField('start_date')} required /></label>
                    <label>Next payment due
                        <input type="date" value={f.expiry_date} onChange={setField('expiry_date')} required />
                        {!id && <small className="muted">New member: same as start date. It moves forward when you record the payment.</small>}
                    </label>
                </div>
                <div className="row">
                    <label>Status
                        <select value={f.status} onChange={setField('status')}>
                            {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                    </label>
                    <label className="check"><input type="checkbox" checked={f.sms_enabled} onChange={setField('sms_enabled')} /> Show in payment reminders</label>
                </div>
                <label>Notes<input value={f.notes} onChange={setField('notes')} maxLength={255} /></label>
                <div className="form-actions">
                    <button className="btn primary" disabled={busy}><i className="ri-save-line" /> {id ? 'Save' : 'Register & record payment'}</button>
                    <Link to="/members" className="btn">Cancel</Link>
                </div>
            </form>

            {id && (
                <div>
                    <div className="card">
                        <h3>Payment history</h3>
                        {history.length === 0 && <p className="muted">No payments recorded yet.</p>}
                        <ul className="history">
                            {history.map(p => (
                                <li key={p.id}><b>{money(p.amount)}</b> · {p.months} month(s) · <span className="pill grey">{p.method}</span>
                                    <small>{fmtDate(p.paid_on)} → valid until {fmtDate(p.new_expiry)}{p.reference ? ` · Ref: ${p.reference}` : ''}</small></li>
                            ))}
                        </ul>
                        <Link to={`/pay/${id}`} className="btn green"><i className="ri-money-dollar-circle-line" /> Record payment</Link>
                    </div>
                    <div className="card danger">
                        <h3>Delete member</h3>
                        <p className="muted">Tip: set status to "Cancelled" instead, to keep the history.</p>
                        <button className="btn red" onClick={remove}><i className="ri-delete-bin-line" /> Delete</button>
                    </div>
                </div>
            )}
        </div>
    );
}

/** Monthly total of the ticked sports (+ rent where asked). */
function totalOf(sports, chosen) {
    return sports.reduce((sum, s) => {
        const c = chosen[s.id];
        return c ? sum + Number(s.monthly_fee) + (c.rent && s.rent_item ? Number(s.rent_fee) : 0) : sum;
    }, 0);
}
