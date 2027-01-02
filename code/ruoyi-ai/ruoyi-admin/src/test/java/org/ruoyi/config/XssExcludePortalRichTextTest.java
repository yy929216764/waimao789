package org.ruoyi.config;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.ruoyi.common.core.utils.StringUtils;
import org.springframework.core.io.ClassPathResource;
import org.yaml.snakeyaml.Yaml;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * DEF-RO-XSS-01：门户富文本写入端点必须从 XSS 入参过滤中排除，
 * 由 PortalMediaContentGuard/PortalRichMediaValidator 做 HTML 白名单与规范化。
 */
@Tag("dev")
class XssExcludePortalRichTextTest {

    @Test
    @SuppressWarnings("unchecked")
    void portalRichTextAdminEndpointsAreExcludedFromXssFilter() throws Exception {
        List<String> excludeUrls = loadExcludeUrls();
        for (String path : List.of(
            "/portal/admin/news",
            "/portal/admin/course",
            "/portal/admin/course/6/lesson",
            "/portal/admin/course/6/lesson/sort")) {
            assertTrue(excludeUrls.stream().anyMatch(pattern -> StringUtils.isMatch(pattern, path)),
                path + " 必须命中 xss.excludeUrls，否则入参 <video>/<img> 会被剥离：" + excludeUrls);
        }
        for (String path : List.of("/system/user", "/portal/admin/agent")) {
            assertFalse(excludeUrls.stream().anyMatch(pattern -> StringUtils.isMatch(pattern, path)),
                path + " 不应被 XSS 排除规则意外放行：" + excludeUrls);
        }
    }

    @SuppressWarnings("unchecked")
    private List<String> loadExcludeUrls() throws Exception {
        Yaml yaml = new Yaml();
        try (InputStream in = new ClassPathResource("application.yml").getInputStream()) {
            for (Object doc : yaml.loadAll(in)) {
                if (!(doc instanceof Map<?, ?> map)) {
                    continue;
                }
                Object xss = map.get("xss");
                if (xss instanceof Map<?, ?> xssMap && xssMap.get("excludeUrls") instanceof List<?> list) {
                    List<String> values = new ArrayList<>();
                    for (Object item : list) {
                        values.add(String.valueOf(item));
                    }
                    return values;
                }
            }
        }
        throw new AssertionError("application.yml 中未找到 xss.excludeUrls");
    }
}
