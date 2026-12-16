import cfg from '../config.js';
import { db, tx } from '../db.js';
import {
    SMS, fmtDate, today, addMonths, isYmd, paymentMethods, memberSports, getMember,
    requireLogin, sendSms, renderSms,
} from '../lib.js';

const DISCOUNT = { 1: 0, 3: 10, 6: 15, 12: 20 }; // same as the website pricing

export default function paymentRoutes(r) {

    /** Paid months start from the due date if it is still ahead (early payers keep
     *  their remaining days), otherwise from today (late payers start again today). */
    function baseDate(m) {
        const n = db.prepare('SELECT COUNT(*) AS n FROM payments WHERE member_id = ?').get(m.id).n;
        const t = today();
        return { isFirst: n === 0, base: m.expiry_date > t ? m.expiry_date : t };
    }

    r.get('/payment-methods', requireLogin, (req, res) => res.json({ methods: paymentMethods(false) }));

    /* ----- everything the "Record payment" screen needs ----- */
    r.get('/members/:id/pay-info', requireLogin, (req, res) => {
        const member = getMember(req.params.id);
        if (!member) return res.status(404).json({ ok: false, error: 'Member not found' });
        const { isFirst, base } = baseDate(member);
        const dues = Object.fromEntries(Object.keys(DISCOUNT).map(mo => [mo, addMonths(base, Number(mo))]));
        res.json({
            member, isFirst, dues, discounts: DISCOUNT,
            sports: [...memberSports(member.id).values()],
            methods: paymentMethods(),
            canReceiptSms: SMS && !!cfg.sendReceiptSms && !!member.sms_enabled,
        });
    });

    r.post('/members/:id/payments', requireLogin, async (req, res) => {
        const m = getMember(req.params.id);
        if (!m) return res.status(404).json({ ok: false, error: 'Member not found' });
        const b = req.body || {};
        const methods = new Map(paymentMethods().map(p => [p.name, p]));
        const form = {
            months: DISCOUNT[b.months] !== undefined ? Number(b.months) : 1,
            amount: Math.max(0, Number(b.amount) || 0),
            method: String(b.method || ''),
            reference: String(b.reference || '').trim().slice(0, 80),
            paid_on: isYmd(b.paid_on) ? b.paid_on : today(),
        };

        const errors = [];
        const pm = methods.get(form.method);
        if (!pm) errors.push('Choose a payment method.');
        else if (pm.needs_ref && !form.reference) errors.push(`Enter the transaction / receipt number for ${form.method}.`);
        if (form.amount <= 0) errors.push('Enter the amount paid.');
        if (errors.length) return res.status(422).json({ ok: false, errors });

        const newExpiry = addMonths(baseDate(m).base, form.months);
        tx(() => {
            db.prepare(`INSERT INTO payments (member_id, amount, months, method, reference, paid_on, new_expiry, created_at)
                VALUES (?,?,?,?,?,?,?,?)`).run(m.id, form.amount, form.months, form.method, form.reference || null, form.paid_on, newExpiry, today());
            db.prepare("UPDATE members SET expiry_date = ?, status = 'active' WHERE id = ?").run(newExpiry, m.id);
        });

        let message = `Payment saved (${form.method}). Next payment due: ${fmtDate(newExpiry)}.`;
        if (SMS && cfg.sendReceiptSms && m.sms_enabled && b.send_receipt) {
            const ok = await sendSms(m.id, m.phone, renderSms('receipt', { ...m, expiry_date: newExpiry }), 'receipt', newExpiry);
            message += ok ? ' Thank-you SMS sent.' : ' (Receipt SMS failed – see SMS log.)';
        }
        res.json({ ok: true, message, newExpiry });
    });

    /* ----- report: totals by method for a date range ----- */
    r.get('/payments', requireLogin, (req, res) => {
        const from = isYmd(req.query.from) ? req.query.from : today().slice(0, 8) + '01';
        const to = isYmd(req.query.to) ? req.query.to : today();
        const method = String(req.query.method || '');

        let where = 'p.paid_on BETWEEN ? AND ?';
        const args = [from, to];
        if (method) { where += ' AND p.method = ?'; args.push(method); }

        const rows = db.prepare(`SELECT p.*, m.full_name, m.phone, m.plan FROM payments p
            JOIN members m ON m.id = p.member_id WHERE ${where} ORDER BY p.paid_on DESC, p.id DESC LIMIT 1000`).all(...args);
        const byMethod = db.prepare(`SELECT p.method, COUNT(*) AS n, SUM(p.amount) AS total FROM payments p
            WHERE ${where} GROUP BY p.method ORDER BY total DESC`).all(...args);
        const grand = byMethod.reduce((s, x) => s + Number(x.total), 0);
        res.json({ from, to, method, rows, byMethod, grand, methods: paymentMethods(false) });
    });
}
