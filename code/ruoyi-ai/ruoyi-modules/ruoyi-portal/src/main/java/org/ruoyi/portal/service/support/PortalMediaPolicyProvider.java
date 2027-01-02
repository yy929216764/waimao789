package org.ruoyi.portal.service.support;

import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.portal.constant.PortalMediaConstants;
import org.ruoyi.portal.domain.PortalMediaOssRow;
import org.ruoyi.portal.mapper.PortalMediaConfigMapper;
import org.ruoyi.system.service.ISysConfigService;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * 媒体策略装配与缓存（02-api-portal §9.4；01-db-schema §11.4/§11.6）
 * <p>
 * 先读缓存 {@link PortalMediaCache}（{@code portal:media:policy}，TTL 300s），未命中时按 portal.media.* 参数
 * （缺失/非法回落默认）与默认 sys_oss_config 行重建并回写缓存。参数或默认 OSS 配置变更时的主动失效由调用方
 * （基线保存补丁/演示重置）触发 {@link #evict()}，未触发时以 TTL 兜底。
 */
@Component
@RequiredArgsConstructor
public class PortalMediaPolicyProvider {

    private static final Pattern EXT_TOKEN = Pattern.compile("[a-z0-9]{1,10}");

    private final ISysConfigService configService;
    private final PortalMediaConfigMapper configMapper;
    private final PortalMediaCache cache;

    /** 读策略：缓存命中直接返回，否则重建并写缓存 */
    public PortalMediaPolicy current() {
        PortalMediaPolicy cached = cache.getPolicy();
        if (cached != null) {
            return cached;
        }
        PortalMediaPolicy fresh = build();
        cache.putPolicy(fresh);
        return fresh;
    }

    /** 按 sys_config 参数与默认 sys_oss_config 行装配策略（不做缓存读写） */
    public PortalMediaPolicy build() {
        PortalMediaPolicy policy = new PortalMediaPolicy();
        policy.setImageMaxSizeMb(intParam(PortalMediaConstants.CFG_IMAGE_MAX_SIZE_MB,
            PortalMediaConstants.DEFAULT_IMAGE_MAX_SIZE_MB));
        policy.setVideoMaxSizeMb(intParam(PortalMediaConstants.CFG_VIDEO_MAX_SIZE_MB,
            PortalMediaConstants.DEFAULT_VIDEO_MAX_SIZE_MB));
        policy.setImageExtensions(extensionsParam(PortalMediaConstants.CFG_IMAGE_EXTENSIONS,
            PortalMediaConstants.DEFAULT_IMAGE_EXTENSIONS));
        policy.setVideoExtensions(extensionsParam(PortalMediaConstants.CFG_VIDEO_EXTENSIONS,
            PortalMediaConstants.DEFAULT_VIDEO_EXTENSIONS));
        policy.setAllowedImageHosts(hostsParam(PortalMediaConstants.CFG_ALLOWED_DOMAINS));
        policy.setOssHosts(ossHosts());
        return policy;
    }

    /** 主动失效缓存（参数/默认 OSS 配置变更、演示重置时调用；TTL 300s 兜底） */
    public void evict() {
        cache.evictPolicy();
    }

    private List<String> ossHosts() {
        List<String> hosts = new ArrayList<>();
        PortalMediaOssRow row = configMapper.selectDefaultOssConfig();
        if (row == null) {
            return hosts;
        }
        String raw = StringUtils.isNotBlank(row.getDomain()) ? row.getDomain() : row.getEndpoint();
        String host = hostOf(raw);
        if (host != null) {
            hosts.add(host);
        }
        return hosts;
    }

    private int intParam(String key, int fallback) {
        String raw = configService.selectConfigByKey(key);
        if (StringUtils.isBlank(raw)) {
            return fallback;
        }
        try {
            int value = Integer.parseInt(raw.trim());
            return value > 0 ? value : fallback;
        } catch (NumberFormatException e) {
            return fallback;
        }
    }

    private List<String> extensionsParam(String key, String fallback) {
        List<String> values = filterExt(splitCsv(configService.selectConfigByKey(key)));
        return values.isEmpty() ? filterExt(splitCsv(fallback)) : values;
    }

    /** 仅保留合法扩展名 token（小写字母数字，不含点/符号），非法 token 丢弃 */
    private static List<String> filterExt(List<String> tokens) {
        List<String> values = new ArrayList<>();
        for (String token : tokens) {
            if (EXT_TOKEN.matcher(token).matches()) {
                values.add(token);
            }
        }
        return values;
    }

    private List<String> hostsParam(String key) {
        List<String> hosts = new ArrayList<>();
        for (String token : splitCsv(configService.selectConfigByKey(key))) {
            String host = hostOf(token);
            if (host != null && !hosts.contains(host)) {
                hosts.add(host);
            }
        }
        return hosts;
    }

    /** 逗号分隔 → 小写去空去重（保序） */
    static List<String> splitCsv(String raw) {
        List<String> values = new ArrayList<>();
        if (StringUtils.isBlank(raw)) {
            return values;
        }
        for (String part : raw.split(",")) {
            String v = part.trim().toLowerCase(Locale.ROOT);
            if (!v.isEmpty() && !values.contains(v)) {
                values.add(v);
            }
        }
        return values;
    }

    /** 取 host：去协议/路径/用户信息/端口，小写（domain 与 endpoint 共用） */
    static String hostOf(String raw) {
        if (StringUtils.isBlank(raw)) {
            return null;
        }
        String value = raw.trim();
        int scheme = value.indexOf("://");
        if (scheme >= 0) {
            value = value.substring(scheme + 3);
        }
        int cut = value.length();
        for (char c : new char[]{'/', '?', '#'}) {
            int idx = value.indexOf(c);
            if (idx >= 0 && idx < cut) {
                cut = idx;
            }
        }
        value = value.substring(0, cut);
        int at = value.lastIndexOf('@');
        if (at >= 0) {
            value = value.substring(at + 1);
        }
        if (!value.startsWith("[")) {
            int colon = value.indexOf(':');
            if (colon >= 0) {
                value = value.substring(0, colon);
            }
        }
        value = value.trim().toLowerCase(Locale.ROOT);
        return value.isEmpty() ? null : value;
    }
}
