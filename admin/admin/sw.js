/* Service Worker ของ PWA 2 ตัวในโฟลเดอร์เดียวกัน: แอปสมาชิก (crm.html) และแอปแอดมิน (keyword5_fixed.html)
 *  1) ทำให้ติดตั้งเป็นแอปบนมือถือ/คอมได้ (PWA) และถ้าออฟไลน์ให้แสดงหน้า "ไม่มีอินเทอร์เน็ต" (crm.html เก็บสำเนาไว้เปิดตอนเน็ตล่ม · หน้าแอดมิน "ไม่เก็บสำเนา" แสดงแค่หน้าแจ้งเตือน)
 *  2) รับ Web Push (ส่งตรงถึงเครื่องสมาชิก ไม่ผ่าน LINE จึงไม่เสียโควต้า)
 *
 * ความปลอดภัย: ไฟล์นี้ควบคุมทุกหน้าในโฟลเดอร์เดียวกัน (cctv ฯลฯ) จึงตั้งใจ "ไม่แตะหน้าอื่น"
 *  → แทรกเฉพาะการเปิดหน้า crm.html และ keyword5_fixed.html (navigate) เท่านั้น · ไม่ cache API/ข้อมูล/รูป/สคริปต์ภายนอก
 * อัปเดตไฟล์นี้ = เปลี่ยนเลขเวอร์ชันด้านล่าง (CACHE)
 *  แจ้งสมาชิกว่ามีเวอร์ชันใหม่ → ดู version.json + APP_UPDATE.md (ตัวตรวจอยู่ใน crm.html) */
'use strict';
const CACHE = 'serene-pwa-v3';
const SHELL = 'crm.html';
const ADMIN_SHELLS = ['keyword5_fixed.html'];   // 🛠️ หน้าแอดมิน (PWA แยกอีกตัว) — ไม่ cache เนื้อหา · ออฟไลน์แสดงหน้าแจ้งเตือนเท่านั้น (ถ้าเปลี่ยนชื่อไฟล์ ให้แก้ตรงนี้ + manifest-admin.webmanifest)
const OFFLINE_ADMIN_HTML = '<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>ไม่มีอินเทอร์เน็ต</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,"Sarabun",sans-serif;background:#f5f3ff;color:#334155;text-align:center;padding:24px}' +
    'b{display:block;font-size:20px;margin-bottom:8px}p{color:#64748b;margin:0 0 20px}button{border:0;border-radius:12px;background:#7e22ce;color:#fff;font-size:16px;padding:12px 28px}</style></head>' +
    '<body><div><div style="font-size:48px">📡</div><b>ไม่มีสัญญาณอินเทอร์เน็ต</b><p>หน้าแอดมินต้องต่ออินเทอร์เน็ตเพื่อดึงข้อมูลล่าสุด — เชื่อมต่อแล้วลองใหม่</p><button onclick="location.reload()">ลองใหม่</button></div></body></html>';
const OFFLINE_HTML = '<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>ไม่มีอินเทอร์เน็ต</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,"Sarabun",sans-serif;background:#F5F7FA;color:#1A2332;text-align:center;padding:24px}' +
    'b{display:block;font-size:20px;margin-bottom:8px}p{color:#64748b;margin:0 0 20px}button{border:0;border-radius:12px;background:#00897B;color:#fff;font-size:16px;padding:12px 28px}</style></head>' +
    '<body><div><div style="font-size:48px">📡</div><b>ไม่มีสัญญาณอินเทอร์เน็ต</b><p>เชื่อมต่อแล้วลองใหม่อีกครั้ง</p><button onclick="location.reload()">ลองใหม่</button></div></body></html>';

self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
    e.waitUntil((async () => {
        try { for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k); } catch (_) { /* ignore */ }
        await self.clients.claim();
    })());
});

// เปิดหน้า crm.html: เอาจากเน็ตก่อนเสมอ (ได้เวอร์ชันล่าสุด) — เน็ตล่ม/ช้ามาก ค่อยใช้ของที่เก็บไว้ครั้งก่อน หรือหน้าออฟไลน์
self.addEventListener('fetch', (e) => {
    const req = e.request;
    if (req.method !== 'GET' || req.mode !== 'navigate') return;
    let u; try { u = new URL(req.url); } catch (_) { return; }
    if (u.origin !== self.location.origin) return;
    const file = u.pathname.split('/').pop();
    if (ADMIN_SHELLS.includes(file)) {                // 🛠️ หน้าแอดมิน: เอาจากเน็ตเสมอ · ไม่เก็บสำเนา (ข้อมูลผู้ดูแลต้องสดเสมอ) · เน็ตล่ม → หน้าแจ้งเตือน
        e.respondWith((async () => {
            try { return await fetch(req); }
            catch (_) { return new Response(OFFLINE_ADMIN_HTML, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }); }
        })());
        return;
    }
    if (file !== SHELL) return;                       // หน้าอื่น (cctv ฯลฯ) ปล่อยผ่านตามปกติ
    e.respondWith((async () => {
        try {
            // no-cache = ถามเซิร์ฟเวอร์ทุกครั้งว่าไฟล์เปลี่ยนไหม (ไม่ใช้สำเนาแคชของเบราว์เซอร์ที่อาจค้างเป็นสิบนาที) → กด "อัปเดตเดี๋ยวนี้" แล้วได้เวอร์ชันล่าสุดจริง
            let res; try { res = await fetch(req.url, { cache: 'no-cache', credentials: 'same-origin', redirect: 'follow' }); } catch (_) { res = await fetch(req); }
            if (res && res.ok && res.type === 'basic') {
                try { const c = await caches.open(CACHE); await c.put(new Request(u.origin + u.pathname), res.clone()); } catch (_) { /* ignore */ }
            }
            return res;
        } catch (_) {
            try { const c = await caches.open(CACHE); const hit = await c.match(new Request(u.origin + u.pathname)); if (hit) return hit; } catch (_2) { /* ignore */ }
            return new Response(OFFLINE_HTML, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
        }
    })());
});

// ───── Web Push ─────
// payload (JSON): { title, body, url?, tag?, icon? } — url ต้องเป็นหน้าในโฟลเดอร์เดียวกัน (ไม่ใช่ลิงก์นอกโดเมน)
self.addEventListener('push', (e) => {
    let d = {};
    try { d = e.data ? e.data.json() : {}; } catch (_) { try { d = { body: e.data.text() }; } catch (_2) { d = {}; } }
    const title = String(d.title || 'Serene').slice(0, 80);
    const opts = {
        body: String(d.body || 'มีข้อความใหม่').slice(0, 240),
        icon: new URL('pwa-icon-192.png', self.registration.scope).href,
        badge: new URL('pwa-icon-192.png', self.registration.scope).href,
        tag: d.tag ? String(d.tag).slice(0, 60) : undefined,
        data: { url: d.url ? String(d.url).slice(0, 300) : '' },
    };
    // 📬 แจ้งหน้าที่เปิดอยู่ให้รีเฟรช "แถบข้อความแจ้งเตือน" ทันที (ถ้ามี) — ล้มเหลวก็ไม่กระทบการแสดงแจ้งเตือน
    const tellPages = self.clients.matchAll({ type: 'window', includeUncontrolled: true })
        .then((cs) => { cs.forEach((c) => { try { c.postMessage({ type: 'wp-push' }); } catch (_) { /* ignore */ } }); })
        .catch(() => {});
    e.waitUntil(Promise.all([self.registration.showNotification(title, opts), tellPages]));
});
self.addEventListener('notificationclick', (e) => {
    e.notification.close();
    let target = new URL(SHELL, self.registration.scope).href;
    try {
        const raw = e.notification.data && e.notification.data.url;
        if (raw) { const t = new URL(raw, self.registration.scope); if (t.origin === self.location.origin && t.href.startsWith(self.registration.scope)) target = t.href; }
    } catch (_) { /* ใช้ค่าเริ่มต้น */ }
    e.waitUntil((async () => {
        const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const c of list) { if (c.url.startsWith(self.registration.scope) && 'focus' in c) { try { await c.focus(); if ('navigate' in c) await c.navigate(target); return; } catch (_) { /* ลองเปิดใหม่ */ } } }
        if (self.clients.openWindow) await self.clients.openWindow(target);
    })());
});
