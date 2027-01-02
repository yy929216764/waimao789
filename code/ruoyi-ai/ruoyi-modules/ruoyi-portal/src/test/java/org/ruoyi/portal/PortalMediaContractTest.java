package org.ruoyi.portal;

import cn.dev33.satoken.annotation.SaCheckPermission;
import cn.dev33.satoken.annotation.SaIgnore;
import jakarta.validation.constraints.Size;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.common.log.annotation.Log;
import org.ruoyi.common.log.enums.BusinessType;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.controller.admin.PortalMediaAdminController;
import org.ruoyi.portal.controller.portal.PortalMediaPublicController;
import org.ruoyi.portal.mapper.PortalMediaConfigMapper;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.Arrays;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * 媒体接口静态契约（03-api-admin §13.2/§13.5；02-api-portal §9.4）
 */
@Tag("dev")
class PortalMediaContractTest {

    private static String[] mapping(Method method, Class<? extends java.lang.annotation.Annotation> type) {
        java.lang.annotation.Annotation ann = method.getAnnotation(type);
        if (ann == null) {
            return null;
        }
        try {
            Method value = type.getMethod("value");
            return (String[]) value.invoke(ann);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }

    @Test
    void adminUploadEndpointContract() throws Exception {
        RequestMapping classMapping = PortalMediaAdminController.class.getAnnotation(RequestMapping.class);
        assertNotNull(classMapping);
        assertEquals("/portal/admin/media", classMapping.value()[0]);
        assertNotNull(PortalMediaAdminController.class.getAnnotation(RestController.class));
        assertNull(PortalMediaAdminController.class.getAnnotation(SaCheckPermission.class));

        Method upload = PortalMediaAdminController.class.getMethod("upload",
            org.springframework.web.multipart.MultipartFile.class, String.class);
        String[] postPath = mapping(upload, PostMapping.class);
        assertNotNull(postPath);
        assertEquals("/upload", postPath[0]);
        assertNull(upload.getAnnotation(SaCheckPermission.class),
            "权限须在服务层按 bizType 校验以保持契约固定校验顺序");

        Log log = upload.getAnnotation(Log.class);
        assertNotNull(log);
        assertEquals("门户媒体上传", log.title());
        assertEquals(BusinessType.INSERT, log.businessType());
    }

    @Test
    void publicPolicyEndpointContract() throws Exception {
        assertNotNull(PortalMediaPublicController.class.getAnnotation(SaIgnore.class));
        RequestMapping classMapping = PortalMediaPublicController.class.getAnnotation(RequestMapping.class);
        assertNotNull(classMapping);
        assertEquals("/portal/public/media", classMapping.value()[0]);
        String[] classPaths = classMapping.value();
        for (String path : classPaths) {
            assertTrue(!path.equals("/portal/public"), "不得占用 PortalPublicController 既有路径");
        }

        Method policy = PortalMediaPublicController.class.getMethod("policy");
        String[] getPath = mapping(policy, GetMapping.class);
        assertNotNull(getPath);
        assertEquals("/policy", getPath[0]);
        assertEquals(0, policy.getParameterCount(), "§9.4 无入参");

        boolean hasServiceExceptionHandler = Arrays.stream(PortalMediaPublicController.class.getDeclaredMethods())
            .anyMatch(m -> m.getAnnotation(ExceptionHandler.class) != null
                && Arrays.asList(m.getAnnotation(ExceptionHandler.class).value()).contains(ServiceException.class));
        assertTrue(hasServiceExceptionHandler, "公开接口须本地保文案处理 ServiceException");
    }

    @Test
    void mediaEndpointsDoNotCollideWithExistingControllers() throws Exception {
        Class<?> publicController = Class.forName("org.ruoyi.portal.controller.portal.PortalPublicController");
        RequestMapping existing = publicController.getAnnotation(RequestMapping.class);
        assertEquals("/portal/public", existing.value()[0]);
        for (Method method : PortalMediaPublicController.class.getDeclaredMethods()) {
            assertNull(method.getAnnotation(PutMapping.class));
            assertNull(method.getAnnotation(DeleteMapping.class));
        }
    }

    @Test
    void configMapperNeverSelectsCredentialColumns() {
        String lower = selectSql().toLowerCase();
        assertTrue(lower.contains("from sys_oss_config"));
        assertTrue(lower.contains("status = '0'"));
        for (String forbidden : new String[]{"access_key", "secret_key", "accesskey", "secretkey", "*"}) {
            assertTrue(!lower.contains(forbidden), "默认 OSS 配置查询不得包含 " + forbidden);
        }
    }

    private String selectSql() {
        try {
            Method m = PortalMediaConfigMapper.class.getMethod("selectDefaultOssConfig");
            org.apache.ibatis.annotations.Select select = m.getAnnotation(org.apache.ibatis.annotations.Select.class);
            return select == null ? "" : String.join(" ", select.value());
        } catch (NoSuchMethodException e) {
            throw new IllegalStateException(e);
        }
    }

    @Test
    void articleSaveCoverWidenedTo500() throws Exception {
        Field cover = PortalAdminBo.ArticleSave.class.getDeclaredField("cover");
        Size size = cover.getAnnotation(Size.class);
        assertNotNull(size);
        assertEquals(500, size.max());
    }
}
