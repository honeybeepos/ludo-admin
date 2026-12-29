import express from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();
const app = express();
const port = Number(process.env.PORT || 4000);
const dbPath = process.env.DB_PATH || './data/ludo.sqlite';
const fs = await import('node:fs');
fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true });
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') || true }));
app.use(express.json({ limit: '1mb' }));

db.exec(`
CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT DEFAULT '', coins INTEGER NOT NULL DEFAULT 0,
 ads INTEGER NOT NULL DEFAULT 0, joined TEXT NOT NULL DEFAULT (date('now')), status TEXT NOT NULL DEFAULT 'Active'
);
CREATE TABLE IF NOT EXISTS shop (
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, price INTEGER NOT NULL,
 kind TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS ad_events (
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, event_id TEXT UNIQUE NOT NULL,
 ad_unit TEXT DEFAULT '', estimated_revenue_usd REAL NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`);
const shopCount = db.prepare('SELECT COUNT(*) n FROM shop').get().n;
if (!shopCount) {
 const insert = db.prepare('INSERT INTO shop(name,price,kind,active) VALUES(?,?,?,1)');
 insert.run('রুবি গুটি',250,'গুটি'); insert.run('ডায়মন্ড ছক্কা',400,'ছক্কা'); insert.run('গোল্ড বোর্ড',700,'বোর্ড');
}
const allUsers = () => db.prepare('SELECT id,name,phone,coins,ads,joined,status FROM users ORDER BY joined DESC').all();
const adReport = () => {
 const total = db.prepare('SELECT COUNT(*) n, COALESCE(SUM(estimated_revenue_usd),0) usd FROM ad_events').get();
 const today = db.prepare("SELECT COUNT(*) n FROM ad_events WHERE date(created_at)=date('now')").get();
 const usd = Number(total.usd || 0);
 return { today: today.n, total: total.n, estimatedUsd: Number(usd.toFixed(4)), ecpm: total.n ? Number((usd / total.n * 1000).toFixed(2)) : 0 };
};
app.get('/api/health', (_req,res)=>res.json({ok:true,service:'ludo-admin-api'}));
app.get('/api/admin/summary', (_req,res)=>{
 const ads = adReport();
 const users = db.prepare('SELECT COUNT(*) n FROM users').get().n;
 const coins = db.prepare('SELECT COALESCE(SUM(coins),0) n FROM users').get().n;
 res.json({ ads, totalUsers:users, totalCoins:coins });
});
app.get('/api/admin/users', (_req,res)=>res.json(allUsers()));
app.patch('/api/admin/users/:id', (req,res)=>{
 const allowed = ['name','phone','coins','status']; const patch = Object.fromEntries(Object.entries(req.body || {}).filter(([k])=>allowed.includes(k)));
 if (!Object.keys(patch).length) return res.status(400).json({error:'No editable fields'});
 if ('coins' in patch && (!Number.isInteger(patch.coins) || patch.coins < 0)) return res.status(400).json({error:'coins must be a non-negative integer'});
 const current = db.prepare('SELECT id FROM users WHERE id=?').get(req.params.id);
 if (!current) return res.status(404).json({error:'User not found'});
 const sql = Object.keys(patch).map(k=>`${k}=@${k}`).join(',');
 db.prepare(`UPDATE users SET ${sql} WHERE id=@id`).run({...patch,id:req.params.id});
 res.json(db.prepare('SELECT id,name,phone,coins,ads,joined,status FROM users WHERE id=?').get(req.params.id));
});
app.post('/api/admin/users', (req,res)=>{
 const {id,name,phone=''} = req.body || {};
 if (!id || !name) return res.status(400).json({error:'id and name are required'});
 try { db.prepare('INSERT INTO users(id,name,phone) VALUES(?,?,?)').run(String(id),String(name),String(phone)); }
 catch { return res.status(409).json({error:'User ID already exists'}); }
 res.status(201).json(db.prepare('SELECT * FROM users WHERE id=?').get(String(id)));
});
app.get('/api/admin/ads/report', (_req,res)=>res.json(adReport()));
app.get('/api/admin/shop', (_req,res)=>res.json(db.prepare('SELECT id,name,price,kind,active FROM shop ORDER BY id').all().map(x=>({...x,active:!!x.active}))));
app.post('/api/admin/shop', (req,res)=>{
 const {name,price,kind,active=true}=req.body || {};
 if (!name || !kind || !Number.isInteger(Number(price)) || Number(price)<0) return res.status(400).json({error:'Valid name, kind and price are required'});
 const info=db.prepare('INSERT INTO shop(name,price,kind,active) VALUES(?,?,?,?)').run(name,Number(price),kind,active?1:0);
 res.status(201).json({id:Number(info.lastInsertRowid),name,price:Number(price),kind,active:!!active});
});
app.put('/api/admin/shop/:id', (req,res)=>{
 const {name,price,kind,active=true}=req.body || {};
 if (!name || !kind || !Number.isInteger(Number(price)) || Number(price)<0) return res.status(400).json({error:'Valid name, kind and price are required'});
 const info=db.prepare('UPDATE shop SET name=?,price=?,kind=?,active=? WHERE id=?').run(name,Number(price),kind,active?1:0,Number(req.params.id));
 if (!info.changes) return res.status(404).json({error:'Shop item not found'});
 res.json({id:Number(req.params.id),name,price:Number(price),kind,active:!!active});
});
app.get('/api/admin/ads/users', (_req,res)=>res.json(db.prepare(`SELECT u.id,u.name,u.ads,u.coins,COUNT(a.id) AS verifiedAds,COALESCE(SUM(a.estimated_revenue_usd),0) AS estimatedUsd FROM users u LEFT JOIN ad_events a ON a.user_id=u.id GROUP BY u.id ORDER BY verifiedAds DESC`).all()));
// Ad events must be inserted only by a server-side, signature-verified AdMob SSV handler.
app.listen(port, ()=>console.log(`Ludo Admin API listening on :${port}`));
