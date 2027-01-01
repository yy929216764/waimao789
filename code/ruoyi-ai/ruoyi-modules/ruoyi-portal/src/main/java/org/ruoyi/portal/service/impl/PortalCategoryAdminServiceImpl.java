package org.ruoyi.portal.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.common.mybatis.core.page.PageQuery;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.domain.PortalNavCategory;
import org.ruoyi.portal.domain.PortalNavSite;
import org.ruoyi.portal.mapper.PortalAdminQueryMapper;
import org.ruoyi.portal.mapper.PortalNavCategoryMapper;
import org.ruoyi.portal.mapper.PortalNavSiteMapper;
import org.ruoyi.portal.service.IPortalCategoryAdminService;
import org.ruoyi.portal.service.support.PortalAdminSupport;
import org.ruoyi.portal.service.support.PortalCacheEvictor;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 门户后台 · 分类管理实现（03-api-admin §4.1 + §7 分类删除守卫）
 */
@Service
@RequiredArgsConstructor
public class PortalCategoryAdminServiceImpl implements IPortalCategoryAdminService {

    /** 03 §4.1：分类编码必须落在字典 portal_nav_category_code 的 8 个值内 */
    private static final Set<String> ALLOWED_CODES = PortalAdminSupport.NAV_CATEGORY_CODES;

    private final PortalNavCategoryMapper categoryMapper;
    private final PortalNavSiteMapper siteMapper;
    private final PortalAdminQueryMapper queryMapper;
    private final PortalCacheEvictor cacheEvictor;

    @Override
    public TableDataInfo<PortalAdminVo.CategoryRow> list(String categoryName, String status, PageQuery pageQuery) {
        Page<PortalNavCategory> page = categoryMapper.selectPage(pageQuery.build(), wrapper(categoryName, status));
        Map<Long, Integer> counts = PortalAdminSupport.countMap(queryMapper.selectSiteCountByCategory());
        List<PortalAdminVo.CategoryRow> rows = page.getRecords().stream()
            .map(item -> toRow(item, counts))
            .toList();
        TableDataInfo<PortalAdminVo.CategoryRow> result = TableDataInfo.build(rows);
        result.setTotal(page.getTotal());
        return result;
    }

    @Override
    public PortalAdminVo.CategoryRow detail(Long id) {
        PortalNavCategory entity = requireCategory(id);
        return toRow(entity, PortalAdminSupport.countMap(queryMapper.selectSiteCountByCategory()));
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long save(PortalAdminBo.CategorySave bo) {
        String code = StringUtils.trim(bo.getCategoryCode());
        if (!ALLOWED_CODES.contains(code)) {
            throw new ServiceException("分类编码不在允许范围");
        }
        PortalNavCategory entity = bo.getId() == null ? new PortalNavCategory() : requireCategory(bo.getId());
        if (entity.getId() != null && !code.equals(entity.getCategoryCode()) && siteCountOf(entity.getId()) > 0) {
            throw new ServiceException("分类编码已被站点引用，不可修改");
        }
        if (categoryMapper.exists(Wrappers.<PortalNavCategory>lambdaQuery()
            .eq(PortalNavCategory::getCategoryCode, code)
            .ne(entity.getId() != null, PortalNavCategory::getId, entity.getId()))) {
            throw new ServiceException("分类编码已存在");
        }
        entity.setCategoryCode(code);
        entity.setCategoryName(StringUtils.trim(bo.getCategoryName()));
        entity.setIcon(PortalAdminSupport.trimToNull(bo.getIcon()));
        entity.setDescription(PortalAdminSupport.trimToNull(bo.getDescription()));
        entity.setSortOrder(PortalAdminSupport.defaultInt(bo.getSortOrder(), entity.getId() == null ? 0 : PortalAdminSupport.defaultInt(entity.getSortOrder(), 0)));
        entity.setStatus(PortalAdminSupport.optionalIn(bo.getStatus(), entity.getStatus() == null ? "0" : entity.getStatus(), "0", "1"));
        entity.setRemark(PortalAdminSupport.trimToNull(bo.getRemark()));
        if (entity.getId() == null) {
            categoryMapper.insert(entity);
        } else {
            categoryMapper.updateById(entity);
        }
        cacheEvictor.category();
        return entity.getId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void changeStatus(PortalAdminBo.ChangeStatus bo) {
        PortalNavCategory entity = requireCategory(bo.getId());
        String status = PortalAdminSupport.requireIn(bo.getStatus(), "状态", "0", "1");
        PortalNavCategory update = new PortalNavCategory();
        update.setId(entity.getId());
        update.setStatus(status);
        categoryMapper.updateById(update);
        cacheEvictor.category();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void remove(List<Long> ids) {
        for (Long id : ids) {
            PortalNavCategory entity = categoryMapper.selectById(id);
            if (entity == null) {
                continue;
            }
            int sites = siteCountOf(id);
            if (sites > 0) {
                throw new ServiceException("该分类下有 " + sites + " 个站点，请先移除或迁移站点");
            }
            categoryMapper.purgeDeletedByCode(entity.getCategoryCode());
            categoryMapper.deleteById(id);
        }
        cacheEvictor.category();
    }

    private LambdaQueryWrapper<PortalNavCategory> wrapper(String categoryName, String status) {
        return Wrappers.<PortalNavCategory>lambdaQuery()
            .like(StringUtils.isNotBlank(categoryName), PortalNavCategory::getCategoryName, categoryName)
            .eq(StringUtils.isNotBlank(status), PortalNavCategory::getStatus, status)
            .orderByAsc(PortalNavCategory::getSortOrder, PortalNavCategory::getId);
    }

    private PortalNavCategory requireCategory(Long id) {
        PortalNavCategory entity = id == null ? null : categoryMapper.selectById(id);
        if (entity == null) {
            throw new ServiceException("分类不存在或已删除");
        }
        return entity;
    }

    private int siteCountOf(Long categoryId) {
        long count = siteMapper.selectCount(Wrappers.<PortalNavSite>lambdaQuery()
            .eq(PortalNavSite::getCategoryId, categoryId));
        return (int) count;
    }

    private PortalAdminVo.CategoryRow toRow(PortalNavCategory entity, Map<Long, Integer> counts) {
        PortalAdminVo.CategoryRow row = new PortalAdminVo.CategoryRow();
        row.setId(String.valueOf(entity.getId()));
        row.setCategoryCode(entity.getCategoryCode());
        row.setCategoryName(entity.getCategoryName());
        row.setIcon(entity.getIcon());
        row.setDescription(entity.getDescription());
        row.setSortOrder(PortalAdminSupport.defaultInt(entity.getSortOrder(), 0));
        row.setStatus(entity.getStatus());
        row.setSiteCount(PortalAdminSupport.countOf(counts, entity.getId()));
        row.setCreateTime(PortalAdminSupport.formatTime(entity.getCreateTime()));
        return row;
    }
}
