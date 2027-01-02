package org.ruoyi.config;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.yaml.snakeyaml.Yaml;

import java.io.InputStream;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * DEF-RO-MEDIA-01：容器层 multipart 上限必须与契约媒体限额匹配。
 * <p>
 * 门户上传的逐字限额文案（{@code 03-api-admin.md} §13.2 ⑤「文件大小超过视频上限 {n}MB」）由服务层产出，
 * 但 Spring/Tomcat 在参数解析阶段就会按 {@code spring.servlet.multipart.*} 拦截，超限时抛
 * {@code MaxSizeExceededException} 落基线兜底「系统异常，请联系管理员」——即契约默认
 * {@code portal.media.video.maxSizeMb=200} 结构性不可达。此测试把「配置上限 ≥ 契约上限」钉成回归锁。
 */
@Tag("dev")
class MultipartUploadLimitMediaPolicyTest {

    /** 契约默认视频上限：{@code portal.media.video.maxSizeMb=200}（03 §13.2 ⑤／§13.3） */
    private static final long CONTRACT_VIDEO_MAX_MB = 200L;

    @Test
    void multipartLimitsAccommodateContractVideoCeiling() throws Exception {
        Map<?, ?> multipart = loadMultipart();
        Object maxFile = multipart.get("max-file-size");
        Object maxRequest = multipart.get("max-request-size");
        assertNotNull(maxFile, "application.yml 缺少 spring.servlet.multipart.max-file-size");
        assertNotNull(maxRequest, "application.yml 缺少 spring.servlet.multipart.max-request-size");

        long fileMb = toMb(String.valueOf(maxFile));
        long requestMb = toMb(String.valueOf(maxRequest));

        assertTrue(fileMb >= CONTRACT_VIDEO_MAX_MB,
            "max-file-size=" + maxFile + " 低于契约默认视频上限 " + CONTRACT_VIDEO_MAX_MB
                + "MB，200MB 视频会被容器层拦成通用 500 而非 §13.2 ⑤ 逐字文案");
        assertTrue(requestMb >= fileMb,
            "max-request-size=" + maxRequest + " 必须 ≥ max-file-size=" + maxFile + "，否则单文件上传仍被请求总量拦下");
    }

    @Test
    void imageCeilingStaysInsideMultipartLimit() throws Exception {
        long fileMb = toMb(String.valueOf(loadMultipart().get("max-file-size")));
        // 图片默认上限 5MB（03 §13.3）必须落在容器上限之内，超限才可能由应用层出逐字文案
        assertTrue(fileMb >= 5L, "max-file-size 必须 ≥ 契约默认图片上限 5MB，实际 " + fileMb + "MB");
    }

    @SuppressWarnings("unchecked")
    private Map<?, ?> loadMultipart() throws Exception {
        Yaml yaml = new Yaml();
        try (InputStream in = new ClassPathResource("application.yml").getInputStream()) {
            for (Object doc : yaml.loadAll(in)) {
                if (!(doc instanceof Map<?, ?> root)) {
                    continue;
                }
                Object spring = root.get("spring");
                if (!(spring instanceof Map<?, ?> springMap)) {
                    continue;
                }
                Object servlet = springMap.get("servlet");
                if (!(servlet instanceof Map<?, ?> servletMap)) {
                    continue;
                }
                Object multipart = servletMap.get("multipart");
                if (multipart instanceof Map<?, ?> multipartMap) {
                    return multipartMap;
                }
            }
        }
        throw new AssertionError("application.yml 中未找到 spring.servlet.multipart 配置");
    }

    /** Spring DataSize 形如 {@code 210MB}/{@code 1GB}/{@code 512KB}；无单位按字节。向下取整 */
    private long toMb(String value) {
        String text = value.trim().toUpperCase();
        if (text.endsWith("GB")) {
            return Long.parseLong(text.substring(0, text.length() - 2).trim()) * 1024L;
        }
        if (text.endsWith("MB")) {
            return Long.parseLong(text.substring(0, text.length() - 2).trim());
        }
        if (text.endsWith("KB")) {
            return Long.parseLong(text.substring(0, text.length() - 2).trim()) / 1024L;
        }
        return Long.parseLong(text) / (1024L * 1024L);
    }
}
