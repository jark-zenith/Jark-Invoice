import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pg from 'pg';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { Pool } = pg;
const app = express();
const port = Number(process.env.PORT || 10000);
const jwtSecret = process.env.JWT_SECRET;
if (!process.env.DATABASE_URL || !jwtSecret) throw new Error('DATABASE_URL and JWT_SECRET are required.');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false },
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
const allowedOrigins = (process.env.CLIENT_ORIGIN || '').split(',').map((x) => x.trim()).filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || !allowedOrigins.length || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS.'));
  }
}));
app.use(express.json({ limit: '1mb' }));

const tables = {
  business_profiles: ['business_name','email','phone','address','logo_url','default_currency','invoice_prefix','payment_instructions','default_payment_terms'],
  clients: ['business_profile_id','client_name','company_name','email','phone','billing_address','notes','archived_at'],
  invoices: ['business_profile_id','client_id','invoice_number','issue_date','due_date','currency','status','notes','payment_instructions','business_name_snapshot','business_email_snapshot','business_phone_snapshot','business_address_snapshot','client_name_snapshot','client_company_snapshot','client_email_snapshot','client_address_snapshot','amount_paid'],
  invoice_items: ['invoice_id','description','quantity','unit_price','discount_rate','tax_rate','sort_order']
};
const filters = new Set(['id','business_profile_id','client_id','invoice_id','archived_at','status','issue_date','due_date','invoice_number']);
const ident = (s) => '"' + String(s).replaceAll('"','""') + "'";
const tokenFor = (user) => jwt.sign({ sub: user.id, email: user.email }, jwtSecret, { expiresIn: '7d' });
const publicUser = (u) => ({ id: u.id, email: u.email });

function auth(req, res, next) {
  const raw = req.headers.authorization || '';
  const token = raw.startsWith('Bearer ') ? raw.slice(7) : '';
  try {
    const decoded = jwt.verify(token, jwtSecret);
    req.user = { id: decoded.sub, email: decoded.email };
    next();
  } catch {
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  }
}
function logFailure(scope, e) { console.error('[Jark-Invoice]', scope, { code: e?.code || 'unknown', message: e?.message || 'Unknown error' }); }
function safeMessage(e) {
  if (e?.code === '23505') return 'That record already exists. Check the invoice number or business profile.';
  if (e?.code === '23503') return 'This record references a missing or inaccessible record.';
  if (e?.code === '23514' || e?.code === '22P02' || e?.code === '22007' || e?.code === '22003') return 'Some submitted values are invalid. Review the fields and try again.';
  return 'The request could not be completed. Please try again.';
}
function issueSession(user) {
  const token = tokenFor(user);
  return { access_token: token, token_type: 'bearer', expires_in: 604800, user: publicUser(user) };
}

app.get('/api/health', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.json({ ok: true, service: 'jark-invoice-api', database: 'connected' }); }
  catch { res.status(503).json({ ok: false, database: 'unavailable' }); }
});

app.post('/api/auth/signup', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
    return res.status(400).json({ error: 'Enter a valid email and a password with at least 8 characters.' });
  }
  try {
    const hash = await bcrypt.hash(password, 12);
    const result = await pool.query('INSERT INTO users(email,password_hash) VALUES($1,$2) RETURNING id,email', [email, hash]);
    res.status(201).json({ session: issueSession(result.rows[0]) });
  } catch (e) {
    logFailure('auth.signup', e);
    if (e?.code === '23505') return res.status(409).json({ error: 'An account with this email already exists. Sign in instead.' });
    res.status(500).json({ error: safeMessage(e) });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  try {
    const result = await pool.query('SELECT id,email,password_hash FROM users WHERE email=$1', [email]);
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ error: 'Email or password is incorrect.' });
    res.json({ session: issueSession(user) });
  } catch (e) { logFailure('auth.login', e); res.status(500).json({ error: safeMessage(e) }); }
});

app.get('/api/auth/me', auth, (req, res) => res.json({ user: req.user }));

app.use('/api/:table', auth, async (req, res) => {
  const table = req.params.table;
  const columns = tables[table];
  if (!columns) return res.status(404).json({ error: 'Unknown data collection.' });
  const userId = req.user.id;
  const values = [userId];
  const where = ['user_id = $1'];
  for (const [key, raw] of Object.entries(req.query)) {
    if (key.startsWith('eq.') || key.startsWith('is.') || key.startsWith('in.')) {
      const [op, field] = key.split('.', 2);
      if (!filters.has(field) && field !== 'user_id') return res.status(400).json({ error: 'Unsupported filter.' });
      if (field === 'user_id') {
        if (String(raw) !== userId) return res.json({ data: [] });
        continue;
      }
      if (op === 'is' && raw === 'null') where.push(ident(field) + ' IS NULL');
      else if (op === 'eq') { values.push(raw); where.push(ident(field) + ' = $' + values.length); }
      else if (op === 'in') {
        let list;
        try { list = JSON.parse(raw); } catch { list = []; }
        if (!Array.isArray(list) || list.length > 500) return res.status(400).json({ error: 'Invalid list filter.' });
        if (!list.length) where.push('FALSE');
        else { values.push(...list); where.push(ident(field) + ' IN (' + list.map((_,i) => '$' + (values.length-list.length+i+1)).join(',') + ')'); }
      }
    }
  }
  const order = String(req.query.order || '');
  let orderSql = '';
  if (order) {
    const [field, direction] = order.split('.');
    if (columns.includes(field) || ['created_at','updated_at','id','issue_date','client_name','sort_order'].includes(field)) {
      orderSql = ' ORDER BY ' + ident(field) + (direction === 'desc' ? ' DESC' : ' ASC');
    }
  }
  try {
    if (req.method === 'GET') {
      const result = await pool.query('SELECT * FROM ' + ident(table) + ' WHERE ' + where.join(' AND ') + orderSql, values);
      return res.json({ data: result.rows });
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      if (req.method === 'POST') {
        const rows = Array.isArray(req.body) ? req.body : [req.body];
        const output = [];
        for (const row of rows) {
          const fields = columns.filter((c) => Object.hasOwn(row || {}, c));
          if (!fields.length) throw new Error('No writable fields supplied.');
          const vals = [userId, ...fields.map((f) => row[f])];
          const sql = 'INSERT INTO ' + ident(table) + ' (user_id,' + fields.map(ident).join(',') + ') VALUES (' + vals.map((_,i) => '$' + (i+1)).join(',') + ') RETURNING *';
          const inserted = await client.query(sql, vals);
          output.push(inserted.rows[0]);
        }
        await client.query('COMMIT');
        return res.status(201).json({ data: output });
      }
      if (req.method === 'PATCH') {
        const fields = columns.filter((c) => Object.hasOwn(req.body || {}, c));
        if (!fields.length) throw new Error('No writable fields supplied.');
        const result = await client.query('SELECT * FROM ' + ident(table) + ' WHERE ' + where.join(' AND ') + ' FOR UPDATE', values);
        const updated = [];
        for (const old of result.rows) {
          const vals = fields.map((f) => req.body[f]);
          const setSql = fields.map((f,i) => ident(f) + ' = $' + (i+1)).join(',');
          vals.push(old.id, userId);
          const changed = await client.query('UPDATE ' + ident(table) + ' SET ' + setSql + ' WHERE id = $' + (vals.length-1) + ' AND user_id = $' + vals.length + ' RETURNING *', vals);
          if (table === 'invoices' && fields.includes('amount_paid')) {
            const delta = Number(changed.rows[0].amount_paid) - Number(old.amount_paid);
            if (delta > 0) await client.query('INSERT INTO payment_records(user_id,invoice_id,amount,notes) VALUES($1,$2,$3,$4)', [userId, old.id, delta, 'Manually recorded in Jark-Invoice']);
          }
          updated.push(changed.rows[0]);
        }
        await client.query('COMMIT');
        return res.json({ data: updated });
      }
      if (req.method === 'DELETE') {
        const deleted = await client.query('DELETE FROM ' + ident(table) + ' WHERE ' + where.join(' AND ') + ' RETURNING id', values);
        await client.query('COMMIT');
        return res.json({ data: deleted.rows });
      }
      await client.query('ROLLBACK');
      return res.status(405).json({ error: 'Method not supported.' });
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally { client.release(); }
  } catch (e) {
    logFailure('data.' + table + '.' + req.method, e);
    const status = e?.message === 'No writable fields supplied.' ? 400 : 500;
    res.status(status).json({ error: status === 400 ? e.message : safeMessage(e) });
  }
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
async function start() {
  const schema = await readFile(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(schema);
  app.listen(port, '0.0.0.0', () => console.log('Jark-Invoice API listening on ' + port));
}
start().catch((e) => { console.error('Startup failed:', e.message); process.exit(1); });
