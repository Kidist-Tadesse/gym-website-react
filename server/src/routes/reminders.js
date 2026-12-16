/**
 * Payment reminders shown in the admin panel (no SMS needed).
 * Staff see who must pay, call or WhatsApp them, then click "Mark as reminded".
 */
import cfg from '../config.js';
import { db } from '../db.js';
import { daysUntil, nowLocal, reminderList, renderSms, getMember, requireLogin } from '../lib.js';

export default function reminderRoutes(r) {

    r.get('/reminders', requireLogin, (req, res) => {
        const list = reminderList().map(m => {
            const d = daysUntil(m.expiry_date);
            return { ...m, days: d, wa_text: renderSms(d < 0 ? 'overdue' : d === 0 ? 'due' : 'before', m) };
        });
        res.json({ list, reminderDays: Number(cfg.reminderDaysBefore ?? 3) });
    });

    r.post('/reminders/:id/mark', requireLogin, (req, res) => {
        const m = getMember(req.params.id);
        if (!m) return res.status(404).json({ ok: false, error: 'Member not found' });
        db.prepare(`INSERT INTO reminder_marks (member_id, due_date, marked_at, marked_by) VALUES (?,?,?,?)
            ON CONFLICT(member_id, due_date) DO UPDATE SET marked_at = excluded.marked_at, marked_by = excluded.marked_by`)
            .run(m.id, m.expiry_date, nowLocal(), req.session.user ?? null);
        res.json({ ok: true, message: `${m.full_name} marked as reminded.` });
    });

    r.delete('/reminders/:id/mark', requireLogin, (req, res) => {
        const m = getMember(req.params.id);
        if (m) db.prepare('DELETE FROM reminder_marks WHERE member_id = ? AND due_date = ?').run(m.id, m.expiry_date);
        res.json({ ok: true });
    });
}
