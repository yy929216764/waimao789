package org.ruoyi.portal.service;

import org.ruoyi.portal.vo.PortalAdminVo;

/**
 * 门户后台 · 演示数据重置（03-api-admin §9，全群单一入口）
 */
public interface IPortalDemoAdminService {

    PortalAdminVo.ResetResult reset();
}
