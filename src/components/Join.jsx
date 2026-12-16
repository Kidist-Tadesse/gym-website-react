import { useEffect, useState } from 'react';
import { GYM } from '../data.js';
import { useUI } from '../context.jsx';
import { whatsappLink } from '../hooks/hooks.js';

const EMPTY = { name: '', phone: '', email: '', plan: 'Free Trial', message: '', website: '' };

export default function Join() {
    const { toast, selection } = useUI();
    const [form, setForm] = useState(EMPTY);
    const [sending, setSending] = useState(false);

    // Pre-fill when a "Choose plan" / "Book" button was clicked somewhere on the page
    useEffect(() => {
        if (selection.n === 0) return;
        setForm(f => ({ ...f, plan: selection.plan, message: selection.message || f.message }));
    }, [selection]);

    const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }));

    const sendWhatsApp = e => {
        e.preventDefault();
        const msg = `Hello! I want to join.\nName: ${form.name || '-'}\nPhone: ${form.phone || '-'}\nPlan: ${form.plan}\n${form.message}`;
        window.open(whatsappLink(GYM.whatsapp, msg), '_blank', 'noopener');
    };

    const submit = async e => {
        e.preventDefault();
        setSending(true);
        try {
            // Saved by the server and shown in the admin panel under "Requests"
            const res = await fetch('/api/join', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });
            const data = await res.json();
            if (!res.ok || !data.ok) throw new Error(data.error || 'Failed');
            toast('Thank you! We will call you within 24 hours.');
            setForm(EMPTY);
        } catch {
            toast('Could not send right now. Please use WhatsApp or call us.', 'err');
        } finally {
            setSending(false);
        }
    };

    return (
        <section id="join" className="section join-section">
            <div className="container">
                <div className="row g-5 align-items-center">
                    <div className="col-lg-5" data-aos="fade-right">
                        <span className="section-tag light">Get Started</span>
                        <h2 className="section-title text-start text-white">Book Your Free Trial</h2>
                        <p className="text-white-75">Fill in the form and we will call you within 24 hours to schedule your free first session with a trainer. No commitment.</p>
                        <ul className="join-list">
                            <li><i className="ri-checkbox-circle-fill" /> Free 1-day gym access</li>
                            <li><i className="ri-checkbox-circle-fill" /> Body assessment with a coach</li>
                            <li><i className="ri-checkbox-circle-fill" /> Personalised workout tips</li>
                        </ul>
                    </div>
                    <div className="col-lg-7" data-aos="fade-left">
                        <form className="join-form" onSubmit={submit}>
                            <div className="row g-3">
                                <div className="col-md-6"><input className="form-control" placeholder="Full Name" required maxLength={80} value={form.name} onChange={set('name')} /></div>
                                <div className="col-md-6"><input type="tel" className="form-control" placeholder="Phone (e.g. 0911 223 344)" required maxLength={20} value={form.phone} onChange={set('phone')} /></div>
                                <div className="col-md-6"><input type="email" className="form-control" placeholder="Email (optional)" maxLength={100} value={form.email} onChange={set('email')} /></div>
                                <div className="col-md-6">
                                    <select className="form-select" value={form.plan} onChange={set('plan')}>
                                        <option value="Free Trial">Free Trial</option>
                                        <option value="Basic">Basic Plan</option>
                                        <option value="Standard">Standard Plan</option>
                                        <option value="Premium">Premium Plan</option>
                                    </select>
                                </div>
                                <div className="col-12"><textarea className="form-control" rows={4} placeholder="Your goal or question (optional)" maxLength={1000} value={form.message} onChange={set('message')} /></div>
                                {/* Honeypot field against spam bots: keep hidden */}
                                <input type="text" className="d-none" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
                                <div className="col-12 d-flex gap-3 flex-wrap">
                                    <button type="submit" className="btn btn-primary" disabled={sending}>
                                        {sending ? <><span className="spinner-border spinner-border-sm" /> Sending...</> : <><i className="ri-send-plane-line" /> Send Request</>}
                                    </button>
                                    <a href="#" className="btn btn-whatsapp" onClick={sendWhatsApp}><i className="ri-whatsapp-line" /> Send via WhatsApp</a>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </section>
    );
}
