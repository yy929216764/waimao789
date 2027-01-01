package org.ruoyi.portal.service.support;

import java.util.ArrayList;
import java.util.List;

/**
 * SQL 脚本语句切分（与 WP-01 校验脚本同源口径：引号感知 + `''` 转义 + 行/块注释跳过）
 * <p>
 * 门户演示种子内含大量中文正文，其中出现分号，故不能按 ';' 暴力切分。
 */
public final class PortalSqlScriptSplitter {

    private PortalSqlScriptSplitter() {
    }

    public static List<String> split(String script) {
        List<String> statements = new ArrayList<>();
        if (script == null || script.isEmpty()) {
            return statements;
        }
        StringBuilder current = new StringBuilder();
        char quote = 0;
        int length = script.length();
        for (int index = 0; index < length; index++) {
            char ch = script.charAt(index);
            char next = index + 1 < length ? script.charAt(index + 1) : 0;
            if (quote != 0) {
                current.append(ch);
                if (ch == '\\' && index + 1 < length) {
                    // 反斜杠转义：连同下一字符消费
                    current.append(script.charAt(++index));
                } else if (ch == quote && next == quote) {
                    // SQL 标准的双写引号转义
                    current.append(script.charAt(++index));
                } else if (ch == quote) {
                    quote = 0;
                }
                continue;
            }
            if (ch == '\'' || ch == '"' || ch == '`') {
                quote = ch;
                current.append(ch);
                continue;
            }
            if (ch == '-' && next == '-') {
                index = skipLine(script, index, current);
                continue;
            }
            if (ch == '#') {
                index = skipLine(script, index, current);
                continue;
            }
            if (ch == '/' && next == '*') {
                index = skipBlock(script, index);
                continue;
            }
            if (ch == ';') {
                addIfNotBlank(statements, current);
                current.setLength(0);
                continue;
            }
            current.append(ch);
        }
        addIfNotBlank(statements, current);
        return statements;
    }

    private static int skipLine(String script, int index, StringBuilder current) {
        int end = script.indexOf('\n', index);
        return end < 0 ? script.length() : end;
    }

    private static int skipBlock(String script, int index) {
        int end = script.indexOf("*/", index + 2);
        return end < 0 ? script.length() : end + 1;
    }

    private static void addIfNotBlank(List<String> statements, StringBuilder current) {
        String sql = current.toString().trim();
        if (!sql.isEmpty()) {
            statements.add(sql);
        }
    }
}
