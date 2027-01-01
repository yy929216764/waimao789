package org.ruoyi.portal.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 协议 / 隐私 / 帮助 出参（契约 02 §3.16）
 */
@Data
public class PortalLegalVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /** user-agreement | privacy | help */
    private String type;

    private String title;

    /** 正文（服务端静态常量，Markdown） */
    private String content;

    /** 更新时间 yyyy-MM-dd HH:mm:ss */
    private String updatedAt;

}
