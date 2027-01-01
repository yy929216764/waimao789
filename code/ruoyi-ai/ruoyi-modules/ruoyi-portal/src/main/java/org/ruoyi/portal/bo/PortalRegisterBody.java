package org.ruoyi.portal.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 门户注册参数（契约 02 §4.1）
 *
 * <p>租户固定为默认租户 {@code 000000}，不接受前端传入（契约 v1.0 修订）。</p>
 */
@Data
public class PortalRegisterBody implements Serializable {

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

    /**
     * 确认密码，必填且须与 {@link #password} 一致
     */
    private String passwordConfirm;

}
