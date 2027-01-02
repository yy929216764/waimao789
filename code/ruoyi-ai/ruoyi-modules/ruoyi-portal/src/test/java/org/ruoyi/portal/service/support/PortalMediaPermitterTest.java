package org.ruoyi.portal.service.support;

import cn.dev33.satoken.stp.StpUtil;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.mockito.MockedStatic;

import static org.mockito.Mockito.mockStatic;

/**
 * 媒体上传权限判定单测（03-api-admin §13.2：按 bizType 复用课程/资讯 add/edit 权限，任一满足放行）
 */
@Tag("dev")
class PortalMediaPermitterTest {

    private MockedStatic<StpUtil> stp;
    private final PortalMediaPermitter permitter = new PortalMediaPermitter();

    @BeforeEach
    void setUp() {
        stp = mockStatic(StpUtil.class);
    }

    @AfterEach
    void tearDown() {
        stp.close();
    }

    @Test
    void courseChecksCourseAddOrEdit() {
        permitter.checkUpload("course");
        stp.verify(() -> StpUtil.checkPermissionOr("portal:course:add", "portal:course:edit"));
    }

    @Test
    void articleChecksArticleAddOrEdit() {
        permitter.checkUpload("article");
        stp.verify(() -> StpUtil.checkPermissionOr("portal:article:add", "portal:article:edit"));
    }
}
