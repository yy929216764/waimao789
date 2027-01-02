'use strict';
// 第 1 窗 · 夹具构建：门户账号 / OSS 媒体 / qa2- 课程+课时 / qa2- 资讯 / 20010 A→B（V3.160）
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const mkPw = (s) => require('crypto').createHash('sha256').update((process.env.QA2_PW_SEED || 'no-seed') + '|' + s).digest('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 14) + 'aA1!';

(async () => {
  const { api, adminLogin, fileForm, makeFixtures, PREFIX, OUT, SEC } = L;
  const T = fs.readFileSync(path.join(SEC, 'admin_token'), 'utf8').trim();
  const FX = makeFixtures();
  const st = { builtAt: new Date().toISOString() };

  /* 1. 门户账号 */
  const email = PREFIX + 'e2e-02@eztravia.com', pw = mkPw(email);
  const reg = await api('POST', '/auth/portal/register', { body: { email, password: pw } });
  st.portal_register = { code: reg.code, msg: reg.msg };
  const li = await api('POST', '/auth/portal/login', { body: { email, password: pw } });
  st.portal_login = { code: li.code, msg: li.msg, has_token: !!(li.data && (li.data.access_token || li.data.token)) };
  st.portal_token_keys = li.data ? Object.keys(li.data) : null;
  L.secret('portal_acct.json', { email, password: pw, token: li.data && (li.data.access_token || li.data.token) });

  /* 2. OSS 上传（真实图片 + 真实 mp4）；重跑时复用已有对象，避免制造孤儿文件 */
  const prev = fs.existsSync(path.join(OUT, 'state-setup.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'state-setup.json'), 'utf8')) : {};
  st.upload_image = prev.upload_image && prev.upload_image.url ? prev.upload_image : null;
  st.upload_video = prev.upload_video && prev.upload_video.url ? prev.upload_video : null;
  st.upload_article_cover = prev.upload_article_cover || null;
  if (!st.upload_image) {
    const upImg = await api('POST', '/portal/admin/media/upload', { token: T, form: fileForm(FX.ok_png, 'course') });
    st.upload_image = { code: upImg.code, msg: upImg.msg, url: upImg.data && upImg.data.url, ossId: upImg.data && upImg.data.ossId, ext: upImg.data && upImg.data.ext, size: upImg.data && upImg.data.size };
    await sleep(1300);
  }
  if (!st.upload_video) {
    const upVid = await api('POST', '/portal/admin/media/upload', { token: T, form: fileForm(FX.mp4_real, 'course') });
    st.upload_video = { code: upVid.code, msg: upVid.msg, url: upVid.data && upVid.data.url, ossId: upVid.data && upVid.data.ossId, ext: upVid.data && upVid.data.ext, size: upVid.data && upVid.data.size, ms: upVid.ms };
    await sleep(1300);
  }
  if (!st.upload_article_cover) {
    const upArt = await api('POST', '/portal/admin/media/upload', { token: T, form: fileForm(FX.ok_png, 'article') });
    st.upload_article_cover = { code: upArt.code, url: upArt.data && upArt.data.url, ossId: upArt.data && upArt.data.ossId };
  }
  if (!st.upload_image.url || !st.upload_video.url) { fs.writeFileSync(path.join(OUT, 'state-setup.json'), JSON.stringify(st, null, 1)); console.log('SETUP FAIL: upload'); process.exit(2); }
  /* 匿名可读性（R-08 公开读） */
  const anon = await fetch(st.upload_image.url, { method: 'GET' });
  st.anon_read = { status: anon.status, ctype: anon.headers.get('content-type'), clen: anon.headers.get('content-length') };
  const anonV = await fetch(st.upload_video.url, { method: 'GET', headers: { Range: 'bytes=0-1023' } });
  st.anon_read_video = { status: anonV.status, ctype: anonV.headers.get('content-type'), clen: anonV.headers.get('content-length') };

  const IMG = st.upload_image.url, VID = st.upload_video.url;

  /* 3. qa2- 课程（幂等：已存在则复用） */
  let cl = await api('GET', '/portal/admin/course/list?pageNum=1&pageSize=50', { token: T });
  let mine = (cl.rows || []).find(r => String(r.courseName).startsWith(PREFIX));
  if (!mine) {
    const course = await api('POST', '/portal/admin/course', {
      token: T,
      body: { courseName: PREFIX + '课时链路验证课', subTitle: '文档+视频课时', lecturer: 'QA-2', orgName: '易运盈学院', cover: IMG, level: 'basic', lessonCount: 3, durationMinutes: 20, tags: ['qa2'], intro: 'R-QA2 夹具课程', status: '0', sortOrder: 90, outline: [{ sectionTitle: '第一章 qa2', content: '夹具章节' }] },
    });
    st.course_save = { code: course.code, msg: course.msg };
    await sleep(1300);
    cl = await api('GET', '/portal/admin/course/list?pageNum=1&pageSize=50', { token: T });
    mine = (cl.rows || []).find(r => String(r.courseName).startsWith(PREFIX));
  } else st.course_save = { code: 'reused' };
  st.course = mine || null;
  if (!mine) { fs.writeFileSync(path.join(OUT, 'state-setup.json'), JSON.stringify(st, null, 1)); console.log('SETUP FAIL: course not found'); process.exit(2); }
  const CID = mine.id;

  /* 4. 课时（文档 / 视频 / 第二文档用于排序）——已存在则复用 */
  const pre = (await api('GET', `/portal/admin/course/${CID}/lesson/list`, { token: T })).data || [];
  const lessons = {};
  const byTitle = (t) => pre.find(x => String(x.lessonTitle) === t);
  if (pre.length >= 3) {
    st.lessons = { reused: true, ids: pre.map(x => x.id) };
  } else {
    lessons.doc1 = await api('POST', `/portal/admin/course/${CID}/lesson`, {
      token: T,
      body: { lessonTitle: PREFIX + '文档课时A（含OSS图片）', contentType: '0', contentMd: '# qa2 文档课时A\n\n![示意配图](' + IMG + ')\n\n[下载资料](' + IMG + ')\n\n正文段落。', cover: IMG, sortOrder: 1 },
    });
    await sleep(1200);
    lessons.video1 = await api('POST', `/portal/admin/course/${CID}/lesson`, {
      token: T,
      body: { lessonTitle: PREFIX + '视频课时B（OSS mp4）', contentType: '1', videoUrl: VID, videoOssId: st.upload_video.ossId, cover: IMG, durationSeconds: 482, sortOrder: 2 },
    });
    await sleep(1200);
    lessons.doc2 = await api('POST', `/portal/admin/course/${CID}/lesson`, {
      token: T,
      body: { lessonTitle: PREFIX + '文档课时C（待排序）', contentType: '0', contentMd: '### C 段正文\n仅文本', sortOrder: 3 },
    });
    st.lessons = {};
    for (const k of Object.keys(lessons)) st.lessons[k] = { code: lessons[k].code, msg: lessons[k].msg, id: lessons[k].data };
  }
  const ll = await api('GET', `/portal/admin/course/${CID}/lesson/list`, { token: T });
  st.lesson_list = (ll.data || []).map(x => ({ id: x.id, t: x.lessonTitle, type: x.contentType, sort: x.sortOrder, keys: Object.keys(x) }));
  /* 课程 lessonCount 回写口径（§13.4） */
  const cdet = await api('GET', `/portal/admin/course/${CID}`, { token: T });
  st.course_lessonCount = cdet.data && cdet.data.lessonCount;

  /* 5. qa2- 资讯 */
  const chs = await api('GET', '/portal/admin/news/channel/list', { token: T });
  st.channels = (chs.data || []).map(c => ({ id: c.id, name: c.channelName, status: c.status }));
  const chId = (st.channels[0] || {}).id;
  let al = await api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=80', { token: T });
  let myArt = (al.rows || []).find(r => String(r.title).startsWith(PREFIX));
  if (!myArt) {
    const art = await api('POST', '/portal/admin/news', {
      token: T,
      body: { channelId: chId, title: PREFIX + '资讯图文与视频验证', cover: IMG, summary: '摘要：封面/正文图/正文视频', content: '第一段：qa2 资讯正文。\n\n![正文配图](' + IMG + ')\n\n第二段结束。\n\n<video src="' + VID + '"></video>', sourceName: 'QA-2', sourceUrl: '', publishDate: '2027-01-02', snapshotDate: '2027-01-02', status: '0', tags: ['qa2'], top: false },
    });
    st.article_save = { code: art.code, msg: art.msg };
    await sleep(1300);
    al = await api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=80', { token: T });
    myArt = (al.rows || []).find(r => String(r.title).startsWith(PREFIX));
  } else st.article_save = { code: 'reused' };
  st.article = myArt ? { id: myArt.id, title: myArt.title, status: myArt.status, cover: myArt.cover } : null;

  /* 6. 20010 原态快照（供 ROREG-04 对照） */
  const ag0 = await api('GET', '/portal/admin/agent/20010', { token: T });
  st.agent20010_before = ag0.data;
  st.agent20010_fields_before = (await api('GET', '/portal/admin/agent/20010/fields', { token: T })).data;

  fs.writeFileSync(path.join(OUT, 'state-setup.json'), JSON.stringify(st, null, 1));
  console.log(JSON.stringify({ portal: st.portal_login, anon_img: st.anon_read, anon_vid: st.anon_read_video, course: st.course && { id: st.course.id, lessonCount: st.course_lessonCount }, lessons: st.lessons, article: st.article, channels: st.channels.length }, null, 1));
})();
