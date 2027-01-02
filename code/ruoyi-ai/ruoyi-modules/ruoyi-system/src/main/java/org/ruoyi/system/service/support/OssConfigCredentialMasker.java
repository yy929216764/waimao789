package org.ruoyi.system.service.support;

import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.system.domain.SysOssConfig;
import org.ruoyi.system.domain.vo.SysOssConfigVo;

/**
 * 基线 OSS 配置凭据出参脱敏与保存回填（03-api-admin §13.3/§13.8；01-db-schema §11.7）
 * <p>
 * 出参：{@code secretKey} 一律置空，{@code accessKey} 仅保留首尾 4 位（中间固定 ****，短值整体 ****）；
 * 保存：提交值为空、全星号或与现库掩码一致时保留原值，避免前端回传脱敏值覆盖真实凭据。
 */
public final class OssConfigCredentialMasker {

    private static final String MASK = "****";

    private OssConfigCredentialMasker() {
    }

    /** accessKey 部分掩码：长度 ≤ 8 整体掩码，否则保留前 4 后 4 */
    public static String maskAccessKey(String raw) {
        if (StringUtils.isBlank(raw)) {
            return "";
        }
        String value = raw.trim();
        if (value.length() <= 8) {
            return MASK;
        }
        return value.substring(0, 4) + MASK + value.substring(value.length() - 4);
    }

    /** secretKey 不回显：置空 */
    public static String maskSecretKey(String raw) {
        return "";
    }

    /** 出参脱敏（列表与详情共用） */
    public static void mask(SysOssConfigVo vo) {
        if (vo == null) {
            return;
        }
        vo.setAccessKey(maskAccessKey(vo.getAccessKey()));
        vo.setSecretKey(maskSecretKey(vo.getSecretKey()));
    }

    /** 保存前回填：提交值为空/掩码时沿用库中原值，提交了新明文则以新值为准 */
    public static void preserveMasked(SysOssConfig submitted, SysOssConfig existing) {
        if (submitted == null || existing == null) {
            return;
        }
        if (isUnchangedAccessKey(submitted.getAccessKey(), existing.getAccessKey())) {
            submitted.setAccessKey(existing.getAccessKey());
        }
        if (isUnchangedSecretKey(submitted.getSecretKey())) {
            submitted.setSecretKey(existing.getSecretKey());
        }
    }

    /** 提交的 accessKey 是否属于「未修改」（空/掩码占位/与现库掩码一致） */
    public static boolean isUnchangedAccessKey(String submitted, String stored) {
        if (StringUtils.isBlank(submitted)) {
            return true;
        }
        String value = submitted.trim();
        if (isMaskPlaceholder(value)) {
            return true;
        }
        return StringUtils.isNotBlank(stored) && value.equals(maskAccessKey(stored));
    }

    /** 提交的 secretKey 是否属于「未修改」（空/掩码占位） */
    public static boolean isUnchangedSecretKey(String submitted) {
        if (StringUtils.isBlank(submitted)) {
            return true;
        }
        return isMaskPlaceholder(submitted.trim());
    }

    private static boolean isMaskPlaceholder(String value) {
        return value.replace("*", "").isEmpty() || value.contains(MASK);
    }
}
