package org.ruoyi.portal.service;

import org.ruoyi.common.mybatis.core.page.PageQuery;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.ruoyi.portal.vo.PortalUserExportVo;

import java.util.List;

/**
 * 门户后台 · 门户用户读侧聚合（03-api-admin §6.1）
 * <p>
 * 只读：积分写入一律走虚竹的 IPortalCreditService，本服务不写 portal_credit_*。
 */
public interface IPortalUserAdminService {

    TableDataInfo<PortalAdminVo.PortalUserRow> list(String email, String nickname, String status, PageQuery pageQuery);

    PortalAdminVo.PortalUserDetail detail(Long userId);

    List<PortalUserExportVo> exportList(String email, String nickname, String status);

    /** 仅门户用户可启停（后台账号一律走基线 /system/user/changeStatus） */
    void changeStatus(Long userId, String status);
}
