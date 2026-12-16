export const num = n => Math.round(Number(n) || 0).toLocaleString('en-US');
export const money = n => `${num(n)} ETB`;

export function fmtDate(ymd) {
    if (!ymd) return '-';
    const [y, m, d] = String(ymd).slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
}

const pad = n => String(n).padStart(2, '0');
export function today() {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** [css class, text] for a member row, from the days until the due date. */
export function memberState(m) {
    const d = m.days;
    if (m.status === 'cancelled') return ['grey', 'Cancelled'];
    if (m.status === 'frozen') return ['grey', 'Frozen'];
    if (d < 0) return ['red', `${-d} days overdue`];
    if (d === 0) return ['amber', 'Due today'];
    if (d <= 7) return ['amber', `Due in ${d} days`];
    return ['green', 'Paid up'];
}

/** Ethiopian mobile -> 2519XXXXXXXX (for wa.me links), or null. */
export function waNumber(p) {
    const d = String(p ?? '').replace(/\D+/g, '');
    let m;
    if ((m = d.match(/^251([79]\d{8})$/))) return '251' + m[1];
    if ((m = d.match(/^0([79]\d{8})$/))) return '251' + m[1];
    if ((m = d.match(/^([79]\d{8})$/))) return '251' + m[1];
    return null;
}
export const waLink = (phone, text) => {
    const n = waNumber(phone);
    return n ? `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}` : null;
};
