package org.ruoyi.portal.domain;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * sys_user 门户侧读模型（含 E1 新增列 login_email；基线 SysUser 实体不含该列，故门户自建读模型，
 * 避免改动 ruoyi-system 基线文件）。
 */
@Data
public class PortalUserView implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Long userId;

    private Long deptId;

    private String userName;

    private String nickName;

    private String userType;

    private String status;

    private String password;

    private Long avatar;

    private String loginEmail;

    private String tenantId;

    private Date createTime;
}
