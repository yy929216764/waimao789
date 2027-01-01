package org.ruoyi.portal.service.support;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Tag;

@Tag("dev")
class PortalSqlScriptSplitterTest {

    @Test
    void ignoresSemicolonsInsideQuotesAndHandlesDoubledQuotes() {
        List<String> statements = PortalSqlScriptSplitter.split(
            "insert into t (a) values ('分号;在串内');insert into t (a) values ('it''s ok');");
        assertEquals(2, statements.size());
        assertTrue(statements.get(0).contains("分号;在串内"));
        assertTrue(statements.get(1).contains("'it''s ok'"));
    }

    @Test
    void skipsLineAndBlockComments() {
        List<String> statements = PortalSqlScriptSplitter.split("""
            -- 头部说明;
            /* 块注释;
               跨行 */
            select 1;
            # 井号注释;
            select 2;
            """);
        assertEquals(List.of("select 1", "select 2"), statements);
    }

    @Test
    void keepsMultiLineStatementBody() {
        List<String> statements = PortalSqlScriptSplitter.split("""
            INSERT INTO portal_nav_site (id, summary)
            VALUES (1, '第一行
            第二行；仍在本语句内') ON DUPLICATE KEY UPDATE summary = VALUES(summary);
            """);
        assertEquals(1, statements.size());
        assertTrue(statements.get(0).contains("第二行；仍在"));
    }

    @Test
    void emptyAndBlankScriptYieldsNothing() {
        assertTrue(PortalSqlScriptSplitter.split(null).isEmpty());
        assertTrue(PortalSqlScriptSplitter.split("  ;  ;  ").isEmpty());
    }
}
