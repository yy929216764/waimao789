package org.ruoyi.portal.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;
import org.ruoyi.portal.vo.PortalPublicVo;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 门户后台接口入参集合（03-api-admin §4/§5/§6.1/§9）
 * <p>
 * 仅承载「形状」校验（必填、长度）；业务校验（唯一性、引用守卫、枚举取值、字典范围）在服务层完成，
 * 以便按契约返回具体原因文案。
 */
public final class PortalAdminBo {

    private PortalAdminBo() {
    }

    /** §4.1 分类新增/编辑 */
    @Data
    public static class CategorySave implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long id;
        @NotBlank(message = "分类编码不能为空")
        @Size(max = 50, message = "分类编码长度不能超过 50 个字符")
        private String categoryCode;
        @NotBlank(message = "分类名称不能为空")
        @Size(max = 50, message = "分类名称不能超过 50 个字符")
        private String categoryName;
        @Size(max = 255, message = "图标长度不能超过 255 个字符")
        private String icon;
        @Size(max = 255, message = "说明长度不能超过 255 个字符")
        private String description;
        private Integer sortOrder;
        private String status;
        @Size(max = 500, message = "备注长度不能超过 500 个字符")
        private String remark;
    }

    /** §4.2 站点新增/编辑 */
    @Data
    public static class NavSave implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long id;
        @NotNull(message = "所属分类不能为空")
        private Long categoryId;
        @NotBlank(message = "站点名称不能为空")
        @Size(max = 100, message = "站点名称不能超过 100 个字符")
        private String siteName;
        @NotBlank(message = "来源链接不能为空")
        @Size(max = 500, message = "来源链接长度不能超过 500 个字符")
        private String siteUrl;
        @Size(max = 255, message = "图标长度不能超过 255 个字符")
        private String logo;
        @Size(max = 255, message = "摘要长度不能超过 255 个字符")
        private String summary;
        private List<String> tags;
        private Boolean official;
        private Boolean hot;
        private Integer sortOrder;
        private String status;
        @Size(max = 500, message = "备注长度不能超过 500 个字符")
        private String remark;
    }

    /** 通用状态开关（分类 / 站点 / 课程 / 文章） */
    @Data
    public static class ChangeStatus implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        @NotNull(message = "主键不能为空")
        private Long id;
        @NotBlank(message = "状态不能为空")
        private String status;
    }

    /** §4.3 文章新增/编辑 */
    @Data
    public static class ArticleSave implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long id;
        @NotNull(message = "所属频道不能为空")
        private Long channelId;
        @NotBlank(message = "标题不能为空")
        @Size(max = 200, message = "标题不能超过 200 个字符")
        private String title;
        @Size(max = 500, message = "封面长度不能超过 500 个字符")
        private String cover;
        @Size(max = 500, message = "摘要长度不能超过 500 个字符")
        private String summary;
        private String content;
        @Size(max = 100, message = "来源长度不能超过 100 个字符")
        private String sourceName;
        @Size(max = 500, message = "来源链接长度不能超过 500 个字符")
        private String sourceUrl;
        private String publishDate;
        private String snapshotDate;
        private String region;
        private String industry;
        private List<String> tags;
        private Boolean top;
        private String isDraft;
        private String status;
        @Size(max = 500, message = "备注长度不能超过 500 个字符")
        private String remark;
    }

    /** §4.4 课程大纲项（数组顺序即 sort_order） */
    @Data
    public static class OutlineInput implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        @Size(max = 200, message = "章节标题不能超过 200 个字符")
        private String sectionTitle;
        @Size(max = 500, message = "章节要点长度不能超过 500 个字符")
        private String content;
    }

    /** §4.4 课程新增/编辑 */
    @Data
    public static class CourseSave implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long id;
        @NotBlank(message = "课程名称不能为空")
        @Size(max = 200, message = "课程名称不能超过 200 个字符")
        private String courseName;
        @Size(max = 255, message = "副标题长度不能超过 255 个字符")
        private String subTitle;
        @Size(max = 100, message = "讲师长度不能超过 100 个字符")
        private String lecturer;
        @Size(max = 100, message = "机构长度不能超过 100 个字符")
        private String orgName;
        @Size(max = 500, message = "封面长度不能超过 500 个字符")
        private String cover;
        private String level;
        private Integer lessonCount;
        private Integer durationMinutes;
        private List<String> tags;
        private String intro;
        private String status;
        private Integer sortOrder;
        @Size(max = 500, message = "备注长度不能超过 500 个字符")
        private String remark;
        private List<OutlineInput> outline;
    }

    /** §13.4 课时新增/编辑（业务校验文案在服务层按契约返回） */
    @Data
    public static class LessonSave implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long id;
        private String lessonTitle;
        private String contentType;
        private String contentMd;
        private String videoUrl;
        private String videoOssId;
        private String cover;
        private Integer durationSeconds;
        private Integer sortOrder;
    }

    /** §13.4 课时排序：数组顺序即新的 sort_order（从 1 递增） */
    @Data
    public static class LessonSort implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private List<String> lessonIds;
    }

    /** §5 智能体组合保存 */
    @Data
    public static class AgentSave implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long id;
        private String slug;
        @NotBlank(message = "工具名称不能为空")
        @Size(max = 200, message = "工具名称不能超过 200 个字符")
        private String agentName;
        @Size(max = 255, message = "副标题长度不能超过 255 个字符")
        private String subtitle;
        @Size(max = 255, message = "摘要长度不能超过 255 个字符")
        private String summary;
        private String description;
        @Size(max = 255, message = "图标长度不能超过 255 个字符")
        private String icon;
        private String categoryCode;
        private String outputFormat;
        private Integer pointsPerCall;
        private String quotaType;
        private Integer quotaCount;
        private Boolean homeFlag;
        private Integer homeSort;
        private String publishStatus;
        private List<String> highlights;
        private List<String> tags;
        @Size(max = 100, message = "平台调用编码长度不能超过 100 个字符")
        private String platformAppCode;
        private String accessMode;
        private String providerCode;
        private Integer timeoutSeconds;
        private Long modelId;
        private Boolean enableThinking;
        private String systemPrompt;
        private List<String> mcpToolIds;
        private Integer heatScore;
        private Double rating;
        private Integer sortOrder;
        @Size(max = 500, message = "备注长度不能超过 500 个字符")
        private String remark;
        private List<PortalPublicVo.FieldDef> fields;
    }

    /** §5 发布状态切换 */
    @Data
    public static class AgentPublish implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        @NotNull(message = "主键不能为空")
        private Long id;
        @NotBlank(message = "发布状态不能为空")
        private String publishStatus;
    }

    /** §5 首页固定位 */
    @Data
    public static class AgentHome implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        @NotNull(message = "主键不能为空")
        private Long id;
        private Boolean homeFlag;
        private Integer homeSort;
    }

    /** §6.1 门户用户启停 */
    @Data
    public static class UserStatus implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        @NotBlank(message = "状态不能为空")
        private String status;
    }
}
