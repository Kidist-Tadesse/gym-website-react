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
    if (d < 0) return ['red', `${-d} day${d === -1 ? '' : 's'} overdue`];
    if (d === 0) return ['amber', 'Due today'];
    if (d <= 7) return ['amber', d === 1 ? 'Due tomorrow' : `Due in ${d} days`];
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

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-03" -> "Mar" (or "Mar 2026" with year). */
export const monthName = (ym, year = false) => `${MONTHS[Number(ym.slice(5, 7)) - 1]}${year ? ' ' + ym.slice(0, 4) : ''}`;

/** Short money for charts: 12,500 -> 12.5K */
export function shortMoney(n) {
    n = Number(n) || 0;
    if (n >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
    if (n >= 1e3) return `${+(n / 1e3).toFixed(1)}K`;
    return String(Math.round(n));
}

/** Download rows as a CSV file that opens in Excel. columns: [[header, row => value], ...] */
export function downloadCsv(filename, columns, rows) {
    const cell = v => {
        const s = String(v ?? '');
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [columns.map(c => cell(c[0])).join(','), ...rows.map(r => columns.map(c => cell(c[1](r))).join(','))];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
