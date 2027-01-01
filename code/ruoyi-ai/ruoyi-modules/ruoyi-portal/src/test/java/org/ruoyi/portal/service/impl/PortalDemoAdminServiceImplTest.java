package org.ruoyi.portal.service.impl;

import org.junit.jupiter.api.Test;
import org.ruoyi.common.core.exception.ServiceException;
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
    void seedScriptsArePackagedOnClasspath() throws Exception {
        for (String script : List.of("V1.0.2__portal_dict_config.sql", "V1.0.3__portal_seed_content.sql",
            "V1.0.4__portal_menu_perm.sql", "V1.0.5__portal_seed_demo.sql")) {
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
