package org.ruoyi.portal.vo;

import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.fasterxml.jackson.databind.ser.std.ToStringSerializer;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.ruoyi.system.domain.vo.LoginVo;

import java.io.Serial;

/**
 * 门户登录 / 注册出参（契约 02 §4.2）
 *
 * <p>基线 {@link LoginVo} 形状（access_token / refresh_token / expire_in / refresh_expire_in /
 * client_id / scope / openid）+ 门户扩展字段。基线不签发 refresh_token，故 refresh_* 与基线一致为空。</p>
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class PortalLoginVo extends LoginVo {

    @Serial
    private static final long serialVersionUID = 1L;

    /**
     * 门户用户 id
     */
    @JsonSerialize(using = ToStringSerializer.class)
    private Long userId;

    /**
     * 登录邮箱（sys_user.login_email）
     */
    private String email;

    /**
     * 昵称
     */
    private String nickname;

    /**
     * 头像 URL（sys_user.avatar 的 OSS id 转 URL）
     */
    private String avatar;

    /**
     * 当前积分余额
     */
    private Long points;

    /**
     * 本次发放的赠送积分（0 表示未发放）
     */
    private Long giftPoints;

}
