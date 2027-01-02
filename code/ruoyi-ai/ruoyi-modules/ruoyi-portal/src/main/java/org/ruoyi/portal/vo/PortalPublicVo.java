package org.ruoyi.portal.vo;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * 门户公开接口出参对象（02-api-portal §3.1–§3.15）
 * <p>
 * 统一口径：ID 一律字符串、0/1 标记一律布尔、tags 逗号串转字符串数组。
 */
public final class PortalPublicVo {

    private PortalPublicVo() {
    }

    /** §3.1 公告胶囊 */
    @Data
    public static class Announcement implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Boolean enabled;
        private String text;
    }

    /** §3.13 智能体卡片 */
    @Data
    public static class AgentCard implements Serializable {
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
        private Boolean isFree;
        private Boolean homeFlag;
        private Integer heatScore;
        private Double rating;
        private List<String> tags;
        @JsonIgnore
        private Integer homeSort;
        @JsonIgnore
        private String tagsRaw;
    }

    /** §3.14 智能体详情 */
    @Data
    @EqualsAndHashCode(callSuper = true)
    public static class AgentDetail extends AgentCard {
        @Serial
        private static final long serialVersionUID = 1L;
        private String description;
        private List<String> highlights;
        private List<FieldDef> form;
        private String invokeHint;
        @JsonIgnore
        private String highlightsJson;
    }

    /** §3.14 动态表单字段 */
    @Data
    public static class FieldDef implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String fieldKey;
        private String fieldLabel;
        private String fieldType;
        private Boolean required;
        private String placeholder;
        private String defaultValue;
        private List<FieldOption> options;
        private Integer minValue;
        private Integer maxValue;
        private Integer sortOrder;
    }

    /** select 字段选项 */
    @Data
    public static class FieldOption implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String label;
        private String value;
    }

    /** portal_agent_field 原始行（options_json 在服务层解析） */
    @Data
    public static class FieldRow implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long agentId;
        private String fieldKey;
        private String fieldLabel;
        private String fieldType;
        private String required;
        private String placeholder;
        private String defaultValue;
        private String optionsJson;
        private Integer minValue;
        private Integer maxValue;
        private Integer sortOrder;
    }

    /** §3.3 导航站点卡片 */
    @Data
    public static class SiteCard implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String id;
        private String categoryId;
        private String categoryCode;
        private String categoryName;
        private String siteName;
        private String siteUrl;
        private String logo;
        private String summary;
        private List<String> tags;
        private Boolean official;
        private Boolean hot;
        private Integer visitCount;
        @JsonIgnore
        private String tagsRaw;
    }

    /** §3.2 导航分类 */
    @Data
    public static class NavCategory implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String id;
        private String categoryName;
        private String categoryCode;
        private String icon;
        private Integer sortOrder;
        private Integer siteCount;
    }

    /** §3.2 + §3.3 缓存载体（portal:nav:tree） */
    @Data
    public static class NavTree implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private List<NavCategory> categories;
        private List<SiteCard> sites;
    }

    /** §3.3 站点列表结果 */
    @Data
    public static class SiteListResult implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Integer total;
        private List<SiteCard> items;
    }

    /** §3.5 资讯频道 */
    @Data
    public static class NewsChannel implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String id;
        private String channelName;
        private String channelCode;
        private Integer sortOrder;
        private Integer articleCount;
    }

    /** §3.6 资讯卡片 */
    @Data
    public static class ArticleCard implements Serializable {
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
        private Integer viewCount;
        @JsonIgnore
        private String tagsRaw;
    }

    /** §3.7 资讯详情 */
    @Data
    @EqualsAndHashCode(callSuper = true)
    public static class ArticleDetail extends ArticleCard {
        @Serial
        private static final long serialVersionUID = 1L;
        private String content;
        private List<ArticleCard> related;
    }

    /** §3.8 课程卡片 */
    @Data
    public static class CourseCard implements Serializable {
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
        @JsonIgnore
        private String tagsRaw;
    }

    /** §3.9 课程大纲小节 */
    @Data
    public static class Outline implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Integer sortOrder;
        private String sectionTitle;
        private String content;
    }

    /** portal_course_outline 原始行（服务层按课程分组） */
    @Data
    public static class OutlineRow implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long courseId;
        private Integer sortOrder;
        private String sectionTitle;
        private String content;
    }

    /** sys_dict_data 项（code + label） */
    @Data
    public static class DictItem implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String code;
        private String name;
    }

    /** §9.2 课程课时（公开出参；id 字符串输出，按 content_type 仅回显对应内容字段） */
    @Data
    public static class LessonVo implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String id;
        private String lessonTitle;
        private String contentType;
        private String contentMd;
        private String videoUrl;
        private String cover;
        private Integer durationSeconds;
        private Integer sortOrder;
    }

    /** portal_course_lesson 原始行（服务层按课程分组并装配 LessonVo） */
    @Data
    public static class LessonRow implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long id;
        private Long courseId;
        private String lessonTitle;
        private String contentType;
        private String contentMd;
        private String videoUrl;
        private String cover;
        private Integer durationSeconds;
        private Integer sortOrder;
    }

    /** §3.9 课程详情 */
    @Data
    @EqualsAndHashCode(callSuper = true)
    public static class CourseDetail extends CourseCard {
        @Serial
        private static final long serialVersionUID = 1L;
        private String intro;
        private List<Outline> outline;
        private List<LessonVo> lessons;
        private List<CourseCard> related;
    }

    /** §3.11 工具箱卡片 */
    @Data
    public static class ToolboxCard implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String id;
        private String itemCode;
        private String itemName;
        private String stageCode;
        private String stageName;
        private String formCode;
        private String formName;
        private String priority;
        private String priorityName;
        private String summary;
        private Boolean onlineFlag;
        private Boolean isP0;
    }

    /** portal_toolbox_item 原始行（名称翻译与详情字段在服务层处理） */
    @Data
    public static class ToolboxRow implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long id;
        private String itemCode;
        private String itemName;
        private String stageCode;
        private String formCode;
        private String priority;
        private String summary;
        private Boolean onlineFlag;
        private String usageDesc;
        private Long agentId;
        private String sourceName;
        private String sourceUrl;
    }

    /** §3.12 用法四要素 */
    @Data
    public static class ToolUsage implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String role = "";
        private String input = "";
        private String output = "";
        private String check = "";
    }

    /** §3.12 关联智能体 */
    @Data
    public static class AgentSuggestion implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String agentId;
        private String slug;
        private String agentName;
    }

    /** §3.12 工具箱详情 */
    @Data
    @EqualsAndHashCode(callSuper = true)
    public static class ToolboxDetail extends ToolboxCard {
        @Serial
        private static final long serialVersionUID = 1L;
        private ToolUsage usage;
        private String sourceName;
        private String sourceUrl;
        private AgentSuggestion agentSuggestion;
    }

    /** §3.10 筛选项 */
    @Data
    public static class FacetItem implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String code;
        private String name;
        private Integer count;
    }

    /** §3.10 筛选面 */
    @Data
    public static class ToolboxFacets implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Integer total;
        private List<FacetItem> stages;
        private List<FacetItem> forms;
        private List<FacetItem> priorities;
    }

    /** §3.1 资讯面板 */
    @Data
    public static class NewsPanel implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String mode;
        private List<ArticleCard> items;
        private Integer total;
    }

    /** §3.1 首页聚合 */
    @Data
    public static class Home implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Announcement announcement;
        private NewsPanel newsPanel;
        private List<AgentCard> agents;
        private Integer agentTotal;
        private List<SiteCard> sites;
        private Integer siteTotal;
        private List<CourseCard> courses;
        private Integer courseTotal;
        private List<String> hotKeywords;
    }

    /** §3.15 搜索分组 */
    @Data
    public static class SearchGroup implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Integer total;
        private List<?> items;
        private Boolean failed;
    }

    /** §3.15 搜索结果 */
    @Data
    public static class SearchResult implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String q;
        private Integer total;
        private Map<String, SearchGroup> groups;
    }
}
