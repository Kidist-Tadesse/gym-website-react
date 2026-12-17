import { db } from '../db.js';
import { today, addDays, daysUntil, reminderCount, leadCount, requireLogin } from '../lib.js';

/** First day of the month `back` months before the month of ymd (YYYY-MM-01). */
function monthStart(ymd, back = 0) {
    const [y, m] = ymd.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 - back, 1));
    return d.toISOString().slice(0, 10);
}

export default function dashboardRoutes(r) {

    /* ----- everything the dashboard (admin home) shows, in one call ----- */
    r.get('/dashboard', requireLogin, (req, res) => {
        const t = today();
        const week = addDays(t, 7);
        const thisMonth = monthStart(t);
        const lastMonth = monthStart(t, 1);
        const sum = (from, to) => db.prepare(
            'SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS n FROM payments WHERE paid_on BETWEEN ? AND ?').get(from, to);

        const members = db.prepare(`SELECT
            COALESCE(SUM(status <> 'cancelled'), 0) AS total,
            COALESCE(SUM(status = 'active' AND expiry_date >= ?), 0) AS paidUp,
            COALESCE(SUM(status <> 'cancelled' AND expiry_date BETWEEN ? AND ?), 0) AS soon,
            COALESCE(SUM(status <> 'cancelled' AND expiry_date < ?), 0) AS overdue,
            COALESCE(SUM(status = 'frozen'), 0) AS frozen,
            COALESCE(SUM(status <> 'cancelled' AND created_at >= ?), 0) AS newThisMonth,
            COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN monthly_fee END), 0) AS monthlyValue
            FROM members`).get(t, t, week, t, thisMonth);

        // Money still owed by overdue members (one month's fee each)
        const owed = db.prepare(`SELECT COALESCE(SUM(monthly_fee), 0) AS v FROM members
            WHERE status <> 'cancelled' AND expiry_date < ?`).get(t).v;

        // Last 12 months of income, oldest first (months with no payment show 0)
        const rows = db.prepare(`SELECT substr(paid_on, 1, 7) AS ym, SUM(amount) AS total, COUNT(*) AS n
            FROM payments WHERE paid_on >= ? GROUP BY ym`).all(monthStart(t, 11));
        const byYm = new Map(rows.map(x => [x.ym, x]));
        const revenue = Array.from({ length: 12 }, (_, i) => {
            const ym = monthStart(t, 11 - i).slice(0, 7);
            const x = byYm.get(ym);
            return { ym, total: x ? Number(x.total) : 0, n: x ? x.n : 0 };
        });

        // New members per month (same 12 months)
        const joinRows = db.prepare(`SELECT substr(created_at, 1, 7) AS ym, COUNT(*) AS n FROM members
            WHERE created_at >= ? GROUP BY ym`).all(monthStart(t, 11));
        const joins = new Map(joinRows.map(x => [x.ym, x.n]));
        revenue.forEach(x => { x.joined = joins.get(x.ym) || 0; });

        const bySport = db.prepare(`SELECT s.id, s.name, COUNT(m.id) AS n,
                COALESCE(SUM(CASE WHEN m.id IS NOT NULL THEN ms.fee + ms.rent_fee * ms.needs_rent END), 0) AS value
            FROM sports s
            LEFT JOIN member_sports ms ON ms.sport_id = s.id
            LEFT JOIN members m ON m.id = ms.member_id AND m.status <> 'cancelled'
            GROUP BY s.id HAVING n > 0 ORDER BY n DESC, s.name`).all();

        const byMethod = db.prepare(`SELECT method, COUNT(*) AS n, SUM(amount) AS total FROM payments
            WHERE paid_on BETWEEN ? AND ? GROUP BY method ORDER BY total DESC`).all(thisMonth, t);

        const recentPayments = db.prepare(`SELECT p.id, p.member_id, p.amount, p.months, p.method, p.paid_on, m.full_name
            FROM payments p JOIN members m ON m.id = p.member_id ORDER BY p.paid_on DESC, p.id DESC LIMIT 6`).all();

        const dueSoon = db.prepare(`SELECT id, full_name, phone, plan, monthly_fee, expiry_date FROM members
            WHERE status <> 'cancelled' AND expiry_date <= ? ORDER BY expiry_date LIMIT 8`).all(week)
            .map(m => ({ ...m, days: daysUntil(m.expiry_date) }));

        const newLeads = db.prepare(`SELECT id, name, phone, plan, created_at FROM leads
            WHERE status = 'new' ORDER BY created_at DESC LIMIT 5`).all();

        res.json({
            today: t,
            members, owed,
            income: { today: sum(t, t), month: sum(thisMonth, t), lastMonth: sum(lastMonth, addDays(thisMonth, -1)) },
            revenue, bySport, byMethod, recentPayments, dueSoon, newLeads,
            counts: { reminders: reminderCount(), leads: leadCount() },
        });
    });
}
