// 状态语义单一定义处，供 testkit / budget 共用，避免循环依赖。
// PASS 断言通过；FAIL 断言失败（缺陷候选）；SKIP 按口径/开关主动跳过；BLOCKED 依赖未就绪（接口/权限/环境/预算）。
'use strict';

class Skip extends Error { constructor(m) { super(m); this.kind = 'SKIP'; } }
class Blocked extends Error { constructor(m) { super(m); this.kind = 'BLOCKED'; } }
class EnvDown extends Error { constructor(m) { super(m); this.kind = 'BLOCKED'; this.envDown = true; } }

module.exports = { Skip, Blocked, EnvDown };
