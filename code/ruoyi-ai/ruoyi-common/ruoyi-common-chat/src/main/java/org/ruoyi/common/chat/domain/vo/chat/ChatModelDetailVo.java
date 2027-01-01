package org.ruoyi.common.chat.domain.vo.chat;

import org.springframework.beans.BeanUtils;

/**
 * 模型管理编辑详情。
 *
 * <p>contracts/03 §4.2 v1.1（PM 2027-01-02 裁定，`07` V3.26）：密钥出参一律不回显，含掩码；
 * 本 VO 不再覆盖基线的 {@code apiKey} WRITE_ONLY 约束，「是否已配置」只由继承的
 * {@code apiKeyConfigured} 只读位表达。基线 {@code updateByBo} 的写入语义未动（提交什么写什么），
 * 故调用方编辑时必须**省略** {@code apiKey} 字段而非提交空串——admin-web 的
 * {@code changeModelStatus} 已在剔除清单里处理，后端不兜这一层（兜底会与基线
 * {@code ChatModelApiKeyTest.editReplacesAnOldReferenceWithExactlyTheSuppliedValue} 冲突）。
 */
public class ChatModelDetailVo extends ChatModelVo {

    public static ChatModelDetailVo from(ChatModelVo model) {
        if (model == null) {
            return null;
        }
        ChatModelDetailVo detail = new ChatModelDetailVo();
        BeanUtils.copyProperties(model, detail);
        return detail;
    }
}
