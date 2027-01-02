-- V1.0.11__portal_seed_media.sql
-- v1.1 媒体种子增量（01-db-schema §11.5 / 03-api-admin §13.7）：课程课时种子 + 资讯媒体引用种子。
-- 幂等：课时按 (course_id, lesson_title, del_flag='0') 已存在则跳过；course.lesson_count 回写与资讯更新仅在值不同时执行；
--       重复执行不报错、行数不增长。本脚本同时被「重置演示数据」重放（PortalSqlScriptSplitter 按分号切分），
--       只使用普通语句，不含 SET @ / PREPARE / 存储过程。
-- 种子范围：① 课程 2「FOB 报价与利润试算」= 文档课时 + 视频课时（content_type=1）；② 课程 1「跨境出海第一步：市场选择与验证」= 3 条文档课时；
--       其余 4 门课程各补 1 条文档课时（id 41006–41009，sort_order=1，A-2 最小自洽集），outline 不变；③ 资讯 1 为图文（封面 + 正文 Markdown 图片）、资讯 2 含视频（controls/playsinline/preload，无 autoplay），
--       其余 10 条保持文字；④ 不新增智能体种子行（26 个种子智能体经 V1.0.3 重建后保持 access_mode='0'）；
--       ⑤ 不触碰 sys_oss 行与 OSS 对象（演示重置保留全部文件与记录）。
-- 安全红线（零密钥）：不含任何 AccessKey/Secret/API Key；不含真实环境 OSS URL。
-- 联调回写点：本文件全部 https://<oss-host>/portal/seed/... 占位 URL（共 3 个素材常量：2 张示意图 + 1 个 mp4）与
--   1 处 duration_seconds=482 为占位值，联调期把素材 12_发起询价与跟进报价操作教程（英语）.mp4 与 2 张示意图上传测试桶、
--   写入 sys_oss 后，取其可访问 URL 与素材实际时长，直接替换本文件对应常量即可（替换后保持幂等重跑）。

-- ----- 1. 课程 2「FOB 报价与利润试算」课时：文档课时（sort=1）+ 视频课时（sort=2，id=41002）-----
INSERT INTO portal_course_lesson (id, course_id, lesson_title, content_type, content_md, video_url, video_oss_id, cover, duration_seconds, sort_order, tenant_id, create_dept, create_by, create_time, update_by, update_time, remark, del_flag)
SELECT 41001, 2, '报价前先把成本项列全（文档）', '0', '## 报价前先把成本项列全\n\n做 FOB 报价前，先把采购成本、包装费、国内运输费、报关与港杂费、预期利润与汇率缓冲逐项列在同一张表里。\n\n- 采购成本：含税与不含税口径要统一\n- 包装与装柜：按实际装柜数量分摊\n- 费用项：报关、港杂、内陆运输逐笔登记\n- 汇率：留出可承受的波动区间\n\n成本项列全后再进入报价试算，避免漏项导致利润被吞掉。', NULL, NULL, NULL, NULL, 1, '000000', 103, 1, '2027-01-02 09:00:00', 1, '2027-01-02 09:00:00', NULL, '0'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM portal_course_lesson WHERE course_id = 2 AND lesson_title = '报价前先把成本项列全（文档）' AND del_flag = '0');

INSERT INTO portal_course_lesson (id, course_id, lesson_title, content_type, content_md, video_url, video_oss_id, cover, duration_seconds, sort_order, tenant_id, create_dept, create_by, create_time, update_by, update_time, remark, del_flag)
SELECT 41002, 2, '发起询价与跟进报价操作教程（视频）', '1', NULL, 'https://<oss-host>/portal/seed/2027/01/02/quote-followup.mp4', NULL, NULL, 482, 2, '000000', 103, 1, '2027-01-02 09:00:00', 1, '2027-01-02 09:00:00', NULL, '0'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM portal_course_lesson WHERE course_id = 2 AND lesson_title = '发起询价与跟进报价操作教程（视频）' AND del_flag = '0');

-- ----- 2. 课程 1「跨境出海第一步：市场选择与验证」课时：3 条文档课时（sort=1..3）-----
INSERT INTO portal_course_lesson (id, course_id, lesson_title, content_type, content_md, video_url, video_oss_id, cover, duration_seconds, sort_order, tenant_id, create_dept, create_by, create_time, update_by, update_time, remark, del_flag)
SELECT 41003, 1, '为什么要先做市场验证（文档）', '0', '## 为什么要先做市场验证\n\n在投入样品、认证与推广预算之前，先用可核对的公开数据回答三个问题：需求是否真实存在、进口结构是否支撑、渠道价格带是否留有利润空间。\n\n市场验证不是做一份漂亮的报告，而是把「继续投入」或「换一个市场」的判断建立在证据上。', NULL, NULL, NULL, NULL, 1, '000000', 103, 1, '2027-01-02 09:00:00', 1, '2027-01-02 09:00:00', NULL, '0'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM portal_course_lesson WHERE course_id = 1 AND lesson_title = '为什么要先做市场验证（文档）' AND del_flag = '0');

INSERT INTO portal_course_lesson (id, course_id, lesson_title, content_type, content_md, video_url, video_oss_id, cover, duration_seconds, sort_order, tenant_id, create_dept, create_by, create_time, update_by, update_time, remark, del_flag)
SELECT 41004, 1, '进口结构与渠道价格带怎么读（文档）', '0', '## 进口结构与渠道价格带怎么读\n\n先看目标市场近三年的进口品类与来源国分布，确认需求规模与竞争格局；再看电商平台与线下渠道的零售价格带，倒推可承受的到岸成本。\n\n- 进口数据：关注品类增速与主要来源国\n- 渠道价格：记录主流规格的零售价区间\n- 成本倒推：用零售价减去渠道费用与目标利润', NULL, NULL, NULL, NULL, 2, '000000', 103, 1, '2027-01-02 09:00:00', 1, '2027-01-02 09:00:00', NULL, '0'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM portal_course_lesson WHERE course_id = 1 AND lesson_title = '进口结构与渠道价格带怎么读（文档）' AND del_flag = '0');

INSERT INTO portal_course_lesson (id, course_id, lesson_title, content_type, content_md, video_url, video_oss_id, cover, duration_seconds, sort_order, tenant_id, create_dept, create_by, create_time, update_by, update_time, remark, del_flag)
SELECT 41005, 1, '把初筛结论整理成一页核对表（文档）', '0', '## 把初筛结论整理成一页核对表\n\n把候选市场的需求证据、竞争强度、渠道价格带、合规门槛与物流时效放在同一张表里逐项打分，标出证据来源与待补数据。\n\n核对表的目的，是让团队在下一步投入前对「为什么选这个市场」有一致认知。', NULL, NULL, NULL, NULL, 3, '000000', 103, 1, '2027-01-02 09:00:00', 1, '2027-01-02 09:00:00', NULL, '0'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM portal_course_lesson WHERE course_id = 1 AND lesson_title = '把初筛结论整理成一页核对表（文档）' AND del_flag = '0');


-- ----- 2b. 课程 3/4/5/6 各 1 条文档课时（A-2 最小自洽集：id 41006–41009，sort_order=1）-----
INSERT INTO portal_course_lesson (id, course_id, lesson_title, content_type, content_md, video_url, video_oss_id, cover, duration_seconds, sort_order, tenant_id, create_dept, create_by, create_time, update_by, update_time, remark, del_flag)
SELECT 41006, 3, '目标经销商画像（文档）', '0', '## 目标经销商画像\n\n在批量发信之前，先把候选经销商按渠道类型、覆盖区域、现有品类和起订量承受度分成三档。\n\n- 渠道类型：批发、连锁、电商分销各自的价格带不同\n- 覆盖区域：优先选能落到具体门店数量的对象\n- 品类重合：与在售品牌的替代关系要写清楚\n\n画像分档后再排序，避免把开发信预算摊在无法走量的对象上。', NULL, NULL, NULL, NULL, 1, '000000', 103, 1, '2027-01-02 09:00:00', 1, '2027-01-02 09:00:00', NULL, '0'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM portal_course_lesson WHERE course_id = 3 AND lesson_title = '目标经销商画像（文档）' AND del_flag = '0');

INSERT INTO portal_course_lesson (id, course_id, lesson_title, content_type, content_md, video_url, video_oss_id, cover, duration_seconds, sort_order, tenant_id, create_dept, create_by, create_time, update_by, update_time, remark, del_flag)
SELECT 41007, 4, '订单贡献利润的口径（文档）', '0', '## 订单贡献利润的口径\n\n把同一批订单的毛利、平台佣金、广告花费、退货损失和汇率缓冲放进同一张表，先统一口径再比较单量。\n\n- 统一含税与不含税\n- 佣金与推广费按实际结算日入账\n- 退货按批次回溯到原订单\n\n口径统一后，才能判断哪个 SKU 值得追加投放。', NULL, NULL, NULL, NULL, 1, '000000', 103, 1, '2027-01-02 09:00:00', 1, '2027-01-02 09:00:00', NULL, '0'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM portal_course_lesson WHERE course_id = 4 AND lesson_title = '订单贡献利润的口径（文档）' AND del_flag = '0');

INSERT INTO portal_course_lesson (id, course_id, lesson_title, content_type, content_md, video_url, video_oss_id, cover, duration_seconds, sort_order, tenant_id, create_dept, create_by, create_time, update_by, update_time, remark, del_flag)
SELECT 41008, 5, '商业发票与装箱单（文档）', '0', '## 商业发票与装箱单\n\n发货前把商业发票与装箱单的品名、数量、净重毛重和 HS 编码逐项对齐，两份单据的差异是清关延误最常见的原因。\n\n- 品名与报关要素保持一致\n- 数量按外箱与内箱分列\n- 重量以实测为准，不用估算值\n\n单据核对完成后留存一版带日期的副本，便于后续追溯。', NULL, NULL, NULL, NULL, 1, '000000', 103, 1, '2027-01-02 09:00:00', 1, '2027-01-02 09:00:00', NULL, '0'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM portal_course_lesson WHERE course_id = 5 AND lesson_title = '商业发票与装箱单（文档）' AND del_flag = '0');

INSERT INTO portal_course_lesson (id, course_id, lesson_title, content_type, content_md, video_url, video_oss_id, cover, duration_seconds, sort_order, tenant_id, create_dept, create_by, create_time, update_by, update_time, remark, del_flag)
SELECT 41009, 6, '什么时候适合用 AI 工具（文档）', '0', '## 什么时候适合用 AI 工具\n\n在重复性高、结构稳定的环节引入工具：资料归集、清单初稿、多语言文案校对；在需要承担判断的环节保留人工复核。\n\n- 适合：批量整理、格式统一、初稿生成\n- 不适合：报价承诺、合规结论、客户资信判断\n\n先用一次小范围试跑比对人工结果，再决定是否固化进流程。', NULL, NULL, NULL, NULL, 1, '000000', 103, 1, '2027-01-02 09:00:00', 1, '2027-01-02 09:00:00', NULL, '0'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM portal_course_lesson WHERE course_id = 6 AND lesson_title = '什么时候适合用 AI 工具（文档）' AND del_flag = '0');


-- ----- 3. lesson_count 回写：全部课程 = 有效课时行数（仅值不一致时更新，不按课程 id 限定）-----
UPDATE portal_course c
SET c.lesson_count = (SELECT COUNT(1) FROM portal_course_lesson l WHERE l.course_id = c.id AND l.del_flag = '0'),
    c.update_by = 1,
    c.update_time = '2027-01-02 09:00:00'
WHERE c.lesson_count <> (SELECT COUNT(1) FROM portal_course_lesson l
      WHERE l.course_id = c.id AND l.del_flag = '0');

-- ----- 4. 资讯 1 图文改造：cover = OSS 图片 URL，正文含 Markdown 图片引用（联调回写点为图片 URL）-----
UPDATE portal_news_article
SET cover = 'https://<oss-host>/portal/seed/2027/01/02/seed-article-settle.jpg',
    content = '![年末店铺结算核对示意](https://<oss-host>/portal/seed/2027/01/02/seed-article-settle.jpg)\n\n临近岁末，跨境店铺的订单结算、退款与退货处理进入集中期。建议运营人员先把平台结算单、退款记录、广告费用与物流赔付导出到同一张核对表，再逐项确认差额来源。\n\n核对时优先关注三类项目：未匹配结算订单、重复扣除的平台费用、已退货但未入库的库存记录。对差异项标记负责人和跟进日期，避免跨月后难以追溯。\n\n本文为原型演示内容，不构成财务或税务意见；实际结算以各平台后台账单为准。',
    update_by = 1,
    update_time = '2027-01-02 09:00:00'
WHERE id = 1
  AND (NOT (cover <=> 'https://<oss-host>/portal/seed/2027/01/02/seed-article-settle.jpg')
    OR content NOT LIKE '%![年末店铺结算核对示意](https://<oss-host>/portal/seed/2027/01/02/seed-article-settle.jpg)%');

-- ----- 5. 资讯 2 视频改造：正文含 <video controls playsinline preload="metadata">，无 autoplay（联调回写点为视频 URL）-----
UPDATE portal_news_article
SET cover = 'https://<oss-host>/portal/seed/2027/01/02/seed-article-newarrival.jpg',
    content = '节前上新通常节奏紧、平台多。建议先把同一款商品在各站点的标题、规格、主图与价格带整理到一张表里，确认币种与取整规则一致。\n\n库存侧重点核对变体映射、共享库存和预留库存。对多平台共用库存的商品，最好预留安全库存并明确超卖时的处理顺序。\n\n<video controls playsinline preload="metadata" src="https://<oss-host>/portal/seed/2027/01/02/quote-followup.mp4"></video>\n\n本文为原型演示内容，商品与平台规则请以官方后台最新说明为准。',
    update_by = 1,
    update_time = '2027-01-02 09:00:00'
WHERE id = 2
  AND (NOT (cover <=> 'https://<oss-host>/portal/seed/2027/01/02/seed-article-newarrival.jpg')
    OR content NOT LIKE '%<video controls playsinline preload="metadata"%');
