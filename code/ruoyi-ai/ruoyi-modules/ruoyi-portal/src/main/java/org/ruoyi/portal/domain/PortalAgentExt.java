package org.ruoyi.portal.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.ruoyi.common.tenant.core.TenantEntity;

import java.math.BigDecimal;

/**
 * 门户智能体扩展配置实体 portal_agent_ext（与基线 agent_info 1:1）
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("portal_agent_ext")
public class PortalAgentExt extends TenantEntity {

    @TableId(value = "id", type = IdType.AUTO)
    private Long id;

    /** agent_info.id */
    private Long agentId;

    private String slug;

    private String categoryCode;

    private String icon;

    private String summary;

    private String subtitle;

    /** 详情亮点 JSON 字符串数组 */
    private String highlightsJson;

    /** 逗号分隔标签 */
    private String tags;

    /** 输出格式：0 Markdown 1 HTML */
    private String outputFormat;

    private Integer pointsPerCall;

    /** 额度类型：0 每日 1 总量 2 不限 */
    private String quotaType;

    private Integer quotaCount;

    private String platformAppCode;

    /** 接入模式：0 基线编排（A，默认） 1 百炼应用（B） */
    private String accessMode;

    /** 单智能体超时秒数（30–600，默认 120） */
    private Integer timeoutSeconds;

    /** 首页精选固定位：0 否 1 是 */
    private String homeFlag;

    private Integer homeSort;

    /** 门户发布状态：0 上架 1 草稿 2 下架 */
    private String publishStatus;

    private Integer heatScore;

    private BigDecimal rating;

    private Integer sortOrder;

    private String remark;

    @TableLogic(value = "0", delval = "2")
    private String delFlag;

}
