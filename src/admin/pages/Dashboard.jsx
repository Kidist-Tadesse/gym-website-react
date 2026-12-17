import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAdmin } from '../context.jsx';
import { fmtDate, memberState, money, monthName, num, shortMoney, waLink } from '../utils.js';

/** Admin home: the numbers that matter today, at a glance. */
export default function Dashboard() {
    const { me, notify } = useAdmin();
    const [d, setD] = useState(null);

    useEffect(() => { api('/dashboard').then(setD).catch(e => notify(e.message, 'err')); }, []);
    if (!d) return <p className="muted">Loading…</p>;

    const { members: m, income } = d;
    const change = income.lastMonth.total > 0
        ? Math.round(((income.month.total - income.lastMonth.total) / income.lastMonth.total) * 100)
        : null;
    const hour = new Date().getHours();
    const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

    return (
        <>
            <div className="page-head">
                <div>
                    <h1>{hello}, {me.user}</h1>
                    <p className="muted">Here is how {me.gymName} is doing today · {fmtDate(d.today)}</p>
                </div>
                <div className="head-actions">
                    <Link to="/member" className="btn primary"><i className="ri-user-add-line" /> Register member</Link>
                    <Link to="/members?f=overdue" className="btn"><i className="ri-money-dollar-circle-line" /> Take payment</Link>
                </div>
            </div>

            <div className="kpis">
                <Kpi icon="ri-money-dollar-circle-line" tone="red" label="Income this month" value={money(income.month.total)}
                    foot={change === null ? `${income.month.n} payments` : <Trend pct={change} text="vs last month" />} to="/payments" />
                <Kpi icon="ri-calendar-check-line" tone="green" label="Income today" value={money(income.today.total)}
                    foot={`${income.today.n} payment${income.today.n === 1 ? '' : 's'}`} to={`/payments?from=${d.today}&to=${d.today}`} />
                <Kpi icon="ri-team-line" tone="blue" label="Active members" value={num(m.total)}
                    foot={`+${m.newThisMonth} joined this month`} to="/members" />
                <Kpi icon="ri-error-warning-line" tone="amber" label="Overdue" value={num(m.overdue)}
                    foot={`${money(d.owed)} not collected`} to="/members?f=overdue" />
            </div>

            <div className="dash-grid">
                <section className="card chart-card">
                    <div className="card-head">
                        <h3><i className="ri-bar-chart-2-line" /> Income – last 12 months</h3>
                        <Link to="/payments" className="more">Report <i className="ri-arrow-right-s-line" /></Link>
                    </div>
                    <RevenueChart data={d.revenue} />
                </section>

                <section className="card">
                    <div className="card-head"><h3><i className="ri-pie-chart-2-line" /> Membership health</h3></div>
                    <Donut parts={[
                        { label: 'Paid up', value: Math.max(0, m.total - m.overdue - m.soon), color: 'var(--green)' },
                        { label: 'Due in 7 days', value: m.soon, color: 'var(--amber)' },
                        { label: 'Overdue', value: m.overdue, color: 'var(--red)' },
                    ]} center={num(m.total)} sub="members" />
                    <p className="muted small center">Expected monthly fees: <b>{money(m.monthlyValue)}</b>{m.frozen > 0 && <> · {m.frozen} frozen</>}</p>
                </section>

                <section className="card list-card">
                    <div className="card-head">
                        <h3><i className="ri-alarm-warning-line" /> Due & overdue</h3>
                        <Link to="/reminders" className="more">Reminders {d.counts.reminders > 0 && <span className="badge">{d.counts.reminders}</span>}</Link>
                    </div>
                    {d.dueSoon.length === 0 ? <p className="muted empty-note"><i className="ri-checkbox-circle-line" /> Everyone is paid up.</p> : (
                        <ul className="mini-list">
                            {d.dueSoon.map(x => {
                                const [cls, txt] = memberState(x);
                                const wa = waLink(x.phone);
                                return (
                                    <li key={x.id}>
                                        <span className="avatar">{initials(x.full_name)}</span>
                                        <div className="ml-main"><b>{x.full_name}</b><small>{x.plan} · {money(x.monthly_fee)}</small></div>
                                        <span className={`pill ${cls}`}>{txt}</span>
                                        <div className="ml-actions">
                                            {wa && <a className="btn sm wa" href={wa} target="_blank" rel="noreferrer" title="WhatsApp"><i className="ri-whatsapp-line" /></a>}
                                            <Link to={`/pay/${x.id}`} className="btn sm green" title="Record payment"><i className="ri-money-dollar-circle-line" /></Link>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>

                <section className="card">
                    <div className="card-head">
                        <h3><i className="ri-run-line" /> Members by sport</h3>
                        <Link to="/settings" className="more">Sports <i className="ri-arrow-right-s-line" /></Link>
                    </div>
                    {d.bySport.length === 0 ? <p className="muted">No members yet.</p> : (
                        <ul className="hbars">
                            {d.bySport.map(s => (
                                <li key={s.id}>
                                    <Link to={`/members?sport=${s.id}`}>
                                        <span className="hb-label">{s.name}</span>
                                        <span className="hb-val">{s.n}</span>
                                        <span className="hb-track"><span style={{ width: `${(s.n / d.bySport[0].n) * 100}%` }} /></span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="card list-card">
                    <div className="card-head">
                        <h3><i className="ri-history-line" /> Recent payments</h3>
                        <Link to="/payments" className="more">All <i className="ri-arrow-right-s-line" /></Link>
                    </div>
                    {d.recentPayments.length === 0 ? <p className="muted empty-note">No payments recorded yet.</p> : (
                        <ul className="mini-list">
                            {d.recentPayments.map(p => (
                                <li key={p.id}>
                                    <span className="avatar green">{initials(p.full_name)}</span>
                                    <div className="ml-main">
                                        <Link to={`/member/${p.member_id}`}><b>{p.full_name}</b></Link>
                                        <small>{fmtDate(p.paid_on)} · {p.method} · {p.months} mo</small>
                                    </div>
                                    <b className="amount">{money(p.amount)}</b>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="card">
                    <div className="card-head"><h3><i className="ri-wallet-3-line" /> This month by method</h3></div>
                    {d.byMethod.length === 0 ? <p className="muted">No payments this month yet.</p> : (
                        <ul className="hbars">
                            {d.byMethod.map(x => (
                                <li key={x.method}>
                                    <Link to={`/payments?method=${encodeURIComponent(x.method)}`}>
                                        <span className="hb-label">{x.method} <small>· {x.n}</small></span>
                                        <span className="hb-val">{money(x.total)}</span>
                                        <span className="hb-track"><span className="alt" style={{ width: `${(x.total / d.byMethod[0].total) * 100}%` }} /></span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                {d.newLeads.length > 0 && (
                    <section className="card list-card wide">
                        <div className="card-head">
                            <h3><i className="ri-inbox-line" /> New join requests from the website</h3>
                            <Link to="/requests" className="more">Open <i className="ri-arrow-right-s-line" /></Link>
                        </div>
                        <ul className="mini-list">
                            {d.newLeads.map(l => {
                                const wa = waLink(l.phone, `Hello ${l.name}, thank you for contacting ${me.gymName}!`);
                                return (
                                    <li key={l.id}>
                                        <span className="avatar blue">{initials(l.name)}</span>
                                        <div className="ml-main"><b>{l.name}</b><small>{l.phone}{l.plan && <> · {l.plan}</>} · {fmtDate(l.created_at)}</small></div>
                                        <div className="ml-actions">
                                            {wa && <a className="btn sm wa" href={wa} target="_blank" rel="noreferrer" title="WhatsApp"><i className="ri-whatsapp-line" /></a>}
                                            <a className="btn sm" href={`tel:${l.phone}`} title="Call"><i className="ri-phone-line" /></a>
                                            <Link to={`/member?lead=${l.id}`} className="btn sm primary" title="Register as member"><i className="ri-user-add-line" /></Link>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                )}
            </div>
        </>
    );
}

const initials = name => String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();

function Kpi({ icon, tone, label, value, foot, to }) {
    return (
        <Link to={to} className={`kpi ${tone}`}>
            <div className="kpi-top"><span>{label}</span><i className={icon} /></div>
            <b>{value}</b>
            <small>{foot}</small>
        </Link>
    );
}

function Trend({ pct, text }) {
    const up = pct >= 0;
    return <span className={`trend ${up ? 'up' : 'down'}`}><i className={up ? 'ri-arrow-up-line' : 'ri-arrow-down-line'} />{Math.abs(pct)}% <span>{text}</span></span>;
}

/** Simple bar chart (no chart library needed). Hover a bar for the exact amount. */
function RevenueChart({ data }) {
    const [hover, setHover] = useState(null);
    const max = Math.max(...data.map(x => x.total), 1);
    const total = data.reduce((s, x) => s + x.total, 0);
    const shown = hover ?? data.length - 1;
    const sel = data[shown];

    return (
        <div className="rev">
            <div className="rev-sum">
                <div><small>{monthName(sel.ym, true)}</small><b>{money(sel.total)}</b><small>{sel.n} payments · {sel.joined} joined</small></div>
                <div className="right"><small>12-month total</small><b>{money(total)}</b><small>avg {money(total / 12)} / month</small></div>
            </div>
            <div className="bars" onMouseLeave={() => setHover(null)}>
                {[1, .75, .5, .25].map(g => <span key={g} className="grid-line" style={{ bottom: `calc(26px + ${g} * (100% - 26px))` }}><em>{shortMoney(max * g)}</em></span>)}
                {data.map((x, i) => (
                    <button key={x.ym} type="button" className={`bar ${i === shown ? 'on' : ''}`}
                        onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} title={`${monthName(x.ym, true)}: ${money(x.total)}`}>
                        <span className="fill" style={{ height: `${Math.max(x.total / max * 100, x.total ? 2 : 0)}%` }} />
                        <span className="lbl">{monthName(x.ym)}</span>
                    </button>
                ))}
            </div>
        </div>
    );
}

/** Donut chart with legend. */
function Donut({ parts, center, sub }) {
    const total = parts.reduce((s, p) => s + p.value, 0);
    const R = 52, C = 2 * Math.PI * R;
    let offset = 0;
    return (
        <div className="donut">
            <svg viewBox="0 0 140 140" aria-hidden="true">
                <circle cx="70" cy="70" r={R} fill="none" stroke="#eef2f6" strokeWidth="18" />
                {total > 0 && parts.map(p => {
                    const len = (p.value / total) * C;
                    const el = <circle key={p.label} cx="70" cy="70" r={R} fill="none" stroke={p.color} strokeWidth="18"
                        strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)" />;
                    offset += len;
                    return el;
                })}
                <text x="70" y="68" textAnchor="middle" className="d-num">{center}</text>
                <text x="70" y="86" textAnchor="middle" className="d-sub">{sub}</text>
            </svg>
            <ul>
                {parts.map(p => (
                    <li key={p.label}><i style={{ background: p.color }} />{p.label}<b>{p.value}</b><span>{total ? Math.round(p.value / total * 100) : 0}%</span></li>
                ))}
            </ul>
        </div>
    );
}
