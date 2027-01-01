package org.ruoyi.portal.service.impl;

import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.exception.PortalApiException;
import org.ruoyi.portal.service.IPortalLegalService;
import org.ruoyi.portal.vo.PortalLegalVo;
import org.springframework.stereotype.Service;

import java.util.Map;

/**
 * 协议 / 隐私 / 帮助内容（契约 02 §3.16：服务端静态常量，不新增 sys_config 键）
 */
@Service
public class PortalLegalServiceImpl implements IPortalLegalService {

    private static final String UPDATED_AT = "2027-01-01 00:00:00";

    private static final String USER_AGREEMENT = """
        # 用户服务协议

        1. **服务说明**：本平台为跨境业务从业者提供网址导航、行业资讯、公开课程、工具箱目录与 AI 智能体调用服务。注册即表示您已阅读并同意本协议。
        2. **账号**：您须使用本人真实邮箱注册并妥善保管账号密码；账号项下的积分、额度与调用记录仅限本人使用，不得转让、出借或售卖。
        3. **使用规范**：不得利用 AI 工具生成、传播违反法律法规、侵犯他人权益或含有恶意代码的内容；不得通过脚本刷取积分、绕过限流或批量抓取站内资源。
        4. **积分与额度**：注册赠送、每日赠送与调用扣减以「我的积分」页面实时展示为准；调用失败、超时或您主动取消时，本次消耗按规则全额退回，退回记录可在积分明细中查询。
        5. **结果可用性**：AI 生成内容仅供参考，不构成法律、税务、关务或投资建议；请以官方发布口径与专业机构意见为准。
        6. **服务变更**：平台可能对功能、额度与规则进行调整，调整以站内公告或页面提示为准。
        7. **协议终止**：您可通过退出登录停止使用；违规账号平台可暂停服务。
        """;

    private static final String PRIVACY = """
        # 隐私政策

        1. **我们收集的信息**：注册邮箱、昵称、头像、登录 IP 与登录时间、AI 调用的输入内容与生成结果、积分变动流水，用于提供账号服务、计费结算与安全审计。
        2. **我们不收集**：与您账号无关的第三方网站浏览记录；站内导航外链跳转后，目标站点的行为由该站点自身的隐私政策约束。
        3. **信息用途**：登录鉴权、积分与额度核算、调用记录回溯（「我的调用记录」）、异常风控（登录失败锁定、接口限流）。
        4. **存储与保留**：数据存储于平台自有数据库；调用结果正文按平台长度上限截断入库，用于向您本人展示历史结果。
        5. **共享与披露**：不向第三方出售您的个人信息；仅在法律法规要求或您明确授权时提供。AI 模型调用会把您提交的表单字段传给所选模型服务提供方，请勿提交身份证件、银行卡号等敏感信息。
        6. **您的权利**：可在「个人中心」修改昵称；可要求注销账号并删除相关数据（法律法规要求留存的记录除外）。
        7. **安全**：全站使用令牌鉴权，令牌只在您本人的登录会话内有效；请勿在公共设备保留登录态。
        """;

    private static final String HELP = """
        # 使用帮助

        ## 怎么开始
        1. 用邮箱注册账号（密码 8–32 位，需同时包含字母和数字），注册成功后自动登录并发放新手积分。
        2. 在「AI 工具」列表挑选智能体，进入详情页查看它需要填写的字段。
        3. 填写表单后点击「开始使用」，页面会跳到一个生成中的结果页，右侧实时输出内容。

        ## 积分与额度
        - 每次调用前，详情页会给出报价：优先消耗该工具的免费额度，额度用尽后按「单次积分」扣减余额。
        - 余额不足时页面会提示「还差多少积分」，本次调用不会扣费。
        - 调用失败、超时或您点击「取消生成」，本次消耗会全额退回，可在「我的积分」明细中看到扣减与退回两条流水。

        ## 结果查看
        - 结果页支持 Markdown 排版与网页型（HTML）结果两种渲染；HTML 结果在隔离沙箱内展示，脚本不会读取您的登录状态。
        - 历史记录可在「个人中心 → 调用记录」查看，仅本人可见。

        ## 常见问题
        - 提示「登录状态已过期」：重新登录即可。
        - 提示「操作过于频繁」：请稍等一分钟后重试。
        - 提示「账号已被禁用」：联系平台管理员处理。
        """;

    private static final Map<String, PortalLegalVo> LEGAL_DOCS = Map.of(
        "user-agreement", build("user-agreement", "用户服务协议", USER_AGREEMENT),
        "privacy", build("privacy", "隐私政策", PRIVACY),
        "help", build("help", "使用帮助", HELP)
    );

    @Override
    public PortalLegalVo getByType(String type) {
        PortalLegalVo vo = type == null ? null : LEGAL_DOCS.get(type.trim().toLowerCase());
        if (vo == null) {
            throw PortalApiException.notFound(PortalConstants.MSG_LEGAL_NOT_FOUND);
        }
        return vo;
    }

    private static PortalLegalVo build(String type, String title, String content) {
        PortalLegalVo vo = new PortalLegalVo();
        vo.setType(type);
        vo.setTitle(title);
        vo.setContent(content);
        vo.setUpdatedAt(UPDATED_AT);
        return vo;
    }

}
