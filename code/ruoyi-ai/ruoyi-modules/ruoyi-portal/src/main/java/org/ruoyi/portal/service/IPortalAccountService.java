package org.ruoyi.portal.service;

import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.bo.PortalLoginBody;
import org.ruoyi.portal.bo.PortalNicknameBody;
import org.ruoyi.portal.bo.PortalRegisterBody;
import org.ruoyi.portal.vo.PortalInvocationVo;
import org.ruoyi.portal.vo.PortalLoginVo;
import org.ruoyi.portal.vo.PortalMeVo;
import org.ruoyi.portal.vo.PortalQuotaVo;

import java.util.List;

/**
 * 门户账户（契约 02 §4.1–§4.5/§4.7/§4.8）
 */
public interface IPortalAccountService {

    PortalLoginVo register(PortalRegisterBody body);

    PortalLoginVo login(PortalLoginBody body);

    void logout();

    /**
     * 门户令牌守卫：非门户令牌 401，令牌有效但非门户账号体系 403
     */
    Long currentUserId();

    PortalMeVo me(Long userId);

    void updateNickname(Long userId, PortalNicknameBody body);

    TableDataInfo<PortalInvocationVo> invocationPage(Long userId, String status, Integer pageNum, Integer pageSize);

    List<PortalQuotaVo> quotas(Long userId);

}
