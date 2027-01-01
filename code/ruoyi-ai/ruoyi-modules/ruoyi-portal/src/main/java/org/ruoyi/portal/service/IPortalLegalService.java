package org.ruoyi.portal.service;

import org.ruoyi.portal.vo.PortalLegalVo;

/**
 * 门户协议 / 隐私 / 帮助只读服务（契约 02 §3.16）
 */
public interface IPortalLegalService {

    /**
     * @param type user-agreement / privacy / help
     * @return 静态内容；type 非上述三值抛 601
     */
    PortalLegalVo getByType(String type);

}
