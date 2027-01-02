package org.ruoyi.portal.service.impl;

import org.junit.jupiter.api.Test;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.service.support.PortalCacheEvictor;
import org.ruoyi.portal.service.support.PortalSqlScriptSplitter;
import org.ruoyi.system.service.ISysConfigService;
import org.ruoyi.system.service.ISysDictTypeService;
import org.springframework.core.env.Environment;
import org.springframework.core.io.ClassPathResource;
import org.springframework.util.StreamUtils;

import javax.sql.DataSource;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Tag;

@Tag("dev")
class PortalDemoAdminServiceImplTest {

    private final DataSource dataSource = mock(DataSource.class);
    private final Environment environment = mock(Environment.class);
    private final ISysConfigService configService = mock(ISysConfigService.class);
    private final ISysDictTypeService dictTypeService = mock(ISysDictTypeService.class);
    private final PortalCacheEvictor cacheEvictor = mock(PortalCacheEvictor.class);

    private PortalDemoAdminServiceImpl service() {
        return new PortalDemoAdminServiceImpl(dataSource, environment, configService, dictTypeService, cacheEvictor);
    }

    @Test
    void resetBlockedOutsideDemoProfiles() {
        when(environment.getActiveProfiles()).thenReturn(new String[]{"prod"});
        ServiceException error = assertThrows(ServiceException.class, () -> service().reset());
        assertEquals("当前环境不允许重置演示数据", error.getMessage());
    }

    @Test
    void resetBlockedWhenServerSwitchOff() throws Exception {
        when(environment.getActiveProfiles()).thenReturn(new String[]{"dev"});
        when(environment.getProperty(PortalConstants.CONFIG_DEMO_RESET_ENABLED)).thenReturn("false");
        ServiceException error = assertThrows(ServiceException.class, () -> service().reset());
        assertEquals(PortalConstants.MSG_DEMO_RESET_SWITCH_OFF, error.getMessage());
        verify(dataSource, never()).getConnection();
    }

    @Test
    void profileGateRunsBeforeServerSwitchGate() throws Exception {
        when(environment.getActiveProfiles()).thenReturn(new String[]{"prod"});
        when(environment.getProperty(PortalConstants.CONFIG_DEMO_RESET_ENABLED)).thenReturn("false");
        ServiceException error = assertThrows(ServiceException.class, () -> service().reset());
        assertEquals(PortalConstants.MSG_DEMO_RESET_PROFILE_BLOCKED, error.getMessage(),
            "两因都为假时必须先报 profile 门，否则 03 §9 族表的首词前缀锚失去可判别性");
        verify(dataSource, never()).getConnection();
    }

    @Test
    void seedScriptsArePackagedOnClasspath() throws Exception {
        for (String script : List.of("V1.0.2__portal_dict_config.sql", "V1.0.3__portal_seed_content.sql",
            "V1.0.4__portal_menu_perm.sql", "V1.0.5__portal_seed_demo.sql",
            "V1.0.10__portal_media_dict_config.sql", "V1.0.11__portal_seed_media.sql")) {
            ClassPathResource resource = new ClassPathResource("sql/portal/" + script);
            assertTrue(resource.exists(), script + " 未随 ruoyi-portal 打包");
            try (InputStream in = resource.getInputStream()) {
                List<String> statements = PortalSqlScriptSplitter.split(StreamUtils.copyToString(in, StandardCharsets.UTF_8));
                assertTrue(statements.size() > 1, script + " 切分结果异常");
                assertTrue(statements.stream().noneMatch(item -> item.trim().isEmpty()));
            }
        }
    }

    @Test
    void resetReplaysMediaSeedsAfterBaseSeeds() {
        List<String> scripts = Arrays.asList(PortalDemoAdminServiceImpl.SCRIPTS);
        int base = scripts.indexOf("sql/portal/V1.0.5__portal_seed_demo.sql");
        int mediaDict = scripts.indexOf("sql/portal/V1.0.10__portal_media_dict_config.sql");
        int mediaSeed = scripts.indexOf("sql/portal/V1.0.11__portal_seed_media.sql");
        assertTrue(base >= 0 && mediaDict > base && mediaSeed > mediaDict,
            "重置必须按 V1.0.2–V1.0.5 → V1.0.10 → V1.0.11 顺序重放（03 §13.7）：" + scripts);
        assertEquals(scripts.size() - 1, mediaSeed, "V1.0.11 必须是最后重放的脚本");
    }

    @Test
    void lessonTableIsClearedBeforeCourseTables() {
        List<String> deletes = Arrays.asList(PortalDemoAdminServiceImpl.DELETES);
        int lessons = deletes.indexOf("delete from portal_course_lesson");
        int outline = deletes.indexOf("delete from portal_course_outline");
        int course = deletes.indexOf("delete from portal_course");
        assertTrue(lessons >= 0, "portal_course_lesson 必须并入 DELETES 清表列表（PM seq=106）");
        assertTrue(lessons < outline && lessons < course,
            "课时表必须在课程与大纲之前清空，否则重置后残留运行期课时：" + deletes);
    }

    @Test
    void mediaDictConfigAddsTwoDictTypesAndSixParams() throws Exception {
        String script = read("sql/portal/V1.0.10__portal_media_dict_config.sql");
        assertEquals(2, occurrences(script, "INSERT INTO sys_dict_type"));
        assertEquals(4, occurrences(script, "INSERT INTO sys_dict_data"));
        assertEquals(6, occurrences(script, "INSERT INTO sys_config "));
        assertTrue(script.contains("'portal_lesson_type'") && script.contains("'portal_agent_access_mode'"));
        for (String key : List.of("portal.media.image.maxSizeMb", "portal.media.video.maxSizeMb",
            "portal.media.image.extensions", "portal.media.video.extensions",
            "portal.media.allowedDomains", "portal.bailian.app.endpoint")) {
            assertTrue(script.contains("'" + key + "'"), "缺少参数：" + key);
        }
        List<String> upserts = PortalSqlScriptSplitter.split(script);
        assertEquals(12, upserts.size(), "2 字典类型 + 4 字典数据 + 6 参数 = 12 条");
        assertTrue(upserts.stream().allMatch(sql -> sql.contains("ON DUPLICATE KEY UPDATE")),
            "2 字典类型 + 4 字典数据 + 6 参数均须幂等 upsert");
        assertTrue(script.contains("config_value") && !script.contains("config_value = VALUES(config_value)"),
            "sys_config.config_value 不参与 UPDATE，保留运行时调整值");
        assertFalse(script.contains("PREPARE stmt"), "V1.0.10 被演示重置重放，只能是普通语句");
    }

    @Test
    void mediaSeedCoversLessonsAndNewsWithoutAgentsOrCredentials() throws Exception {
        String script = read("sql/portal/V1.0.11__portal_seed_media.sql");
        int lessonInserts = occurrences(script, "INSERT INTO portal_course_lesson");
        java.util.regex.Matcher lesson = java.util.regex.Pattern
            .compile("SELECT (\\d+), (\\d+), '([^']+)', '([01])'").matcher(script);
        Set<String> docCourses = new java.util.HashSet<>();
        Set<String> videoCourses = new java.util.HashSet<>();
        int lessonCount = 0;
        while (lesson.find()) {
            lessonCount++;
            String courseId = lesson.group(2);
            String contentType = lesson.group(4);
            if ("0".equals(contentType)) {
                docCourses.add(courseId);
            } else {
                videoCourses.add(courseId);
            }
            assertTrue(lesson.group(3).length() <= 200, "课时标题超过 200 字：" + lesson.group(3));
        }
        assertEquals(lessonInserts, lessonCount,
            "课时 INSERT 语句枚数与正则解析出的行数不一致（枚数由脚本自身派生，禁写死常量）");
        assertTrue(lessonCount > 0, "课时种子解析结果为空，正则与本脚本形制不匹配");
        assertFalse(docCourses.isEmpty(), "至少 1 门文档课时课程（content_type='0'）");
        assertFalse(videoCourses.isEmpty(), "至少 1 门视频课时课程（content_type='1'）");
        assertEquals(1, occurrences(script, "'1', NULL, 'https://<oss-host>/portal/seed/2027/01/02/quote-followup.mp4'"),
            "视频课时种子应含 1 条带视频 URL 与真实时长");
        assertTrue(script.contains("https://<oss-host>/portal/seed/2027/01/02/quote-followup.mp4"), "视频课时 URL 占位缺失");
        assertTrue(script.contains(", 482, 2, '000000'"), "视频课时时长与排序占位缺失");
        java.util.regex.Matcher wb = java.util.regex.Pattern
            .compile("UPDATE portal_course c\\b(.*?);", java.util.regex.Pattern.DOTALL).matcher(script);
        assertTrue(wb.find(), "缺 lesson_count 回写语句（DEF-DATA-COURSE-LESSONCOUNT-STALE-SKIP-01）");
        String writeBack = wb.group(1);
        assertTrue(writeBack.contains("c.lesson_count = (SELECT COUNT(1) FROM portal_course_lesson l"),
            "lesson_count 回写未按真实课时行数派生");
        assertFalse(writeBack.toUpperCase().contains("C.ID IN"),
            "lesson_count 回写被课程 id 白名单限定，虚高列将永久得不到修正");

        assertEquals(2, occurrences(script, "UPDATE portal_news_article"));
        assertTrue(script.contains("![年末店铺结算核对示意](https://<oss-host>/"), "图文资讯正文缺 Markdown 图片引用");
        assertTrue(script.contains("<video controls playsinline preload=\"metadata\" src=\"https://<oss-host>/"),
            "视频资讯正文缺 video 标签（controls/playsinline/preload）");
        assertFalse(java.util.regex.Pattern.compile("(?i)<video[^>]*\\bautoplay\\b").matcher(script).find(),
            "视频资讯不得含 autoplay 属性");

        assertFalse(script.toUpperCase().contains("INSERT INTO AGENT_INFO"), "不得新增智能体种子行（agents=26 计数不变）");
        assertFalse(script.contains("INSERT INTO portal_agent_ext"), "不得重插 portal_agent_ext 种子行");
        List<String> statements = PortalSqlScriptSplitter.split(script);
        int lessonWriteBacks = occurrences(script, "UPDATE portal_course c");
        int newsWriteBacks = occurrences(script, "UPDATE portal_news_article");
        assertEquals(lessonInserts + lessonWriteBacks + newsWriteBacks, statements.size(),
            "V1.0.11 语句总数应＝课时 INSERT 枚数＋课时计数回写枚数＋资讯回写枚数（三族各自从脚本派生，禁写死总量）");
        assertTrue(statements.stream().allMatch(sql -> sql.startsWith("INSERT INTO portal_course_lesson")
                || sql.startsWith("UPDATE portal_course c")
                || sql.startsWith("UPDATE portal_news_article")),
            "V1.0.11 出现三族之外的语句形制：本断言族表需与脚本同步");
        assertTrue(statements.stream().noneMatch(sql -> sql.toLowerCase().contains("sys_oss")),
            "种子脚本语句不写 sys_oss（OSS 行与对象随环境预置并保留）");
    }

    @Test
    void mediaScriptsNeverCarryCredentials() throws Exception {
        for (String name : List.of("V1.0.7__portal_oss_config.sql", "V1.0.10__portal_media_dict_config.sql",
            "V1.0.11__portal_seed_media.sql")) {
            String script = read("sql/portal/" + name);
            java.util.regex.Matcher assignment = java.util.regex.Pattern
                .compile("(?i)\\b(access_key|secret_key|api_key|apikey)\\s*=\\s*'[^']+'")
                .matcher(script);
            assertFalse(assignment.find(), name + " 不得写入凭据赋值：" + (assignment.groupCount() > 0 ? name : ""));
        }
        String oss = read("sql/portal/V1.0.7__portal_oss_config.sql");
        assertTrue(oss.contains("'aliyun', '', ''"), "V1.0.7 补齐 aliyun 行时凭据必须为空占位");
        assertTrue(oss.contains("access_policy = '1'") && oss.contains("is_https = 'Y'") && oss.contains("prefix = 'portal'"),
            "V1.0.7 必须设公开读 + https + prefix=portal");
    }

    private String read(String resource) throws Exception {
        ClassPathResource item = new ClassPathResource(resource);
        assertTrue(item.exists(), resource + " 未随 ruoyi-portal 打包");
        try (InputStream in = item.getInputStream()) {
            return StreamUtils.copyToString(in, StandardCharsets.UTF_8);
        }
    }

    @Test
    void contentSeedCoversContractRowCounts() throws Exception {
        ClassPathResource resource = new ClassPathResource("sql/portal/V1.0.3__portal_seed_content.sql");
        try (InputStream in = resource.getInputStream()) {
            String script = StreamUtils.copyToString(in, StandardCharsets.UTF_8);
            // 8 分类 / 44 站点 / 3 频道 / 12 资讯 / 6 课程 / 128 工具箱 / 26 智能体
            assertEquals(8, occurrences(script, "INSERT INTO portal_nav_category"));
            assertEquals(44, occurrences(script, "INSERT INTO portal_nav_site"));
            assertEquals(3, occurrences(script, "INSERT INTO portal_news_channel"));
            assertEquals(12, occurrences(script, "INSERT INTO portal_news_article"));
            assertEquals(6, occurrences(script, "INSERT INTO portal_course ("));
            assertEquals(128, occurrences(script, "INSERT INTO portal_toolbox_item"));
            assertEquals(26, occurrences(script, "INSERT INTO portal_agent_ext"));
        }
    }

    @Test
    void countPredicatesShareTheDeleteSegments() {
        Map<String, String> deletesByTable = deleteTableMap();
        PortalDemoAdminServiceImpl.COUNT_SQL.forEach((field, sql) -> {
            String table = sql.substring("select count(1) from ".length()).split(" ")[0];
            String where = sql.contains(" where ") ? sql.substring(sql.indexOf(" where ") + 7) : "";
            String delete = deletesByTable.get(table);
            if (delete != null && delete.contains(" where ")) {
                String segment = delete.substring(delete.indexOf(" where ") + 7);
                assertTrue(where.contains(segment),
                    field + " 的计数没有复用删除段（删一套范围、数另一套正是 DEF-RST-01 根因①）：" + sql);
            } else if (delete != null) {
                assertTrue(where.isEmpty() || where.contains("del_flag = '0'"),
                    field + " 所在表被整表清空，计数只允许 del_flag 过滤或全量：" + sql);
            } else {
                assertTrue(PortalDemoAdminServiceImpl.STATE_ONLY_FIELDS.contains(field)
                        || where.contains("between"),
                    field + " 所在表不受重置管辖：要么限主键段，要么登记进 STATE_ONLY_FIELDS 当库态回显：" + sql);
            }
        });
    }

    @Test
    void modelCountUsesSeedIdSegmentOnlyBecauseChatModelHasNoDelFlagColumn() {
        String sql = PortalDemoAdminServiceImpl.COUNT_SQL.get("models");
        assertEquals("select count(1) from chat_model where id between 2100000000000000100 and 2100000000000000999", sql);
        assertFalse(sql.contains("del_flag"), "chat_model 无 del_flag 列，计数不得带该谓词：" + sql);
    }

    @Test
    void stateOnlyFieldsAreDeclaredForTablesNoScriptSeeds() {
        assertTrue(PortalDemoAdminServiceImpl.STATE_ONLY_FIELDS.containsAll(
            List.of("depts", "tenants", "packages")),
            "portal 脚本从不写入的基线表必须留在库态回显名单，不能被当成重置生效判据");
        PortalDemoAdminServiceImpl.STATE_ONLY_FIELDS.forEach(field -> {
            assertNotNull(PortalDemoAdminServiceImpl.COUNT_SQL.get(field),
                field + " 仍须留在 reset 出参里，收窄口径不等于静默删字段");
            String table = PortalDemoAdminServiceImpl.COUNT_SQL.get(field)
                .substring("select count(1) from ".length()).split(" ")[0];
            assertFalse(deleteTableMap().containsKey(table),
                field + " 既被声明为库态回显，就不该同时出现在删除清单里");
        });
    }

    /**
     * DEF-RST-02 守卫：账本表（AUTO_INCREMENT 实体 IdType.AUTO）的删除谓词必须逐 id 等于
     * 种子脚本显式写入集合，禁止任何 id 区间——段宽 > 种子行数时自增计数器落进同一段，
     * 运行期真实用户行必被宽区间吞掉（现网实测 portal_free_quota 47/47 重叠）。
     */
    @Test
    void ledgerDeletesUseExactSeedIdSetsNotRanges() throws Exception {
        ClassPathResource resource = new ClassPathResource("sql/portal/V1.0.5__portal_seed_demo.sql");
        assertTrue(resource.exists(), "V1.0.5 未随 ruoyi-portal 打包，无从对账删除谓词");
        String script;
        try (InputStream in = resource.getInputStream()) {
            script = StreamUtils.copyToString(in, StandardCharsets.UTF_8);
        }
        assertSeedIdSetPredicate("portal_free_quota", seedIds(script, "portal_free_quota"));
        assertSeedIdSetPredicate("portal_credit_record", seedIds(script, "portal_credit_record"));
    }

    private List<String> seedIds(String script, String table) {
        List<String> ids = new ArrayList<>();
        java.util.regex.Matcher matcher = java.util.regex.Pattern
            .compile("INSERT INTO " + table + " [^;]*?VALUES \\((\\d+)").matcher(script);
        while (matcher.find()) {
            ids.add(matcher.group(1));
        }
        assertFalse(ids.isEmpty(), table + " 在种子脚本中无显式主键行，删除谓词无从对账");
        return ids;
    }

    private void assertSeedIdSetPredicate(String table, List<String> ids) {
        String delete = deleteTableMap().get(table);
        assertNotNull(delete, "缺少 " + table + " 删除谓词");
        String where = delete.substring(delete.indexOf(" where ") + 7);
        assertFalse(where.contains("between"),
            table + " 不得使用 id 区间：AUTO 计数器接在种子显式主键之后，运行期行必与宽段重叠（DEF-RST-02）");
        Set<String> predicateIds = new java.util.HashSet<>();
        java.util.regex.Matcher matcher = java.util.regex.Pattern.compile("\\d+").matcher(where);
        while (matcher.find()) {
            predicateIds.add(matcher.group());
        }
        assertEquals(new java.util.HashSet<>(ids), predicateIds,
            table + " 删除谓词与 V1.0.5 显式 id 集合不逐 id 同源（双向：既不能漏种子 id，也不能多列脚本之外的 id）");
    }

    @Test
    void agentPurgeFollowsExtMembershipAndRunsFirst() {
        List<String> deletes = Arrays.asList(PortalDemoAdminServiceImpl.DELETES);
        int purge = -1;
        int truncate = -1;
        for (int i = 0; i < deletes.size(); i++) {
            String sql = deletes.get(i);
            if (sql.startsWith("delete a from agent_info")) {
                purge = i;
                assertTrue(sql.contains("join portal_agent_ext"),
                    "智能体必须按 ext 归属清，否则写侧自增段的行永远没有回收路径（根因②）：" + sql);
                assertFalse(sql.contains("between"),
                    "主键区间谓词正是根因②本身，不得回归：" + sql);
            }
            if (sql.equals("delete from portal_agent_ext")) {
                truncate = i;
            }
        }
        assertTrue(purge >= 0, "缺少按 ext 归属的智能体清理语句");
        assertEquals(0, purge, "该清理必须是 DELETES 第一条");
        assertTrue(purge < truncate, "agent_info 清理必须排在 portal_agent_ext 截断之前，否则连接目标先没了");
    }

    private Map<String, String> deleteTableMap() {
        Map<String, String> byTable = new HashMap<>();
        for (String sql : PortalDemoAdminServiceImpl.DELETES) {
            String table = sql.startsWith("delete a from ")
                ? "agent_info"
                : sql.substring("delete from ".length()).split(" ")[0];
            // 同表多条语句时以带 where 的那条为准，它才表达范围口径
            if (!byTable.containsKey(table) || !byTable.get(table).contains(" where ")) {
                byTable.put(table, sql);
            }
        }
        return byTable;
    }

    private int occurrences(String text, String needle) {
        int count = 0;
        int index = text.indexOf(needle);
        while (index >= 0) {
            count++;
            index = text.indexOf(needle, index + needle.length());
        }
        return count;
    }
}
