import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const file = path.join(ROOT, 'config.js');
if (!fs.existsSync(file)) {
    fs.copyFileSync(path.join(ROOT, 'config.sample.js'), file);
    console.log('Created config.js from config.sample.js – edit it with your own settings.');
}

const cfg = (await import(pathToFileURL(file).href)).default;

// All dates are in the gym's local time
process.env.TZ = cfg.timezone || 'Africa/Addis_Ababa';
cfg.basePath = (cfg.basePath || '').replace(/\/+$/, '');
cfg.sms = cfg.sms || { dryRun: true };
cfg.templates = cfg.templates || {};

export default cfg;
