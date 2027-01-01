package org.ruoyi.portal.service.support;

import cn.hutool.core.date.DateUtil;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.portal.vo.PortalAdminVo;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Date;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * 门户后台接口公共装配工具（标签串、0/1 标记、日期、主键集合、链接校验）
 */
public final class PortalAdminSupport {

    /** 03 §4.1 / §5：分类编码必须落在字典 portal_nav_category_code 的 8 个值内 */
    public static final Set<String> NAV_CATEGORY_CODES = Set.of(
        "market", "product", "marketing", "sales", "logistics", "compliance", "store", "finance");

    /** 03 §5：智能体输入字段类型（字典 portal_field_type） */
    public static final Set<String> FIELD_TYPES = Set.of("text", "textarea", "number", "select");

    private PortalAdminSupport() {
    }

    /** 逗号分隔标签 → 去空去重数组 */
    public static List<String> splitTags(String raw) {
        if (StringUtils.isBlank(raw)) {
            return new ArrayList<>();
        }
        LinkedHashSet<String> set = new LinkedHashSet<>();
        for (String part : Arrays.asList(raw.split(","))) {
            String v = part.trim();
            if (!v.isEmpty()) {
                set.add(v);
            }
        }
        return new ArrayList<>(set);
    }

    /** 标签数组 → 逗号分隔入库串（去空去重，单标签 ≤30 字，总长 ≤255） */
    public static String joinTags(List<String> tags) {
        if (tags == null || tags.isEmpty()) {
            return null;
        }
        LinkedHashSet<String> set = new LinkedHashSet<>();
        for (String tag : tags) {
            String v = StringUtils.trim(tag);
            if (StringUtils.isBlank(v)) {
                continue;
            }
            if (v.length() > 30) {
                throw new ServiceException("单个标签长度不能超过 30 个字符");
            }
            set.add(v);
        }
        String joined = String.join(",", set);
        if (joined.length() > 255) {
            throw new ServiceException("标签总长度不能超过 255 个字符");
        }
        return joined.isEmpty() ? null : joined;
    }

    public static boolean isOn(String flag) {
        return "1".equals(flag) || "Y".equals(flag);
    }

    public static String flagOf(Boolean value) {
        return Boolean.TRUE.equals(value) ? "1" : "0";
    }

    /** 0/1 枚举入参校验（允许缺省时由调用方处理） */
    public static String requireIn(String value, String field, String... allowed) {
        if (StringUtils.isBlank(value)) {
            throw new ServiceException(field + "不能为空");
        }
        for (String item : allowed) {
            if (item.equals(value)) {
                return value;
            }
        }
        throw new ServiceException(field + "取值不合法");
    }

    /** 可选 0/1 枚举入参（空值回落默认） */
    public static String optionalIn(String value, String def, String... allowed) {
        if (StringUtils.isBlank(value)) {
            return def;
        }
        return requireIn(value, "状态", allowed);
    }

    /** yyyy-MM-dd 严格解析，非法返回契约口径提示 */
    public static LocalDate parseDate(String value, String field) {
        if (StringUtils.isBlank(value)) {
            return null;
        }
        try {
            return LocalDate.parse(value.trim());
        } catch (DateTimeParseException e) {
            throw new ServiceException(field + "格式应为 yyyy-MM-dd");
        }
    }

    public static String formatDate(LocalDate date) {
        return date == null ? null : date.toString();
    }

    public static String formatTime(Date date) {
        return date == null ? null : DateUtil.formatDateTime(date);
    }

    /** 逗号分隔主键集合 */
    public static List<Long> parseIds(String ids) {
        if (StringUtils.isBlank(ids)) {
            throw new ServiceException("主键不能为空");
        }
        List<Long> result = new ArrayList<>();
        for (String part : ids.split(",")) {
            String v = part.trim();
            if (v.isEmpty()) {
                continue;
            }
            try {
                result.add(Long.valueOf(v));
            } catch (NumberFormatException e) {
                throw new ServiceException("主键格式不正确");
            }
        }
        if (result.isEmpty()) {
            throw new ServiceException("主键不能为空");
        }
        return result;
    }

    /** 外链仅允许 http/https */
    public static String requireHttpUrl(String url, String blankMessage) {
        if (StringUtils.isBlank(url)) {
            throw new ServiceException(blankMessage);
        }
        String value = url.trim();
        String lower = value.toLowerCase(Locale.ROOT);
        if (!(lower.startsWith("http://") || lower.startsWith("https://"))
            || value.length() > 500 || value.contains(" ")) {
            throw new ServiceException("来源链接须为合法的 http(s) 地址");
        }
        return value;
    }

    /** 可空外链：非空才校验 */
    public static String optionalHttpUrl(String url) {
        if (StringUtils.isBlank(url)) {
            return null;
        }
        return requireHttpUrl(url, "来源链接须为合法的 http(s) 地址");
    }

    public static String trimToNull(String value) {
        return StringUtils.isBlank(value) ? null : value.trim();
    }

    public static int defaultInt(Integer value, int def) {
        return value == null ? def : value;
    }

    public static double defaultDouble(Double value, double def) {
        return value == null ? def : value;
    }

    public static String defaultIfBlank(String value, String def) {
        return StringUtils.isBlank(value) ? def : value;
    }

    /** 「id → 计数」聚合行转 Map，缺失即 0 */
    public static java.util.Map<Long, Integer> countMap(List<PortalAdminVo.CountItem> items) {
        java.util.Map<Long, Integer> map = new java.util.HashMap<>();
        if (items != null) {
            for (PortalAdminVo.CountItem item : items) {
                if (item.getId() != null) {
                    map.put(item.getId(), item.getTotal() == null ? 0 : item.getTotal());
                }
            }
        }
        return map;
    }

    public static int countOf(java.util.Map<Long, Integer> map, Long id) {
        Integer value = map == null ? null : map.get(id);
        return value == null ? 0 : value;
    }
}
