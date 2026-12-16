import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAdmin } from '../context.jsx';
import { waLink } from '../utils.js';

const LABEL = { new: ['New', 'amber'], contacted: ['Contacted', 'blue'], joined: ['Joined', 'green'] };

/** People who filled in "Book your free trial" on the website. */
export default function Requests() {
    const { notify, refreshCounts } = useAdmin();
    const [filter, setFilter] = useState('new');
    const [data, setData] = useState(null);

    const load = useCallback(() => api(`/requests?f=${filter}`).then(setData).catch(e => notify(e.message, 'err')), [filter]);
    useEffect(() => { load(); }, [load]);

    const act = async (fn, okMsg) => {
        try { await fn(); if (okMsg) notify(okMsg); await load(); refreshCounts(); }
        catch (e) { notify(e.message, 'err'); }
    };

    if (!data) return <p className="muted">Loading…</p>;

    return (
        <>
            <div className="rem-head">
                <h2><i className="ri-inbox-line" /> Website requests</h2>
                <p className="muted">
                    People who filled in the “Book your free trial” form on the website. {data.open ? <><b>{data.open}</b> new.</> : 'No new requests.'}{' '}
                    Call or WhatsApp them, then click <b>Contacted</b>, or <b>Register member</b> if they join.
                </p>
            </div>
            <div className="toolbar">
                <div className="tabs">
                    <a href="#" className={filter === 'new' ? 'on' : ''} onClick={e => { e.preventDefault(); setFilter('new'); }}>Open</a>
                    <a href="#" className={filter === 'all' ? 'on' : ''} onClick={e => { e.preventDefault(); setFilter('all'); }}>All</a>
                </div>
            </div>
            <div className="card">
                {data.rows.length === 0 && <p className="muted">Nothing here yet.</p>}
                {data.rows.map(l => {
                    const [txt, cls] = LABEL[l.status];
                    const wa = waLink(l.phone);
                    return (
                        <div className={`rem ${l.status === 'joined' ? 'done' : ''}`} key={l.id}>
                            <div className="rem-who">
                                <b>{l.name}</b> <span className={`pill ${cls}`}>{txt}</span>
                                <small>{l.plan} · {l.created_at.slice(0, 16)}{l.email ? ` · ${l.email}` : ''}</small>
                                {l.message && <small className="lead-msg">“{l.message}”</small>}
                            </div>
                            <div className="rem-due"><a href={`tel:${l.phone}`}><i className="ri-phone-line" /> {l.phone}</a></div>
                            <div className="rem-actions">
                                {wa && <a className="btn sm wa" href={wa} target="_blank" rel="noopener noreferrer" title="WhatsApp"><i className="ri-whatsapp-line" /></a>}
                                {l.status !== 'joined' && <Link className="btn sm green" to={`/member?lead=${l.id}`}><i className="ri-user-add-line" /> Register member</Link>}
                                {l.status === 'new' && <button className="btn sm primary" onClick={() => act(() => api(`/requests/${l.id}/contacted`, { method: 'POST' }))}><i className="ri-check-line" /> Contacted</button>}
                                <button className="btn sm" title="Delete" onClick={() => confirm('Delete this request?') && act(() => api(`/requests/${l.id}`, { method: 'DELETE' }), 'Request deleted.')}><i className="ri-delete-bin-line" /></button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </>
    );
}
