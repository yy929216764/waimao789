package org.ruoyi.portal.service.support;

import cn.dev33.satoken.stp.StpUtil;
import org.ruoyi.portal.constant.PortalMediaConstants;
import org.springframework.stereotype.Component;

/**
 * 媒体上传权限判定（03-api-admin §13.2）：按 bizType 复用课程/资讯既有权限，任一满足即放行，不新增权限标识
 * <p>
 * 契约要求校验顺序 ①文件 ②bizType ③权限(403) ④扩展名 ⑤大小 ⑥上传，故以编程方式在此调用
 * {@code checkPermissionOr}（失败抛 NotPermissionException → 全局 403），而非注解预检。
 */
@Component
public class PortalMediaPermitter {

    public void checkUpload(String bizType) {
        if (PortalMediaConstants.BIZ_COURSE.equals(bizType)) {
            StpUtil.checkPermissionOr(PortalMediaConstants.PERM_COURSE_ADD, PortalMediaConstants.PERM_COURSE_EDIT);
            return;
        }
        StpUtil.checkPermissionOr(PortalMediaConstants.PERM_ARTICLE_ADD, PortalMediaConstants.PERM_ARTICLE_EDIT);
    }
}
