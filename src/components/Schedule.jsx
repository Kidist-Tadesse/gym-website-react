import { useState } from 'react';
import { SCHEDULE } from '../data.js';
import { useUI } from '../context.jsx';

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const today = DAYS[new Date().getDay()];

export default function Schedule() {
    const [day, setDay] = useState(today);
    const { selectPlan } = useUI();
    const items = SCHEDULE[day] || [];

    return (
        <section id="schedule" className="section">
            <div className="container">
                <div className="text-center" data-aos="fade-up">
                    <span className="section-tag">Timetable</span>
                    <h2 className="section-title">Class <span className="text-gradient">Schedule</span></h2>
                </div>
                <div className="schedule-tabs" data-aos="fade-up">
                    {ORDER.map(d => (
                        <button key={d} className={`${d === day ? 'active' : ''} ${d === today ? 'today' : ''}`} onClick={() => setDay(d)}>
                            {d.charAt(0).toUpperCase() + d.slice(1)}
                        </button>
                    ))}
                </div>
                <div className="schedule-list" data-aos="fade-up">
                    {items.length === 0 && <div className="schedule-empty">No classes on this day. The gym floor is open as usual.</div>}
                    {items.map(([time, cls, coach], i) => (
                        <div className="schedule-row" style={{ animationDelay: `${i * 70}ms` }} key={day + i}>
                            <span className="time"><i className="ri-time-line" /> {time}</span>
                            <span className="cls">{cls}</span>
                            <span className="coach"><i className="ri-user-line" /> {coach}</span>
                            <a href="#join" className="btn btn-outline" onClick={() => selectPlan('Free Trial', `${cls} (${day.toUpperCase()} ${time})`)}>Book</a>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
