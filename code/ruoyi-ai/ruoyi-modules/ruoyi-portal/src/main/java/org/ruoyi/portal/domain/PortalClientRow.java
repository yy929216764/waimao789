package org.ruoyi.portal.domain;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 门户专用 sys_client 行的只读投影（01 §5 E3）。
 *
 * <p>令牌 TTL 必须来自该行的 {@code active_timeout} / {@code timeout}，不得写死（PM seq=276 第 3 条）。
 * 基线 {@code SysClientVo} 在 E3 合并前不含 {@code activeTimeout}，故门户侧自建只读投影，
 * 既不改基线文件，也不依赖 E3 的合并时序。</p>
 */
@Data
public class PortalClientRow implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private String clientId;

    private String clientKey;

    /** 逗号分隔授权类型，门户需包含 password */
    private String grantType;

    private String deviceType;

    /** 令牌活跃超时（秒） */
    private Long activeTimeout;

    /** 令牌固定超时（秒） */
    private Long timeout;

    /** 0 正常 1 停用 */
    private String status;

}
