package org.ruoyi.portal.service.impl;

import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.portal.constant.PortalConstants;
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
import java.util.Set;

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

    /**
     * 重放顺序与 WP-01 安装顺序一致：字典参数 → 内容 → 菜单权限 → 演示账号与账本 → 媒体字典参数 → 媒体种子。
     *
     * <p>v1.1（01-db-schema §11.5 / 03 §13.7）：V1.0.10/V1.0.11 一并重放，重置后课时与资讯媒体引用恢复为
     * 种子态；只重置引用，不删除 OSS 物理文件与 {@code sys_oss} 行。26 个种子智能体经 V1.0.3 的
     * {@code portal_agent_ext} 行重建后回到 {@code access_mode='0'}（A 模式）、{@code timeout_seconds=120}（列默认值）。</p>
     */
    static final String[] SCRIPTS = {
        "sql/portal/V1.0.2__portal_dict_config.sql",
        "sql/portal/V1.0.3__portal_seed_content.sql",
        "sql/portal/V1.0.4__portal_menu_perm.sql",
        "sql/portal/V1.0.5__portal_seed_demo.sql",
        "sql/portal/V1.0.10__portal_media_dict_config.sql",
        "sql/portal/V1.0.11__portal_seed_media.sql"};

    /**
     * 演示种子主键段。删除清单与计数谓词共用同一组常量，杜绝「删的是一套范围、数的是另一套」
     * （DEF-RST-01 根因①）。段值逐字对齐 V1.0.2–V1.0.5 的显式主键。
     *
     * <p>DEF-RST-02（数据丢失，非测试噪声）：账本表 {@code portal_free_quota} /
     * {@code portal_credit_record} 的主键是 {@code AUTO_INCREMENT}（实体 {@code IdType.AUTO}），
     * 种子显式写段首 id 后，自增计数器即落进同一段——运行期新行的 id 与宽区间谓词 100% 重叠
     * （现网读数：portal_free_quota 47 行全表、区间命中 47/47，min …50001 / max …50144）。
     * 因此这两张表的谓词一律收窄为「种子脚本显式写入的 id 集合」，运行期行永不删除。
     * 集合与脚本的同源性由 {@code PortalDemoAdminServiceImplTest} 逐 id 对账强制。</p>
     */
    private static final String ACCOUNT_USER = "user_id between 2300000000000010000 and 2300000000000019999";
    private static final String SEED_CREDIT_RECORD = "id in (2300000000000040001, 2300000000000040002,"
        + " 2300000000000040003, 2300000000000040004, 2300000000000040005, 2300000000000040006)";
    private static final String SEED_INVOCATION = "id between 1001 and 1004";
    private static final String SEED_FREE_QUOTA = "id in (2300000000000050001)";
    private static final String SEED_LOGIN_INFO = "info_id between 2300000000000020000 and 2300000000000029999";
    private static final String SEED_OPER_LOG = "oper_id between 2300000000000060000 and 2300000000000069999";
    private static final String SEED_CONFIG = "config_id between 2200000000000003000 and 2200000000000003999";
    private static final String SEED_DICT_DATA = "dict_code between 2200000000000002000 and 2200000000000002999";
    private static final String SEED_DICT_TYPE = "dict_id between 2200000000000001000 and 2200000000000001999";
    private static final String SEED_MENU = "menu_id between 2300000000000000000 and 2300000000000002999";
    private static final String SEED_ROLE = "role_id between 2300000000000001000 and 2300000000000001999";
    /** 多段并集必须自带括号：与 {@code del_flag} 用 and 连接时，or 的优先级会改变谓词语义 */
    private static final String SEED_PROVIDER = "(id between 2070700000000000000 and 2070700000000000999"
        + " or id between 2100000000000000000 and 2100000000000000999)";
    private static final String SEED_MODEL = "id between 2100000000000000100 and 2100000000000000999";
    private static final String SEED_MCP_TOOL = "id between 2100000000000001100 and 2100000000000001999";

    /**
     * 删除口径：
     * 1) 门户内容域 10 张表整体清空（表内只有演示内容，重建后与种子行数一致；含 v1.1 新增
     *    {@code portal_course_lesson}，必须排在 {@code portal_course} 之前）；
     * 2) 其余基线/账本表只删 V1.0.x 显式主键段，不触碰 QA 运行期新造数据；账本表（free_quota /
     *    credit_record，主键 AUTO_INCREMENT）按种子显式 id 集合删，不按段——见 DEF-RST-02；
     * 3) portal_* 字典与参数删种子段后由脚本重放还原，管理员新增项保留。
     *
     * <p>DEF-RST-01 根因②：智能体不再按 {@code id between 20001 and 20026} 删，改为按
     * {@code portal_agent_ext} 归属清——写侧用例新建的智能体主键是种子段之后连续自增的，
     * id 区间谓词会让这些行永久失去回收路径（每轮 QA 累积一次孤儿泄漏）。该删除必须排在
     * {@code portal_agent_ext} 截断之前，否则连接目标先没了，残留行再也定位不到。</p>
     */
    /** 包内可见：{@code PortalDemoAdminServiceImplTest} 断言「删除清单与计数谓词同源」这条不变式 */
    static final String[] DELETES = {
        "delete a from agent_info a join portal_agent_ext e on e.agent_id = a.id",
        "delete from portal_agent_field",
        "delete from portal_agent_ext",
        "delete from portal_toolbox_item",
        "delete from portal_course_lesson",
        "delete from portal_course_outline",
        "delete from portal_course",
        "delete from portal_news_article",
        "delete from portal_news_channel",
        "delete from portal_nav_site",
        "delete from portal_nav_category",
        "delete from portal_credit_record where " + SEED_CREDIT_RECORD,
        "delete from portal_invocation where " + SEED_INVOCATION,
        "delete from portal_free_quota where " + SEED_FREE_QUOTA,
        "delete from portal_credit_account where " + ACCOUNT_USER,
        "delete from sys_user_role where " + ACCOUNT_USER,
        "delete from sys_user_post where " + ACCOUNT_USER,
        "delete from sys_user where " + ACCOUNT_USER,
        "delete from sys_logininfor where " + SEED_LOGIN_INFO,
        "delete from sys_oper_log where " + SEED_OPER_LOG,
        "delete from sys_config where " + SEED_CONFIG,
        "delete from sys_dict_data where " + SEED_DICT_DATA,
        "delete from sys_dict_type where " + SEED_DICT_TYPE};

    static final Map<String, String> COUNT_SQL = countSql();

    private final DataSource dataSource;
    private final Environment environment;
    private final ISysConfigService configService;
    private final ISysDictTypeService dictTypeService;
    private final PortalCacheEvictor cacheEvictor;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public PortalAdminVo.ResetResult reset() {
        requireDemoProfile();
        requireDemoResetEnabled();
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
        throw new ServiceException(PortalConstants.MSG_DEMO_RESET_PROFILE_BLOCKED);
    }

    /**
     * 服务端开关门（03 §9 HTTP 拒绝语义族表 · 案三）：缺省关闭，漏门调用直接失败而非静默整库重放。
     * <p>与 {@link #requireDemoProfile()} 同位并列，且必须在 {@code reset()} 体内任何 IO 之前抛出，
     * 否则「拒绝即零副作用」由构造保证降级为巧合。
     */
    private void requireDemoResetEnabled() {
        if (!"true".equalsIgnoreCase(environment.getProperty(PortalConstants.CONFIG_DEMO_RESET_ENABLED))) {
            throw new ServiceException(PortalConstants.MSG_DEMO_RESET_SWITCH_OFF);
        }
    }

    private List<String> load(String resource) {
        ClassPathResource item = new ClassPathResource(resource);
        if (!item.exists()) {
            throw new ServiceException(String.format(PortalConstants.MSG_DEMO_SCRIPT_MISSING, resource));
        }
        try (InputStream in = item.getInputStream()) {
            return PortalSqlScriptSplitter.split(StreamUtils.copyToString(in, StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new ServiceException(String.format(PortalConstants.MSG_DEMO_SCRIPT_READ_FAILED, resource));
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

    /**
     * 计数口径与重置管辖范围同源（DEF-RST-01 根因①）。
     *
     * <p>原实现里 {@code select count(1) from sys_menu} 这类整表计数会把基线行一并算进来，
     * 于是 {@code docs/03} §9 承诺的「演示种子子集」值（menus 81 / models 8 / providers 3 …）
     * 在现网结构上永远取不到——不是库态漂移，是谓词与删除清单不同源。此处每个字段都限定到
     * {@link #DELETES} 或 SCRIPTS 显式写入的主键段；确实没有种子段的三项（depts / tenants /
     * packages）保留整表计数并在 {@link #STATE_ONLY_FIELDS} 里显式声明为「库态回显」，
     * 不得被当成重置是否生效的判据。</p>
     */
    private static Map<String, String> countSql() {
        Map<String, String> sql = new LinkedHashMap<>();
        sql.put("categories", "select count(1) from portal_nav_category where del_flag = '0'");
        sql.put("sites", "select count(1) from portal_nav_site where del_flag = '0'");
        sql.put("agents", "select count(1) from portal_agent_ext where del_flag = '0'");
        sql.put("articles", "select count(1) from portal_news_article where del_flag = '0'");
        sql.put("courses", "select count(1) from portal_course where del_flag = '0'");
        sql.put("toolbox", "select count(1) from portal_toolbox_item where del_flag = '0'");
        sql.put("accounts", count("sys_user", ACCOUNT_USER, "del_flag = '0'"));
        sql.put("depts", "select count(1) from sys_dept where del_flag = '0'");
        sql.put("roles", count("sys_role", SEED_ROLE, "del_flag = '0'"));
        sql.put("menus", count("sys_menu", SEED_MENU, null));
        sql.put("tenants", "select count(1) from sys_tenant where del_flag = '0'");
        sql.put("packages", "select count(1) from sys_tenant_package where del_flag = '0'");
        sql.put("providers", count("chat_provider", SEED_PROVIDER, "del_flag = '0'"));
        sql.put("models", count("chat_model", SEED_MODEL, null));
        sql.put("mcpTools", count("mcp_tool_info", SEED_MCP_TOOL, "del_flag = '0'"));
        sql.put("dictTypes", count("sys_dict_type", SEED_DICT_TYPE, null));
        sql.put("configs", count("sys_config", SEED_CONFIG, null));
        sql.put("invocations", count("portal_invocation", SEED_INVOCATION, "del_flag = '0'"));
        sql.put("loginLogs", count("sys_logininfor", SEED_LOGIN_INFO, null));
        sql.put("operLogs", count("sys_oper_log", SEED_OPER_LOG, null));
        return sql;
    }

    private static String count(String table, String segment, String extra) {
        String where = extra == null ? segment : extra + " and " + segment;
        return "select count(1) from " + table + " where " + where;
    }

    /** 无演示种子段、只回显当前库态的字段（详见 docs/03 §9 与 V3.51 根因①） */
    static final Set<String> STATE_ONLY_FIELDS = Set.of("depts", "tenants", "packages");
}
