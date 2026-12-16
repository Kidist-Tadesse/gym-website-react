/**
 * Send today's SMS payment reminders, then exit.
 * Use it as a daily cPanel cron job (see README), or run: npm run reminders
 */
import { runReminders } from './src/lib.js';

const x = await runReminders();
console.log(`${new Date().toLocaleString()} reminders: sent=${x.sent} skipped=${x.skipped} failed=${x.failed}`);
