package org.ruoyi.portal.domain;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 调用侧智能体读模型（agent_info × portal_agent_ext × 分类启用状态，02 §5.2 在线判定所需字段）
 */
@Data
public class PortalAgentContext implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Long agentId;

    private String agentName;

    /** agent_info.status：0 正常 1 停用 */
    private String agentStatus;

    private String slug;

    private String categoryCode;

    /** portal_agent_ext.publish_status：0 上架 1 草稿 2 下架 */
    private String publishStatus;

    /** ext.del_flag：0 存在 2 删除 */
    private String extDelFlag;

    /** 分类是否启用（portal_nav_category.status='0'；无分类编码时视为启用） */
    private String categoryStatus;

    /** 输出格式：0 Markdown 1 HTML */
    private String outputFormat;

    private Integer pointsPerCall;

    /** 额度类型：0 每日 1 总量 2 不限 */
    private String quotaType;

    private Integer quotaCount;

    /** 接入模式：0 基线编排（A） 1 百炼应用（B） */
    private String accessMode;

    /** B 模式调用依据：百炼应用 App ID */
    private String platformAppCode;

    /** 单智能体超时秒数（30–600；NULL/越界回退 portal.invoke.timeout） */
    private Integer timeoutSeconds;
}
