package org.ruoyi.portal.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 门户登录参数（契约 02 §4.2）
 *
 * <p>校验在服务端手工执行，以便返回契约固定文案，不走 Bean Validation。</p>
 */
@Data
public class PortalLoginBody implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /**
     * 登录邮箱
     */
    private String email;

    /**
     * 密码
     */
    private String password;

    // 租户固定为默认租户 000000（PM seq=273 拍板）：服务端不读取也不校验前端提交的 tenantId。

}
