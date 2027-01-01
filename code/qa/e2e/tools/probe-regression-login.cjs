// 对照探针：新式(qa2-…，秒级stamp+pid+seq+rnd) vs 旧式(qa-e2e-…) 的「注册→立即登录」成功率
const BASE = process.env.QA_API_BASE || 'http://192.168.31.183:6039';
const DOMAIN = 'qa.example.com';
const c36 = (n, w) => n.toString(36).padStart(w, '0').slice(-w);
const mkNew = () => `qa2-${c36(Math.floor(Date.now() / 1000), 6)}${c36(process.pid, 4)}-${c36(Math.floor(Math.random() * 99), 2)}${c36(Math.floor(Math.random() * 36 ** 4), 4)}@${DOMAIN}`;
const mkOld = () => `qa-e2e-${Date.now()}-${Math.floor(Math.random() * 99)}@${DOMAIN}`;
const pwd = () => 'Qa' + Math.random().toString(36).slice(2, 10) + '7x';

async function attempt(label, email) {
  const p = pwd();
  const r1 = await fetch(BASE + '/auth/portal/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json', clientid: 'qa-e2e' },
    body: JSON.stringify({ email, password: p, code: '', uuid: '', agreeProtocol: true }),
  }).then((x) => x.json()).catch((e) => ({ err: String(e).slice(0, 60) }));
  const r2 = await fetch(BASE + '/auth/portal/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json', clientid: 'qa-e2e' },
    body: JSON.stringify({ username: email, password: p, code: '', uuid: '' }),
  }).then((x) => x.json()).catch((e) => ({ err: String(e).slice(0, 60) }));
  console.log(`${label} reg=${r1.code} ${String(r1.msg ?? r1.err ?? '').slice(0, 24)} | login=${r2.code} ${String(r2.msg ?? r2.err ?? '').slice(0, 24)} | token=${r2.code === 200 ? 'Y' : 'N'}`);
  return r2.code === 200;
}

(async () => {
  let nOK = 0;
  let oOK = 0;
  for (let i = 0; i < 4; i++) nOK += (await attempt('NEW ' + i, mkNew())) ? 1 : 0;
  for (let i = 0; i < 4; i++) oOK += (await attempt('OLD ' + i, mkOld())) ? 1 : 0;
  console.log('summary new_ok=' + nOK + '/4 old_ok=' + oOK + '/4');
})();
