package org.ruoyi.portal.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 门户修改昵称参数（契约 02 §4.5）
 */
@Data
public class PortalNicknameBody implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /**
     * 昵称（1–20 字符，非空白）
     */
    private String nickname;

}
