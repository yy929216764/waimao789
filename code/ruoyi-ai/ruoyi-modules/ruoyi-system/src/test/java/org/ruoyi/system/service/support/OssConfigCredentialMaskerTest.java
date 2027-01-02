package org.ruoyi.system.service.support;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.ruoyi.system.domain.SysOssConfig;
import org.ruoyi.system.domain.vo.SysOssConfigVo;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@Tag("dev")
class OssConfigCredentialMaskerTest {

    private static final String RAW_ACCESS_KEY = "demoAccessKey0000abcd";

    @Test
    void masksAccessKeyKeepingHeadAndTailOnly() {
        String masked = OssConfigCredentialMasker.maskAccessKey(RAW_ACCESS_KEY);
        assertEquals("demo****abcd", masked);
        assertFalse(masked.contains("5tAbCdEfGhIj"));
    }

    @Test
    void shortOrBlankAccessKeyIsFullyMasked() {
        assertEquals("****", OssConfigCredentialMasker.maskAccessKey("abc"));
        assertEquals("****", OssConfigCredentialMasker.maskAccessKey("12345678"));
        assertEquals("", OssConfigCredentialMasker.maskAccessKey(null));
        assertEquals("", OssConfigCredentialMasker.maskAccessKey("  "));
    }

    @Test
    void secretKeyIsAlwaysEmptyInOutput() {
        assertEquals("", OssConfigCredentialMasker.maskSecretKey("topSecretValue"));
    }

    @Test
    void masksVoForResponse() {
        SysOssConfigVo vo = new SysOssConfigVo();
        vo.setAccessKey(RAW_ACCESS_KEY);
        vo.setSecretKey("topSecretValue");
        OssConfigCredentialMasker.mask(vo);
        assertEquals("demo****abcd", vo.getAccessKey());
        assertEquals("", vo.getSecretKey());
        assertEquals("", OssConfigCredentialMasker.maskAccessKey(null));
    }

    @Test
    void preserveKeepsStoredCredentialsWhenSubmittedMaskedOrBlank() {
        SysOssConfig existing = new SysOssConfig();
        existing.setAccessKey(RAW_ACCESS_KEY);
        existing.setSecretKey("topSecretValue");

        SysOssConfig masked = new SysOssConfig();
        masked.setAccessKey("demo****abcd");
        masked.setSecretKey("");
        OssConfigCredentialMasker.preserveMasked(masked, existing);
        assertEquals(RAW_ACCESS_KEY, masked.getAccessKey());
        assertEquals("topSecretValue", masked.getSecretKey());

        SysOssConfig stars = new SysOssConfig();
        stars.setAccessKey("****");
        stars.setSecretKey("******");
        OssConfigCredentialMasker.preserveMasked(stars, existing);
        assertEquals(RAW_ACCESS_KEY, stars.getAccessKey());
        assertEquals("topSecretValue", stars.getSecretKey());

        SysOssConfig absent = new SysOssConfig();
        OssConfigCredentialMasker.preserveMasked(absent, existing);
        assertEquals(RAW_ACCESS_KEY, absent.getAccessKey());
        assertEquals("topSecretValue", absent.getSecretKey());
    }

    @Test
    void preserveUsesSubmittedPlaintextWhenChanged() {
        SysOssConfig existing = new SysOssConfig();
        existing.setAccessKey(RAW_ACCESS_KEY);
        existing.setSecretKey("topSecretValue");

        SysOssConfig changed = new SysOssConfig();
        changed.setAccessKey("demoRotatedKey0000wxyz");
        changed.setSecretKey("newSecretValue");
        OssConfigCredentialMasker.preserveMasked(changed, existing);
        assertEquals("demoRotatedKey0000wxyz", changed.getAccessKey());
        assertEquals("newSecretValue", changed.getSecretKey());
    }

    @Test
    void unchangedChecksCoverBlankMaskEqualsMaskedAndPlaintext() {
        assertTrue(OssConfigCredentialMasker.isUnchangedAccessKey(null, RAW_ACCESS_KEY));
        assertTrue(OssConfigCredentialMasker.isUnchangedAccessKey("", RAW_ACCESS_KEY));
        assertTrue(OssConfigCredentialMasker.isUnchangedAccessKey("demo****abcd", RAW_ACCESS_KEY));
        assertFalse(OssConfigCredentialMasker.isUnchangedAccessKey("demoRotatedKey0000wxyz", RAW_ACCESS_KEY));
        assertTrue(OssConfigCredentialMasker.isUnchangedSecretKey(""));
        assertTrue(OssConfigCredentialMasker.isUnchangedSecretKey("******"));
        assertFalse(OssConfigCredentialMasker.isUnchangedSecretKey("newSecretValue"));
    }
}
