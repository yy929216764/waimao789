package org.ruoyi.portal.service.support;

import org.ruoyi.common.redis.utils.RedisUtils;
import org.ruoyi.common.tenant.helper.TenantHelper;
import org.springframework.stereotype.Component;

/**
 * 门户前台缓存失效入口（docs/06 §6 键清单；写侧只删不写，冷路径由 WP-03 服务重建）
 * <p>
 * 与虚竹 WP-04/05 的幂等/额度键分域：{@link #demoReset()} 才会清理
 * {@code portal:gift:daily:*}、{@code portal:idem:req:*}、{@code portal:quota:user:*}、
 * {@code portal:login:fail:*}，普通内容编辑不得触碰。
 * <p>
 * 所有键统一在 {@link TenantHelper#ignore} 下读写，避免管理端带租户上下文删除时被
 * 租户键前缀处理器改写，与匿名公开接口共用同一无租户前缀键空间。
 */
@Component
public class PortalCacheEvictor {

    private static final String HOME = "portal:home:aggregate";
    private static final String RECOMMEND = "portal:recommend:user:*";
    private static final String NAV_TREE = "portal:nav:tree";
    private static final String SEARCH = "portal:search:kw:*";
    private static final String DICT = "portal:dict:*";

    /** 分类变更：前台分类树、首页聚合、搜索结果均受影响 */
    public void category() {
        TenantHelper.ignore(() -> {
            RedisUtils.deleteObject(NAV_TREE);
            RedisUtils.deleteObject(HOME);
            RedisUtils.deleteKeys(SEARCH);
        });
    }

    /** 站点变更（含上下架、启停、删除） */
    public void nav() {
        category();
    }

    /** 频道/文章变更（列表与面板整体失效） */
    public void news() {
        TenantHelper.ignore(() -> {
            RedisUtils.deleteKeys("portal:news:list:*");
            RedisUtils.deleteKeys("portal:news:detail:*");
            RedisUtils.deleteObject("portal:news:channels");
            RedisUtils.deleteObject("portal:news:data");
            RedisUtils.deleteObject(HOME);
            RedisUtils.deleteKeys(SEARCH);
        });
    }

    /** 单篇文章变更：详情键 + 面板 + 首页 */
    public void newsDetail(Object articleId) {
        TenantHelper.ignore(() -> {
            RedisUtils.deleteObject("portal:news:detail:" + articleId);
            RedisUtils.deleteObject("portal:news:data");
            RedisUtils.deleteKeys("portal:news:list:*");
            RedisUtils.deleteObject(HOME);
            RedisUtils.deleteKeys(SEARCH);
        });
    }

    /** 课程变更（含大纲整体覆盖、课时增删改排） */
    public void course() {
        TenantHelper.ignore(() -> {
            RedisUtils.deleteObject("portal:course:list");
            RedisUtils.deleteObject("portal:course:outline:data");
            RedisUtils.deleteObject("portal:course:lesson:data");
            RedisUtils.deleteKeys("portal:course:detail:*");
            RedisUtils.deleteObject(HOME);
            RedisUtils.deleteKeys(SEARCH);
        });
    }

    /** 单门课程变更（课时增删改排）：详情键 + 列表 + 课时数据 + 首页 + 搜索 */
    public void courseDetail(Object courseId) {
        TenantHelper.ignore(() -> {
            RedisUtils.deleteObject("portal:course:detail:" + courseId);
            RedisUtils.deleteObject("portal:course:list");
            RedisUtils.deleteObject("portal:course:lesson:data");
            RedisUtils.deleteObject(HOME);
            RedisUtils.deleteKeys(SEARCH);
        });
    }

    /** 智能体变更（发布态、计费、额度、字段） */
    public void agent() {
        TenantHelper.ignore(() -> {
            RedisUtils.deleteKeys("portal:agent:list:*");
            RedisUtils.deleteKeys("portal:agent:detail:*");
            RedisUtils.deleteObject("portal:agent:field:data");
            RedisUtils.deleteObject(HOME);
            RedisUtils.deleteKeys(RECOMMEND);
            RedisUtils.deleteKeys(SEARCH);
        });
    }

    public void agentDetail(String slug) {
        TenantHelper.ignore(() -> {
            RedisUtils.deleteObject("portal:agent:detail:" + slug);
            RedisUtils.deleteKeys("portal:agent:list:*");
            RedisUtils.deleteObject(HOME);
        });
    }

    /** 工具箱/字典变更（工具箱无后台页，仅重置时失效） */
    public void dict() {
        TenantHelper.ignore(() -> {
            RedisUtils.deleteKeys(DICT);
        });
    }

    /** 演示数据重置：内容域全部键 */
    public void allContent() {
        TenantHelper.ignore(() -> {
            RedisUtils.deleteObject(HOME);
            RedisUtils.deleteKeys(RECOMMEND);
            RedisUtils.deleteObject(NAV_TREE);
            RedisUtils.deleteKeys(SEARCH);
            RedisUtils.deleteKeys(DICT);
            RedisUtils.deleteKeys("portal:news:*");
            RedisUtils.deleteKeys("portal:course:*");
            RedisUtils.deleteKeys("portal:toolbox:*");
            RedisUtils.deleteKeys("portal:agent:*");
            RedisUtils.deleteKeys("portal:counter:visit:site:*");
            // v1.1：媒体策略缓存（TTL 300s 兜底；03 §13.7 演示重置额外删除）
            RedisUtils.deleteObject("portal:media:policy");
        });
    }

    /** 演示数据重置：额外清掉调用侧幂等/赠送/额度/登录失败标记（虚竹 seq=318 第 1 条） */
    public void demoReset() {
        allContent();
        TenantHelper.ignore(() -> {
            RedisUtils.deleteKeys("portal:gift:daily:*");
            RedisUtils.deleteKeys("portal:idem:req:*");
            RedisUtils.deleteKeys("portal:quota:user:*");
            RedisUtils.deleteKeys("portal:login:fail:*");
        });
    }
}
