const http = require('http');
const [,, url, nStr, cStr, label] = process.argv;
const n = +nStr, c = +cStr;
const lat = []; const codes = {};
function one() {
  return new Promise(res => {
    const t0 = process.hrtime.bigint();
    const req = http.get(url, r => {
      r.resume();
      r.on('end', () => {
        const ms = Number(process.hrtime.bigint() - t0) / 1e6;
        lat.push(ms); codes[r.statusCode] = (codes[r.statusCode] || 0) + 1; res();
      });
    });
    req.on('error', e => { codes['ERR:' + (e.code || e.message)] = (codes['ERR:' + (e.code || e.message)] || 0) + 1; res(); });
  });
}
(async () => {
  const t0 = Date.now();
  let next = 0;
  const worker = async () => { while (next < n) { next++; await one(); } };
  await Promise.all(Array.from({ length: c }, worker));
  const secs = (Date.now() - t0) / 1000;
  lat.sort((a, b) => a - b);
  const p = q => +(lat[Math.min(lat.length - 1, Math.floor(q * lat.length))] || 0).toFixed(1);
  console.log(JSON.stringify({ label, url, requests: n, concurrency: c, seconds: +secs.toFixed(2), rps: +(n / secs).toFixed(1), p50_ms: p(0.5), p95_ms: p(0.95), max_ms: +(lat[lat.length - 1] || 0).toFixed(1), codes }));
})();
