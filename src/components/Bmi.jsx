import { useState } from 'react';

const ROWS = [['Below 18.5', 'Underweight'], ['18.5 – 24.9', 'Healthy'], ['25.0 – 29.9', 'Overweight'], ['30.0 and above', 'Obese']];

function classify(bmi) {
    if (bmi < 18.5) return [0, 'Underweight', 'Our strength program can help you build healthy muscle.'];
    if (bmi < 25) return [1, 'Healthy', 'Great! Keep it up with regular training.'];
    if (bmi < 30) return [2, 'Overweight', 'Cardio and HIIT classes will help you get back on track.'];
    return [3, 'Obese', 'A personal trainer can build a safe plan just for you.'];
}

export default function Bmi() {
    const [height, setHeight] = useState(170);
    const [weight, setWeight] = useState(70);

    const bmi = weight / Math.pow(height / 100, 2);
    const [row, status, tip] = classify(bmi);
    const pointer = Math.min(Math.max((bmi - 15) / 25, 0), 1) * 100;

    return (
        <section id="bmi" className="section">
            <div className="container">
                <div className="row g-5 align-items-center">
                    <div className="col-lg-6" data-aos="fade-right">
                        <span className="section-tag">Check Yourself</span>
                        <h2 className="section-title text-start">BMI <span className="text-gradient">Calculator</span></h2>
                        <p className="text-gray mb-4">Move the sliders and see your Body Mass Index update instantly.</p>
                        <div className="bmi-box">
                            <label className="range-label" htmlFor="bmiH">Height <strong>{height} cm</strong></label>
                            <input id="bmiH" type="range" className="form-range" min="120" max="220" value={height} onChange={e => setHeight(+e.target.value)} />
                            <label className="range-label" htmlFor="bmiW">Weight <strong>{weight} kg</strong></label>
                            <input id="bmiW" type="range" className="form-range" min="30" max="180" value={weight} onChange={e => setWeight(+e.target.value)} />
                            <div className="bmi-meter">
                                <div className="bmi-bar"><span className="bmi-pointer" style={{ left: `${pointer}%` }} /></div>
                                <div className="bmi-scale"><span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span></div>
                            </div>
                            <div className="bmi-result">
                                Your BMI is <strong>{bmi.toFixed(1)}</strong> (<b>{status}</b>)<br />
                                <span className="text-gray">{tip}</span>
                            </div>
                        </div>
                    </div>
                    <div className="col-lg-6" data-aos="fade-left">
                        <table className="bmi-table">
                            <thead><tr><th>BMI</th><th>Status</th></tr></thead>
                            <tbody>
                                {ROWS.map(([range, label], i) => (
                                    <tr key={label} className={i === row ? 'highlight' : ''}><td>{range}</td><td>{label}</td></tr>
                                ))}
                            </tbody>
                        </table>
                        <a href="#join" className="btn btn-primary mt-4"><i className="ri-user-heart-line" /> Get a Free Body Assessment</a>
                    </div>
                </div>
            </div>
        </section>
    );
}
