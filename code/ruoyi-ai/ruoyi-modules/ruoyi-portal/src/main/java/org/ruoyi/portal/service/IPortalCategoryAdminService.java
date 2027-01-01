package org.ruoyi.portal.service;

import org.ruoyi.common.mybatis.core.page.PageQuery;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.vo.PortalAdminVo;

import java.util.List;

/**
 * 门户后台 · 分类管理（03-api-admin §4.1）
 */
public interface IPortalCategoryAdminService {

    TableDataInfo<PortalAdminVo.CategoryRow> list(String categoryName, String status, PageQuery pageQuery);

    PortalAdminVo.CategoryRow detail(Long id);

    /** 新增或编辑（bo.id 为空即新增），返回主键 */
    Long save(PortalAdminBo.CategorySave bo);

    void changeStatus(PortalAdminBo.ChangeStatus bo);

    void remove(List<Long> ids);
}
