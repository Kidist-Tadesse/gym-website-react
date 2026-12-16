import { useState } from 'react';
import { BILLING, PLANS } from '../data.js';
import { useUI } from '../context.jsx';

export default function Pricing() {
    const [billing, setBilling] = useState(BILLING[0]);
    const { selectPlan } = useUI();

    return (
        <section id="pricing" className="section section-alt">
            <div className="container">
                <div className="text-center" data-aos="fade-up">
                    <span className="section-tag">Membership</span>
                    <h2 className="section-title">Choose Your <span className="text-gradient">Plan</span></h2>
                    <div className="billing-toggle">
                        {BILLING.map(b => (
                            <button key={b.label} className={b.label === billing.label ? 'active' : ''} onClick={() => setBilling(b)}>
                                {b.label} {b.discount > 0 && <em>-{b.discount}%</em>}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="row g-4 justify-content-center">
                    {PLANS.map((p, i) => {
                        const perMonth = Math.round(p.monthly * (1 - billing.discount / 100) / 10) * 10;
                        const save = (p.monthly - perMonth) * billing.months;
                        return (
                            <div className="col-lg-4 col-md-6" data-aos="fade-up" data-aos-delay={(i + 1) * 100} key={p.name}>
                                <div className={`price-card ${p.featured ? 'featured' : ''}`}>
                                    {p.featured && <div className="ribbon">Most Popular</div>}
                                    <div className="plan-icon"><i className={p.icon} /></div>
                                    <h5>{p.name}</h5>
                                    <div className="price">
                                        {/* key forces the "bump" animation each time the price changes */}
                                        <span className="amount bump" key={billing.label}>{perMonth.toLocaleString()}</span> <span className="per">ETB / month</span>
                                    </div>
                                    <div className="total">
                                        {billing.months > 1 && `${(perMonth * billing.months).toLocaleString()} ETB total · save ${save.toLocaleString()} ETB`}
                                    </div>
                                    <ul>
                                        {p.features.map(([f, yes]) => (
                                            <li key={f} className={yes ? '' : 'off'}><i className={yes ? 'ri-check-line' : 'ri-close-line'} /> {f}</li>
                                        ))}
                                    </ul>
                                    <a href="#join" className={`btn ${p.featured ? 'btn-primary' : 'btn-outline'} w-100`} onClick={() => selectPlan(p.name)}>Choose Plan</a>
                                </div>
                            </div>
                        );
                    })}
                </div>
                <p className="text-center text-gray mt-4"><i className="ri-graduation-cap-line" /> Student discount available. Bring your student ID.</p>
            </div>
        </section>
    );
}
