package org.ruoyi.portal.service;

import org.ruoyi.portal.vo.PortalAdminVo;

/**
 * 门户后台 · 运营概览（03-api-admin §3.1，实时聚合只读）
 */
public interface IPortalDashboardAdminService {

    PortalAdminVo.Dashboard overview(Integer days);
}
