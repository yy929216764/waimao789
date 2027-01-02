package org.ruoyi.portal.service.impl;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.ruoyi.portal.mapper.PortalUserMapper;

import java.lang.reflect.Method;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * 注册链路 user_name 派生的 24／25 边界单测（DEF-REG-02）。
 *
 * <p>钉住 {@code PortalAccountServiceImpl.generateUserName} 在阈值两侧的现形制：恰 24 字符原样入库、
 * 25 字符从邮箱中段切断，以及重名重试补随机后缀后仍不得越过 {@code sys_user.user_name} 的 30 字符列宽。
 * 本件只钉边界与列宽，不背书截断策略本身（修法方案见台账 DEF-REG-02 条目）。</p>
 */
@Tag("dev")
class PortalAccountServiceImplTest {

    /** 被测路径只读 userMapper；其余协作方与本格无关，置 null 构造（Lombok @RequiredArgsConstructor 不做非空校验）。 */
    private final PortalUserMapper userMapper = mock(PortalUserMapper.class);
    private final PortalAccountServiceImpl service = new PortalAccountServiceImpl(
        userMapper, null, null, null, null, null, null, null);

    /** generateUserName 是私有方法：本件按现形制钉边界，不为此放宽生产可见性。 */
    private String generateUserName(String email) throws Exception {
        Method method = PortalAccountServiceImpl.class.getDeclaredMethod("generateUserName", String.class);
        method.setAccessible(true);
        return (String) method.invoke(service, email);
    }

    @Test
    void emailAtTwentyFourCharsIsStoredIntact() throws Exception {
        String email = "u".repeat(17) + "@qa.dev";
        assertEquals(24, email.length(), "用例向量必须恰为 24 字符，否则阈值轴失真");
        assertEquals(email, generateUserName(email), "24 字符应原样入库（阈值是 <= 24，不是 < 24）");
    }

    @Test
    void emailAtTwentyFiveCharsLosesItsDomainTail() throws Exception {
        String email = "u".repeat(18) + "@qa.dev";
        assertEquals(25, email.length(), "用例向量必须恰为 25 字符，否则阈值轴失真");
        String stored = generateUserName(email);
        assertEquals(24, stored.length(), "25 字符被切成 24：DEF-REG-02 的现场形制");
        assertTrue(email.startsWith(stored), "截断只能取前缀，不得改写主机名其余部分");
        assertNotEquals(email, stored, "超过阈值时入库值不可能等于原邮箱");
        assertFalse(stored.endsWith("@qa.dev"), "域名尾巴被切断＝user_name 存的是有损值（钉缺陷，不背书它）");
    }

    @Test
    void collisionSuffixKeepsUserNameWithinColumnNameWidth() throws Exception {
        when(userMapper.countByUserName(anyString())).thenReturn(1L);
        String stored = generateUserName("u".repeat(18) + "@qa.dev");
        assertEquals(30, stored.length(), "重名重试后的 user_name 应恰为列宽 30（24 字符基段 + 6 位随机后缀）");
        assertTrue(stored.length() <= 30, "任何重试形态都不得越过 sys_user.user_name 的 30 字符列宽");
    }
}
