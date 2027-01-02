'use strict';
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
(async () => {
  const T = fs.readFileSync(path.join(L.SEC, 'admin_token'), 'utf8').trim();
  const ST = JSON.parse(fs.readFileSync(path.join(L.OUT, 'state-setup.json'), 'utf8'));
  const IMG = ST.upload_image.url, VID = ST.upload_video.url;
  const probes = [
    ['no-status', { channelId: 1, title: 'qa2-探测A', summary: 's', content: '正文', publishDate: '2027-01-02' }],
    ['with-status0', { channelId: 1, title: 'qa2-探测B', summary: 's', content: '正文', publishDate: '2027-01-02', status: '0' }],
    ['html-img-onclick', { channelId: 1, title: 'qa2-探测C', summary: 's', content: '<img src="' + IMG + '" alt="a" style="width:900px" onclick="window.__p=1">', publishDate: '2027-01-02', status: '0' }],
    ['html-video', { channelId: 1, title: 'qa2-探测D', summary: 's', content: '<video src="' + VID + '" controls></video>', publishDate: '2027-01-02', status: '0' }],
    ['js-link', { channelId: 1, title: 'qa2-探测E', summary: 's', content: '[x](javascript:alert(1))', publishDate: '2027-01-02', status: '0' }],
  ];
  for (const [n, body] of probes) {
    const r = await L.api('POST', '/portal/admin/news', { token: T, body });
    console.log(n.padEnd(16), r.code, String(r.msg).slice(0, 60));
    await new Promise(x => setTimeout(x, 900));
  }
  const cs = await L.api('PUT', '/portal/admin/news/article/changeStatus', { token: T, body: { id: 17, status: '0' } });
  console.log('changeStatus 17→0', cs.code, cs.msg);
  const cfgStr = await L.api('PUT', '/system/config', { token: T, body: { configId: '2200000000000003016', configKey: 'portal.media.allowedDomains', configValue: '', configName: '正文图片外链域名白名单' } });
  console.log('config PUT (string id)', cfgStr.code, String(cfgStr.msg).slice(0, 60));
  const cfgNum = await L.api('PUT', '/system/config', { token: T, body: { configId: 2200000000000003016, configKey: 'portal.media.allowedDomains', configValue: '', configName: '正文图片外链域名白名单' } });
  console.log('config PUT (number id)', cfgNum.code, String(cfgNum.msg).slice(0, 60));
  /* 清理探测 */
  const list = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=100', { token: T });
  const junk = (list.rows || []).filter(r => /^qa2-探测/.test(String(r.title)));
  if (junk.length) console.log('cleanup', junk.map(r => r.id).join(','), (await L.api('DELETE', '/portal/admin/news/article/' + junk.map(r => r.id).join(','), { token: T })).msg);
})();
