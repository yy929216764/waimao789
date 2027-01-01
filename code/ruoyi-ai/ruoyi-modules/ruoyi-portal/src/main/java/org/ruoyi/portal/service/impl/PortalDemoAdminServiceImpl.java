package org.ruoyi.portal.service.impl;

import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.portal.service.IPortalDemoAdminService;
import org.ruoyi.portal.service.support.PortalCacheEvictor;
import org.ruoyi.portal.service.support.PortalSqlScriptSplitter;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.ruoyi.system.service.ISysConfigService;
import org.ruoyi.system.service.ISysDictTypeService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.util.StreamUtils;

import javax.sql.DataSource;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 门户后台 · 演示数据重置实现（03-api-admin §9）
 * <p>
 * 单一入口（虚竹 seq=318 第 1 条）：先按 WP-01 种子主键段删除演示态数据，再原样重放
 * `docs/script/sql/portal/V1.0.2–V1.0.5`（脚本随 ruoyi-portal 打包进 classpath，保持单一来源），
 * 最后重建 sys_config / sys_dict 缓存并清掉门户侧全部 Redis 键（含调用侧幂等标记）。
 * 约束：不重置 sys_client、不删除 portal_* 字典/参数的新增项、不改动当前登录后台账号口令。
 */
@Service
@RequiredArgsConstructor
public class PortalDemoAdminServiceImpl implements IPortalDemoAdminService {

    private static final Logger log = LoggerFactory.getLogger(PortalDemoAdminServiceImpl.class);
    private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    /** 重放顺序与 WP-01 安装顺序一致：字典参数 → 内容 → 菜单权限 → 演示账号与账本 */
    private static final String[] SCRIPTS = {
        "sql/portal/V1.0.2__portal_dict_config.sql",
        "sql/portal/V1.0.3__portal_seed_content.sql",
        "sql/portal/V1.0.4__portal_menu_perm.sql",
        "sql/portal/V1.0.5__portal_seed_demo.sql"};

    /**
     * 删除口径：
     * 1) 门户内容域 9 张表整体清空（表内只有演示内容，重建后与种子行数一致）；
     * 2) 其余基线/账本表只删 V1.0.x 显式主键段，不触碰 QA 运行期新造数据；
     * 3) portal_* 字典与参数删种子段后由脚本重放还原，管理员新增项保留。
     */
    private static final String[] DELETES = {
        "delete from portal_agent_field",
        "delete from portal_agent_ext",
        "delete from portal_toolbox_item",
        "delete from portal_course_outline",
        "delete from portal_course",
        "delete from portal_news_article",
        "delete from portal_news_channel",
        "delete from portal_nav_site",
        "delete from portal_nav_category",
        "delete from agent_info where id between 20001 and 20026",
        "delete from portal_credit_record where id between 2300000000000040000 and 2300000000000049999",
        "delete from portal_invocation where id between 1001 and 1004",
        "delete from portal_free_quota where id between 2300000000000050000 and 2300000000000059999",
        "delete from portal_credit_account where user_id between 2300000000000010000 and 2300000000000019999",
        "delete from sys_user_role where user_id between 2300000000000010000 and 2300000000000019999",
        "delete from sys_user_post where user_id between 2300000000000010000 and 2300000000000019999",
        "delete from sys_user where user_id between 2300000000000010000 and 2300000000000019999",
        "delete from sys_logininfor where info_id between 2300000000000020000 and 2300000000000029999",
        "delete from sys_oper_log where oper_id between 2300000000000060000 and 2300000000000069999",
        "delete from sys_config where config_id between 2200000000000003000 and 2200000000000003999",
        "delete from sys_dict_data where dict_code between 2200000000000002000 and 2200000000000002999",
        "delete from sys_dict_type where dict_id between 2200000000000001000 and 2200000000000001999"};

    private static final Map<String, String> COUNT_SQL = countSql();

    private final DataSource dataSource;
    private final Environment environment;
    private final ISysConfigService configService;
    private final ISysDictTypeService dictTypeService;
    private final PortalCacheEvictor cacheEvictor;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public PortalAdminVo.ResetResult reset() {
        requireDemoProfile();
        JdbcTemplate jdbc = new JdbcTemplate(dataSource);
        for (String sql : DELETES) {
            jdbc.update(sql);
        }
        List<String> statements = new ArrayList<>();
        for (String script : SCRIPTS) {
            statements.addAll(load(script));
        }
        for (String sql : statements) {
            jdbc.update(sql);
        }
        PortalAdminVo.ResetResult result = new PortalAdminVo.ResetResult();
        result.setResetAt(LocalDateTime.now().format(TS));
        result.setCounts(count(jdbc));
        afterCommit();
        return result;
    }

    /** 仅 dev/test 允许重置（PM 决策 A3） */
    private void requireDemoProfile() {
        for (String profile : environment.getActiveProfiles()) {
            if ("dev".equalsIgnoreCase(profile) || "test".equalsIgnoreCase(profile)) {
                return;
            }
        }
        throw new ServiceException("当前环境不允许重置演示数据");
    }

    private List<String> load(String resource) {
        ClassPathResource item = new ClassPathResource(resource);
        if (!item.exists()) {
            throw new ServiceException("演示数据脚本缺失：" + resource);
        }
        try (InputStream in = item.getInputStream()) {
            return PortalSqlScriptSplitter.split(StreamUtils.copyToString(in, StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new ServiceException("演示数据脚本读取失败：" + resource);
        }
    }

    private Map<String, Integer> count(JdbcTemplate jdbc) {
        Map<String, Integer> counts = new LinkedHashMap<>();
        COUNT_SQL.forEach((key, sql) -> {
            Integer value = jdbc.queryForObject(sql, Integer.class);
            counts.put(key, value == null ? 0 : value);
        });
        return counts;
    }

    /** 缓存重建必须发生在事务提交之后，否则并发读会把旧值重新写回 */
    private void afterCommit() {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            refreshCaches();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                refreshCaches();
            }
        });
    }

    private void refreshCaches() {
        configService.resetConfigCache();
        dictTypeService.resetDictCache();
        cacheEvictor.demoReset();
        log.info("门户演示数据已重置，参数与字典缓存、portal:* 缓存已重建");
    }

    private static Map<String, String> countSql() {
        Map<String, String> sql = new LinkedHashMap<>();
        sql.put("categories", "select count(1) from portal_nav_category where del_flag = '0'");
        sql.put("sites", "select count(1) from portal_nav_site where del_flag = '0'");
        sql.put("agents", "select count(1) from portal_agent_ext where del_flag = '0'");
        sql.put("articles", "select count(1) from portal_news_article where del_flag = '0'");
        sql.put("courses", "select count(1) from portal_course where del_flag = '0'");
        sql.put("toolbox", "select count(1) from portal_toolbox_item where del_flag = '0'");
        sql.put("accounts", "select count(1) from sys_user where del_flag = '0' and user_id between 2300000000000010000 and 2300000000000019999");
        sql.put("depts", "select count(1) from sys_dept where del_flag = '0'");
        sql.put("roles", "select count(1) from sys_role where del_flag = '0'");
        sql.put("menus", "select count(1) from sys_menu");
        sql.put("tenants", "select count(1) from sys_tenant where del_flag = '0'");
        sql.put("packages", "select count(1) from sys_tenant_package where del_flag = '0'");
        sql.put("providers", "select count(1) from chat_provider where del_flag = '0'");
        sql.put("models", "select count(1) from chat_model");
        sql.put("mcpTools", "select count(1) from mcp_tool_info where del_flag = '0'");
        sql.put("dictTypes", "select count(1) from sys_dict_type");
        sql.put("configs", "select count(1) from sys_config");
        sql.put("invocations", "select count(1) from portal_invocation where del_flag = '0'");
        sql.put("loginLogs", "select count(1) from sys_logininfor");
        sql.put("operLogs", "select count(1) from sys_oper_log");
        return sql;
    }
}
