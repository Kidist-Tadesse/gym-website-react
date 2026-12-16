import { Fragment } from 'react';
import { MARQUEE } from '../data.js';

export default function Marquee() {
    // The list is rendered twice so the scrolling loop is seamless
    const items = [...MARQUEE, ...MARQUEE];
    return (
        <div className="marquee">
            <div className="marquee-track">
                {items.map((t, i) => (
                    <Fragment key={i}><span>{t}</span><i className="ri-star-fill" /></Fragment>
                ))}
            </div>
        </div>
    );
}
