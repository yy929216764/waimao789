package org.ruoyi.chat.domain.dto;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 门户引用计数行（03-api-admin §5/§7/§10：模型数、智能体数实时 count，不落库）
 */
@Data
public class PortalRefCounter implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /** 维度主键（模型 id） */
    private Long id;

    /** 维度编码（供应商 provider_code） */
    private String code;

    /** 引用数量 */
    private Integer total;
}
