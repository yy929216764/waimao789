package org.ruoyi.portal.service;

import org.ruoyi.common.mybatis.core.page.PageQuery;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.vo.PortalAdminVo;

import java.util.List;

/**
 * 门户后台 · 资源导航（03-api-admin §4.2）
 */
public interface IPortalNavAdminService {

    TableDataInfo<PortalAdminVo.NavRow> list(String siteName, Long categoryId, String status,
                                            Boolean official, Boolean hot, PageQuery pageQuery);

    PortalAdminVo.NavRow detail(Long id);

    Long save(PortalAdminBo.NavSave bo);

    void changeStatus(PortalAdminBo.ChangeStatus bo);

    void remove(List<Long> ids);
}
