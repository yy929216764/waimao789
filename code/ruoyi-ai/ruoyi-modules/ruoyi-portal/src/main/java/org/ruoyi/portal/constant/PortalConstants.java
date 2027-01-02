package org.ruoyi.portal.constant;

import java.util.Map;

/**
 * 门户常量：固定文案、配置键、Redis 键、字典标签。
 * 文案与 {@code docs/contracts/02-api-portal.md} §1.3/§2 逐字一致，不得随意改写。
 */
public final class PortalConstants {

    // ---------------- 固定错误文案（02 §1.3） ----------------

    public static final String MSG_UNAUTHORIZED = "登录状态已过期，请重新登录";
    public static final String MSG_FORBIDDEN = "无权查看该结果";
    public static final String MSG_EMAIL_REGISTERED = "该邮箱已注册，请直接登录";
    public static final String MSG_LOGIN_FAILED = "邮箱或密码错误";
    public static final String MSG_ACCOUNT_DISABLED = "账号已被禁用，请联系管理员";
    public static final String MSG_PASSWORD_RULE = "密码长度需 8-32 位，且同时包含字母和数字";
    public static final String MSG_EMAIL_RULE = "请输入正确的邮箱地址";
    /** 02 §1.3「输入参数缺失」行（{字段名}不能为空）：register 的 email 必填（D-2），与「格式不符」文案区分 */
    public static final String MSG_EMAIL_REQUIRED = "email不能为空";
    public static final String MSG_RATE_LIMITED = "操作过于频繁，请稍后再试";
    public static final String MSG_LOGIN_LOCKED = "登录失败次数过多，请 %d 分钟后重试";
    public static final String MSG_INSUFFICIENT_POINTS = "积分不足，还差 %d 积分";
    public static final String MSG_REQUEST_PROCESSING = "该请求正在处理中，请稍候";
    public static final String MSG_REQUEST_NO_USED = "请求号已被使用";
    /** 昵称规则（02 §4.5：1–20 字符，非空白） */
    public static final String MSG_NICKNAME_RULE = "昵称长度需 1-20 个字符";
    /** 契约缺口：02 §3.16 只规定协议/帮助 type 非法返回 601，§1.3 未给固定文案，此处按「资源不存在或不可用」口径补充 */
    public static final String MSG_LEGAL_NOT_FOUND = "该内容不存在或已下架";
    /** 与基线 GlobalExceptionHandler 的兜底文案一致，用于服务端内部错误（不向前端泄漏细节） */
    public static final String MSG_INTERNAL = "请求处理失败";

    // ---------------- 调用域固定文案（02 §5.2 error 事件 / §5.6 / §3.14） ----------------

    public static final String MSG_TOOL_OFFLINE = "该工具已下架或不存在";
    public static final String MSG_MODEL_FAIL = "模型调用失败，本次消耗已退回";
    public static final String MSG_MODEL_TIMEOUT = "模型响应超时，本次消耗已退回";
    public static final String MSG_MODEL_EMPTY = "模型返回为空，本次消耗已退回";
    public static final String MSG_INVOKE_CANCELLED = "已取消调用，本次消耗已退回";
    public static final String MSG_NOT_CANCELLABLE = "当前状态不可取消";
    /** fail_reason 落库口径（02 §5.3/§5.6） */
    public static final String FAIL_REASON_CANCELLED = "已取消调用";
    public static final String FAIL_REASON_COMPENSATED = "调用超时补偿";
    public static final String FAIL_REASON_TIMEOUT = "模型响应超时";
    public static final String FAIL_REASON_EMPTY = "模型返回为空";
    public static final String FAIL_REASON_MODEL = "模型调用失败";

    // ---------------- 后台用户与计费固定文案（03 §6.2/§6.3） ----------------

    /** 03 §6.3：reason 为空 */
    public static final String MSG_ADJUST_REASON_REQUIRED = "调整原因不能为空";
    /** 03 §6.3：扣减后余额为负 */
    public static final String MSG_ADJUST_NEGATIVE = "调账后余额不能为负";
    /** 03 §6.3：导出无异常数据 */
    public static final String MSG_NO_ANOMALY = "无异常数据";
    /** 03 §6.3：points 非 0 整数或越界 */
    public static final String MSG_ADJUST_POINTS_RULE = "调整积分需为 -100000~100000 且不为 0 的整数";
    /** 03 §6.3：reason 长度 2-100 字 */
    public static final String MSG_ADJUST_REASON_RULE = "调整原因长度需 2-100 个字符";
    /** 03 §6.2：积分取值 0-100000 */
    public static final String MSG_RULE_POINTS_RULE = "积分需为 0-100000 的整数";
    /** 03 §6.2 / 01 §7：公告文案 ≤120 字 */
    public static final String MSG_RULE_ANNOUNCEMENT_RULE = "公告文案不能超过 120 个字符";

    public static final String CHANGE_TYPE_ADMIN_ADJUST = "admin_adjust";

    /** 03 §6.2：参数缺行（仅按 config_key 更新，不兜底建行，避免同键双行打挂 selectOne） */
    public static final String MSG_CONFIG_NOT_SEEDED = "参数未初始化";
    /** 03 §6.4 详情未命中（契约未给固定文案，登记为契约缺口） */
    public static final String MSG_INVOCATION_NOT_FOUND = "调用记录不存在或已删除";

    // ---------------- 字典标签（02 §2.1 / §2.2，01 §6） ----------------

    public static final Map<String, String> CHANGE_TYPE_LABELS = Map.of(
        "register_gift", "注册赠送",
        "daily_gift", "每日登录赠送",
        "invoke", "调用扣减",
        "refund", "失败退回",
        "admin_adjust", "后台调整",
        "quota_reset", "额度重置"
    );

    public static final Map<String, String> INVOCATION_STATUS_LABELS = Map.of(
        "0", "调用中",
        "1", "成功",
        "2", "失败",
        "3", "超时已退"
    );

    // ---------------- 账号与客户端 ----------------

    /** 门户账号类型，与基线 sys_user.user_type 取值一致（01 §5 E1） */
    public static final String USER_TYPE_PORTAL = "app_user";

    /** v1.0 单租户口径（PM seq=273）：注册/登录一律默认租户，不读取前端 tenantId */
    public static final String DEFAULT_TENANT_ID = "000000";

    /** 邮箱格式（02 §4.1：正则且 ≤100 字符，trim + 小写后存储/比对） */
    public static final String EMAIL_PATTERN = "^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$";
    public static final int EMAIL_MAX_LENGTH = 100;
    public static final int PASSWORD_MIN_LENGTH = 8;
    public static final int PASSWORD_MAX_LENGTH = 32;
    public static final int NICKNAME_MAX_LENGTH = 20;

    /** 门户专用客户端 client_key（01 §5 E3），与后台 pc 令牌隔离 */
    public static final String PORTAL_CLIENT_KEY = "portal";

    /**
     * 令牌 TTL 兜底值（秒）：正常取门户 sys_client 行的 active_timeout / timeout（与基线
     * PasswordAuthStrategy 同口径），仅当行缺失或未填时兜底（PM seq=276 第 3 条）。
     */
    public static final long PORTAL_TOKEN_ACTIVE_TIMEOUT = 43200L;
    public static final long PORTAL_TOKEN_TIMEOUT = 604800L;

    /** 登录失败计数：5 次锁 10 分钟（02 §4.2） */
    public static final int LOGIN_MAX_RETRY = 5;
    public static final int LOGIN_LOCK_MINUTES = 10;

    // ---------------- sys_config 键（01 §7） ----------------

    public static final String CFG_REGISTER_GIFT_ENABLED = "portal.register.gift.enabled";
    public static final String CFG_REGISTER_GIFT_POINTS = "portal.register.gift.points";
    public static final String CFG_DAILY_GIFT_ENABLED = "portal.daily.gift.enabled";
    public static final String CFG_DAILY_GIFT_POINTS = "portal.daily.gift.points";
    public static final String CFG_INVOKE_TIMEOUT = "portal.invoke.timeout";
    public static final String CFG_INVOKE_MAX_INPUT_LENGTH = "portal.invoke.maxInputLength";
    public static final String CFG_INVOKE_MAX_RESULT_LENGTH = "portal.invoke.maxResultLength";
    public static final String CFG_RATE_USER_PER_MINUTE = "portal.rate.user.perMinute";
    public static final String CFG_RATE_GLOBAL_PER_MINUTE = "portal.rate.global.perMinute";
    /** 03 §6.2 公告参数（种子未内置，保存时按需 upsert） */
    public static final String CFG_ANNOUNCEMENT_ENABLED = "portal.announcement.enabled";
    public static final String CFG_ANNOUNCEMENT_TEXT = "portal.announcement.text";

    // ---------------- Redis 键（docs/06 §6 + 02 §4.2 自定键） ----------------

    public static final String REDIS_LOGIN_FAIL = "portal:login:fail:";
    public static final String REDIS_DAILY_GIFT_MARK = "portal:gift:daily:";
    public static final String REDIS_IDEM_REQ = "portal:idem:req:";
    public static final String REDIS_QUOTA = "portal:quota:user:";
    public static final String REDIS_LOCK_CREDIT = "portal:lock:credit:";
    /** 注册接口 IP 限流键前缀（02 §4.1：10 次/分钟） */
    public static final String REDIS_RATE_REGISTER = "portal:rate:register:";
    /** 登录失败计数的「账号未解析出来」兜底键前缀（同一账号只维护一份计数） */
    public static final String REDIS_LOGIN_FAIL_UNKNOWN = "portal:login:fail:nid:";

    /** 额度周期：总量型固定 ALL，每日型为 yyyyMMdd */
    public static final String QUOTA_PERIOD_ALL = "ALL";
    public static final String QUOTA_PERIOD_DATE_PATTERN = "yyyyMMdd";

    /** quota_type=2（不限）时 remaining 返回 -1 */
    public static final int QUOTA_REMAINING_UNLIMITED = -1;

    // ---------------- v1.1 增量：课时 / 媒体 / 模式 B（01 §11、03 §13） ----------------

    /** 单智能体超时秒数契约常量（03 §13.9，不入 sys_config） */
    public static final int AGENT_TIMEOUT_MIN_SECONDS = 30;
    public static final int AGENT_TIMEOUT_MAX_SECONDS = 600;
    public static final int AGENT_TIMEOUT_DEFAULT_SECONDS = 120;
    /** 补偿扫描阈值 = 有效超时 + 60s（02 §9.5） */
    public static final int AGENT_TIMEOUT_COMPENSATE_EXTRA_SECONDS = 60;
    /** 幂等锁 TTL = 有效超时 + 30s（02 §9.5） */
    public static final int AGENT_TIMEOUT_LOCK_EXTRA_SECONDS = 30;

    /** 接入模式（字典 portal_agent_access_mode） */
    public static final String ACCESS_MODE_A = "0";
    public static final String ACCESS_MODE_B = "1";
    /** 课时内容形态（字典 portal_lesson_type） */
    public static final String LESSON_TYPE_DOC = "0";
    public static final String LESSON_TYPE_VIDEO = "1";
    /** B 模式唯一允许的供应商编码（chat_provider.provider_code，内置 id=14） */
    public static final String PROVIDER_QIANWEN = "qianwen";
    /** 平台应用编码（B 模式 = 百炼应用 App ID）格式（03 §13.6） */
    public static final String PLATFORM_APP_CODE_PATTERN = "^[a-zA-Z0-9][a-zA-Z0-9_-]{7,99}$";
    /** B 模式调用 Key 兜底环境变量（只经环境注入，不入库/不入仓库/不进日志） */
    public static final String ENV_BAILIAN_API_KEY = "PORTAL_BAILIAN_API_KEY";

    /** 03 §13.3 新增参数键 + 默认值（参数缺失时兜底） */
    public static final String CFG_BAILIAN_APP_ENDPOINT = "portal.bailian.app.endpoint";
    public static final String BAILIAN_APP_ENDPOINT_DEFAULT =
        "https://ws-uiqa7zud4r55hpnq.cn-beijing.maas.aliyuncs.com/api/v1/apps";

    // 课时 / 课程封面校验文案（03 §13.4；正文媒体文案由 PortalMediaContentGuard 抛出）
    public static final String MSG_COURSE_NOT_FOUND = "课程不存在或已删除";
    public static final String MSG_LESSON_NOT_FOUND = "课时不存在或已删除";
    public static final String MSG_LESSON_TITLE_REQUIRED = "课时标题不能为空";
    public static final String MSG_LESSON_TITLE_TOO_LONG = "课时标题超出长度上限 200";
    public static final String MSG_LESSON_CONTENT_TYPE_INVALID = "内容形态不合法";
    public static final String MSG_LESSON_DOC_CONTENT_REQUIRED = "文档正文不能为空";
    public static final String MSG_LESSON_VIDEO_URL_REQUIRED = "视频地址不能为空";
    public static final String MSG_LESSON_VIDEO_URL_INVALID = "视频地址须为 OSS 上传的 mp4/webm 地址";
    public static final String MSG_LESSON_DURATION_INVALID = "视频时长不合法";
    public static final String MSG_VIDEO_OSS_NOT_FOUND = "视频文件不存在";
    public static final String MSG_LESSON_SORT_INVALID = "课时排序数据不合法";
    public static final String MSG_COVER_INVALID = "封面须为 OSS 上传的图片地址";

    // 智能体接入模式保存校验文案（03 §13.6）
    public static final String MSG_ACCESS_MODE_INVALID = "接入模式不合法";
    public static final String MSG_PLATFORM_APP_CODE_REQUIRED = "平台应用编码不能为空";
    public static final String MSG_PLATFORM_APP_CODE_INVALID = "平台应用编码格式不正确";
    public static final String MSG_B_MODE_PROVIDER_INVALID = "百炼应用模式仅支持阿里云百炼供应商";
    public static final String MSG_TIMEOUT_OUT_OF_RANGE = "超时秒数超出范围（30-600）";

    // ---------------- 演示重置拒绝语义（03 §9 HTTP 拒绝语义族表 · 案三） ----------------

    /** 03 §9 族表「非 dev/test profile」行——案三一字未动（既有文案入常量，锚定强度与新增行对齐） */
    public static final String MSG_DEMO_RESET_PROFILE_BLOCKED = "当前环境不允许重置演示数据";
    /** 03 §9 族表「服务端开关未放行」行——首词「开关」与上一行「当前」互异，QA 侧取前缀锚 /^开关未开启/ */
    public static final String MSG_DEMO_RESET_SWITCH_OFF = "开关未开启，演示数据重置不可执行";
    /** 03 §9 族表「配置项」列：键名只入表、不进 msg（案三禁止项：判别式文案内不得嵌可重命名标识符） */
    public static final String CONFIG_DEMO_RESET_ENABLED = "portal.demo.reset.enabled";
    /** 脚本装载两因（03 §9 之外的内部错误，%s 为 classpath 资源名；变量位形制同 MSG_LOGIN_LOCKED 的 %d） */
    public static final String MSG_DEMO_SCRIPT_MISSING = "演示数据脚本缺失：%s";
    public static final String MSG_DEMO_SCRIPT_READ_FAILED = "演示数据脚本读取失败：%s";
    private PortalConstants() {
    }
}
