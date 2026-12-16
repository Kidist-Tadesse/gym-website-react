/** SMS log + manual actions. Only mounted when smsEnabled is true in config.js. */
import cfg from '../config.js';
import { db } from '../db.js';
import { normalizePhone, requireLogin, sendSms, runReminders } from '../lib.js';

export default function smsRoutes(r) {

    r.get('/sms-log', requireLogin, (req, res) => {
        const rows = db.prepare(`SELECT l.*, m.full_name FROM sms_log l LEFT JOIN members m ON m.id = l.member_id
            ORDER BY l.id DESC LIMIT 200`).all();
        res.json({
            rows,
            rules: {
                before: cfg.remindDaysBefore > 0 ? cfg.remindDaysBefore : 0,
                onDue: cfg.remindOnDueDate !== false,
                after: cfg.remindDaysAfter > 0 ? cfg.remindDaysAfter : 0,
                receipt: !!cfg.sendReceiptSms,
            },
        });
    });

    r.post('/sms/test', requireLogin, async (req, res) => {
        const phone = normalizePhone(req.body?.phone);
        if (!phone) return res.status(422).json({ ok: false, error: 'Enter a valid phone number for the test.' });
        const ok = await sendSms(null, phone, `Test SMS from ${cfg.gymName} admin panel.`, 'test');
        res.json({ ok, message: ok ? `Test SMS sent to ${phone}.` : 'Test SMS failed – see the log below (hover the status).' });
    });

    r.post('/sms/run', requireLogin, async (req, res) => {
        const x = await runReminders();
        res.json({ ok: !x.failed, message: `Reminders: ${x.sent} sent, ${x.skipped} already sent before, ${x.failed} failed.` });
    });
}
