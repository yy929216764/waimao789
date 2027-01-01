package org.ruoyi.portal.vo;

import cn.idev.excel.annotation.ExcelIgnoreUnannotated;
import cn.idev.excel.annotation.ExcelProperty;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 门户用户导出行（03-api-admin §6.1 export；不含口令、令牌与密钥）
 */
@Data
@ExcelIgnoreUnannotated
public class PortalUserExportVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @ExcelProperty(value = "用户ID")
    private String userId;

    @ExcelProperty(value = "登录邮箱")
    private String email;

    @ExcelProperty(value = "昵称")
    private String nickname;

    @ExcelProperty(value = "状态")
    private String statusLabel;

    @ExcelProperty(value = "当前积分")
    private Integer points;

    @ExcelProperty(value = "累计获得")
    private Integer totalEarned;

    @ExcelProperty(value = "累计消耗")
    private Integer totalUsed;

    @ExcelProperty(value = "每日剩余额度")
    private Integer dailyRemaining;

    @ExcelProperty(value = "总量剩余额度")
    private Integer totalRemaining;

    @ExcelProperty(value = "不限额度工具数")
    private Integer unlimitedCount;

    @ExcelProperty(value = "调用次数")
    private Integer invocationCount;

    @ExcelProperty(value = "注册时间")
    private String registerTime;

    @ExcelProperty(value = "最近登录时间")
    private String lastLoginTime;

    @ExcelProperty(value = "最近登录IP")
    private String lastLoginIp;
}
