package org.ruoyi.portal.service.impl;

import org.junit.jupiter.api.Test;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.portal.service.support.PortalCacheEvictor;
import org.ruoyi.portal.service.support.PortalSqlScriptSplitter;
import org.ruoyi.system.service.ISysConfigService;
import org.ruoyi.system.service.ISysDictTypeService;
import org.springframework.core.env.Environment;
import org.springframework.core.io.ClassPathResource;
import org.springframework.util.StreamUtils;

import javax.sql.DataSource;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Tag;

@Tag("dev")
class PortalDemoAdminServiceImplTest {

    private final DataSource dataSource = mock(DataSource.class);
    private final Environment environment = mock(Environment.class);
    private final ISysConfigService configService = mock(ISysConfigService.class);
    private final ISysDictTypeService dictTypeService = mock(ISysDictTypeService.class);
    private final PortalCacheEvictor cacheEvictor = mock(PortalCacheEvictor.class);

    private PortalDemoAdminServiceImpl service() {
        return new PortalDemoAdminServiceImpl(dataSource, environment, configService, dictTypeService, cacheEvictor);
    }

    @Test
    void resetBlockedOutsideDemoProfiles() {
        when(environment.getActiveProfiles()).thenReturn(new String[]{"prod"});
        ServiceException error = assertThrows(ServiceException.class, () -> service().reset());
        assertEquals("当前环境不允许重置演示数据", error.getMessage());
    }

    @Test
    void seedScriptsArePackagedOnClasspath() throws Exception {
        for (String script : List.of("V1.0.2__portal_dict_config.sql", "V1.0.3__portal_seed_content.sql",
            "V1.0.4__portal_menu_perm.sql", "V1.0.5__portal_seed_demo.sql")) {
            ClassPathResource resource = new ClassPathResource("sql/portal/" + script);
            assertTrue(resource.exists(), script + " 未随 ruoyi-portal 打包");
            try (InputStream in = resource.getInputStream()) {
                List<String> statements = PortalSqlScriptSplitter.split(StreamUtils.copyToString(in, StandardCharsets.UTF_8));
                assertTrue(statements.size() > 1, script + " 切分结果异常");
                assertTrue(statements.stream().noneMatch(item -> item.trim().isEmpty()));
            }
        }
    }

    @Test
    void contentSeedCoversContractRowCounts() throws Exception {
        ClassPathResource resource = new ClassPathResource("sql/portal/V1.0.3__portal_seed_content.sql");
        try (InputStream in = resource.getInputStream()) {
            String script = StreamUtils.copyToString(in, StandardCharsets.UTF_8);
            // 8 分类 / 44 站点 / 3 频道 / 12 资讯 / 6 课程 / 128 工具箱 / 26 智能体
            assertEquals(8, occurrences(script, "INSERT INTO portal_nav_category"));
            assertEquals(44, occurrences(script, "INSERT INTO portal_nav_site"));
            assertEquals(3, occurrences(script, "INSERT INTO portal_news_channel"));
            assertEquals(12, occurrences(script, "INSERT INTO portal_news_article"));
            assertEquals(6, occurrences(script, "INSERT INTO portal_course ("));
            assertEquals(128, occurrences(script, "INSERT INTO portal_toolbox_item"));
            assertEquals(26, occurrences(script, "INSERT INTO portal_agent_ext"));
        }
    }

    private int occurrences(String text, String needle) {
        int count = 0;
        int index = text.indexOf(needle);
        while (index >= 0) {
            count++;
            index = text.indexOf(needle, index + needle.length());
        }
        return count;
    }
}
