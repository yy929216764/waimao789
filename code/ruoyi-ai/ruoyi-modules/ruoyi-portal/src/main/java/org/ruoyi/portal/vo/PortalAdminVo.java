package org.ruoyi.portal.vo;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;
import java.util.Map;

/**
 * 门户后台接口出参集合（03-api-admin §3/§4/§5/§6.1/§9）
 * <p>
 * 口径：主键一律字符串输出；0/1 标记字段转 boolean；tags 输出字符串数组；
 * 时间为 yyyy-MM-dd HH:mm:ss 字符串（由服务层格式化，避免 Long/Date 序列化歧义）。
 */
public final class PortalAdminVo {

    private PortalAdminVo() {
    }

    /** 通用「ID + 数量」聚合行（服务层内部装配用，不直接出参） */
    @Data
    public static class CountItem implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long id;
        private Integer total;
    }

    /** 通用「日期 + 数量」趋势行 */
    @Data
    public static class DayCount implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String day;
        private Integer total;
    }

    // ---------------------------------------------------------------- §4.1 分类

    /** 分类列表行 */
    @Data
    public static class CategoryRow implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String id;
        private String categoryCode;
        private String categoryName;
        private String icon;
        private String description;
        private Integer sortOrder;
        private String status;
        private Integer siteCount;
        private String createTime;
    }

    // ---------------------------------------------------------------- §4.2 资源导航

    /** 站点列表行 */
    @Data
    public static class NavRow implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String id;
        private String siteName;
        private String siteUrl;
        private String logo;
        private String summary;
        private List<String> tags;
        private String categoryId;
        private String categoryCode;
        private String categoryName;
        private Boolean official;
        private Boolean hot;
        private Integer visitCount;
        private Integer sortOrder;
        private String status;
        private String createTime;
    }

    // ---------------------------------------------------------------- §4.3 资讯

    /** 频道行 */
    @Data
    public static class ChannelRow implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String id;
        private String channelCode;
        private String channelName;
        private Integer sortOrder;
        private String status;
        private Integer articleCount;
    }

    /** 文章列表行（不含正文） */
    @Data
    public static class ArticleRow implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String id;
        private String channelId;
        private String channelCode;
        private String channelName;
        private String title;
        private String summary;
        private String cover;
        private String sourceName;
        private String sourceUrl;
        private String publishDate;
        private String snapshotDate;
        private String region;
        private String industry;
        private List<String> tags;
        private Boolean top;
        private String isDraft;
        private String status;
        private Integer viewCount;
        private String createTime;
        private String updateTime;
    }

    /** 文章详情 = 列表行 + 正文 */
    @Data
    @lombok.EqualsAndHashCode(callSuper = true)
    public static class ArticleDetail extends ArticleRow {
        @Serial
        private static final long serialVersionUID = 1L;
        private String content;
    }

    // ---------------------------------------------------------------- §4.4 课程

    /** 课程列表行 */
    @Data
    public static class CourseRow implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String id;
        private String courseName;
        private String subTitle;
        private String lecturer;
        private String orgName;
        private String cover;
        private String level;
        private Integer lessonCount;
        private Integer durationMinutes;
        private List<String> tags;
        private String status;
        private Integer sortOrder;
        private Integer outlineCount;
        private String createTime;
        private String updateTime;
    }

    /** 课程详情 = 列表行 + 简介 + 大纲 */
    @Data
    @lombok.EqualsAndHashCode(callSuper = true)
    public static class CourseDetail extends CourseRow {
        @Serial
        private static final long serialVersionUID = 1L;
        private String intro;
        private List<PortalPublicVo.OutlineRow> outline;
    }

    /** 课程大纲写侧行（sortOrder 即数组顺序） */
    @Data
    public static class OutlineWrite implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Integer sortOrder;
        private String sectionTitle;
        private String content;
    }

    /** §13.4 课时后台行（列表/详情出参） */
    @Data
    public static class LessonAdminRow implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String id;
        private String courseId;
        private String lessonTitle;
        private String contentType;
        private String contentMd;
        private String videoUrl;
        private String videoOssId;
        private String cover;
        private Integer durationSeconds;
        private Integer sortOrder;
        private String createTime;
        private String updateTime;
    }

    // ---------------------------------------------------------------- §5 AI 工具管理

    /** 智能体列表行 */
    @Data
    public static class AgentRow implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String id;
        private String slug;
        private String agentName;
        private String subtitle;
        private String summary;
        private String icon;
        private String categoryCode;
        private String categoryName;
        private String outputFormat;
        private Integer pointsPerCall;
        private String quotaType;
        private Integer quotaCount;
        private Boolean homeFlag;
        private Integer homeSort;
        private String publishStatus;
        private String accessMode;
        private Integer timeoutSeconds;
        private String modelId;
        private String modelName;
        private String providerCode;
        private String providerName;
        private Boolean enableThinking;
        private List<String> mcpToolIds;
        private Integer heatScore;
        private Double rating;
        private Integer invocationCount;
        private Integer sortOrder;
        private String createTime;
        private String updateTime;
        /** agent_info.mcp_tool_ids 原始 JSON（服务层解析为 mcpToolIds 后不出参） */
        @JsonIgnore
        private String mcpToolIdsRaw;
    }

    /** 智能体详情 = 列表行 + 富字段 + 输入字段 */
    @Data
    @lombok.EqualsAndHashCode(callSuper = true)
    public static class AgentDetail extends AgentRow {
        @Serial
        private static final long serialVersionUID = 1L;
        private String description;
        private List<String> highlights;
        private List<String> tags;
        private String systemPrompt;
        private String platformAppCode;
        private List<PortalPublicVo.FieldDef> fields;
        private String remark;
        /** portal_agent_ext.highlights_json 原始 JSON */
        @JsonIgnore
        private String highlightsRaw;
        /** portal_agent_ext.tags 原始逗号串 */
        @JsonIgnore
        private String tagsRaw;
    }

    // ---------------------------------------------------------------- §3.1 运营概览

    /** 运营概览出参 */
    @Data
    public static class Dashboard implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Cards cards;
        private Trend trend;
        private List<RecentInvocation> recentInvocations;
        private List<TopAgent> topAgents;
    }

    /** 概览卡片 */
    @Data
    public static class Cards implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Integer agentTotal;
        private Integer agentOnline;
        private Integer agentDraft;
        private Integer agentOffline;
        private Integer userTotal;
        private Integer portalUserTotal;
        private Integer siteTotal;
        private Integer articleTotal;
        private Integer courseTotal;
        private Integer invocationTotal;
        private Integer invocationSuccess;
        private Integer invocationFailed;
        private Integer invocationTimeout;
        private Integer pointsIssued;
        private Integer pointsConsumed;
        private Integer pointsBalanceTotal;
    }

    /** 概览趋势（三数组与 dates 等长） */
    @Data
    public static class Trend implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private List<String> dates;
        private List<Integer> invocations;
        private List<Integer> newUsers;
        private List<Integer> pointsConsumed;
    }

    /** 最近调用行 */
    @Data
    public static class RecentInvocation implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String id;
        private String agentName;
        private String userNickname;
        private String status;
        private String statusLabel;
        private Integer costPoints;
        private String createTime;
    }

    /** 调用 TOP 智能体行 */
    @Data
    public static class TopAgent implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String agentId;
        private String agentName;
        private Integer invocationCount;
        private Integer pointsConsumed;
    }

    // ---------------------------------------------------------------- §6.1 门户用户

    /** 门户用户列表行 */
    @Data
    public static class PortalUserRow implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String userId;
        private String email;
        private String nickname;
        private String avatar;
        private String status;
        private Integer points;
        private Integer totalEarned;
        private Integer totalUsed;
        private FreeQuotaSummary freeQuotaSummary;
        private Integer invocationCount;
        private String registerTime;
        private String lastLoginTime;
        private String lastLoginIp;
    }

    /** 门户用户详情 = 列表行 + 额度明细 + 最近流水 */
    @Data
    @lombok.EqualsAndHashCode(callSuper = true)
    public static class PortalUserDetail extends PortalUserRow {
        @Serial
        private static final long serialVersionUID = 1L;
        private List<QuotaRow> quotas;
        private List<LedgerRow> recentRecords;
    }

    /** 免费额度汇总（口径同 03 §6.1 注） */
    @Data
    public static class FreeQuotaSummary implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Integer dailyRemaining;
        private Integer totalRemaining;
        private Integer unlimitedCount;
    }

    /** 额度明细行 */
    @Data
    public static class QuotaRow implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String id;
        private String agentId;
        private String agentName;
        private String quotaType;
        private String period;
        private Integer totalCount;
        private Integer usedCount;
        private Integer refundCount;
        private Integer remaining;
    }

    /** 积分流水行（只读） */
    @Data
    public static class LedgerRow implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String id;
        private String changeType;
        private String changeTypeLabel;
        private Integer points;
        private Integer balanceAfter;
        private String reason;
        private String agentId;
        private String invocationId;
        private String createTime;
    }

    /** 「用户 + 额度汇总」装配行（mapper 内部用） */
    @Data
    public static class UserQuotaSummary implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long userId;
        private Integer dailyRemaining;
        private Integer totalRemaining;
        private Integer unlimitedCount;
    }

    // ---------------------------------------------------------------- §9 重置演示数据

    /** 重置结果 */
    @Data
    public static class ResetResult implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String resetAt;
        private Map<String, Integer> counts;
    }

    /** 智能体列表装配用的分类名映射行 */
    @Data
    public static class CodeName implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        @JsonIgnore
        private Long id;
        private String code;
        private String name;
    }

    /** chat_model 装配行（绑定校验与列表展示） */
    @Data
    public static class ModelRef implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long id;
        private String name;
        private String providerCode;
        private String category;
        private String status;
        private Integer maxOutput;
    }

    /** chat_provider 装配行 */
    @Data
    public static class ProviderRef implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long id;
        private String name;
        private String code;
        private String status;
    }

    /** mcp_tool_info 装配行（状态校验与名称展示） */
    @Data
    public static class ToolRef implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long id;
        private String name;
        private String status;
    }

    /** agent_info 原样装配行（后台列表/详情拼装用，不出参） */
    @Data
    public static class AgentRef implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long id;
        private String agentName;
        private String agentDescribe;
        private String agentShow;
        private Long modelId;
        private String enableThinking;
        private String systemPrompt;
        private String mcpToolIds;
        private String status;
        private String remark;
        private java.util.Date createTime;
        private java.util.Date updateTime;
    }
}
