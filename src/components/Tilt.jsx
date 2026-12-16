import { useRef } from 'react';
import { isTouch } from '../hooks/hooks.js';

/** Wrapper that tilts its content in 3D toward the mouse (desktop only). */
export default function Tilt({ className = '', style, children, as: Tag = 'div' }) {
    const ref = useRef(null);
    const touch = isTouch();

    const onMove = e => {
        if (touch) return;
        const el = ref.current;
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-6px)`;
    };
    const onLeave = () => { if (ref.current) ref.current.style.transform = ''; };

    return (
        <Tag ref={ref} className={`tilt ${className}`} style={style} onMouseMove={onMove} onMouseLeave={onLeave}>
            {children}
        </Tag>
    );
}
