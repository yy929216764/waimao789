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
import org.ruoyi.portal.service.IPortalNavAdminService;
import org.ruoyi.portal.service.support.PortalAdminSupport;
import org.ruoyi.portal.service.support.PortalCacheEvictor;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 门户后台 · 资源导航实现（03-api-admin §4.2）
 */
@Service
@RequiredArgsConstructor
public class PortalNavAdminServiceImpl implements IPortalNavAdminService {

    private final PortalNavSiteMapper siteMapper;
    private final PortalNavCategoryMapper categoryMapper;
    private final PortalAdminQueryMapper queryMapper;
    private final PortalCacheEvictor cacheEvictor;

    @Override
    public TableDataInfo<PortalAdminVo.NavRow> list(String siteName, Long categoryId, String status,
                                                   Boolean official, Boolean hot, PageQuery pageQuery) {
        LambdaQueryWrapper<PortalNavSite> lqw = Wrappers.<PortalNavSite>lambdaQuery()
            .like(StringUtils.isNotBlank(siteName), PortalNavSite::getSiteName, siteName)
            .eq(categoryId != null, PortalNavSite::getCategoryId, categoryId)
            .eq(StringUtils.isNotBlank(status), PortalNavSite::getStatus, status)
            .eq(official != null, PortalNavSite::getOfficial, PortalAdminSupport.flagOf(official))
            .eq(hot != null, PortalNavSite::getHot, PortalAdminSupport.flagOf(hot))
            .orderByAsc(PortalNavSite::getSortOrder, PortalNavSite::getId);
        Page<PortalNavSite> page = siteMapper.selectPage(pageQuery.build(), lqw);
        Map<Long, PortalAdminVo.CodeName> categories = categoryMap();
        List<PortalAdminVo.NavRow> rows = page.getRecords().stream()
            .map(item -> toRow(item, categories))
            .toList();
        TableDataInfo<PortalAdminVo.NavRow> result = TableDataInfo.build(rows);
        result.setTotal(page.getTotal());
        return result;
    }

    @Override
    public PortalAdminVo.NavRow detail(Long id) {
        return toRow(requireSite(id), categoryMap());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long save(PortalAdminBo.NavSave bo) {
        String url = PortalAdminSupport.requireHttpUrl(bo.getSiteUrl(), "来源链接不能为空");
        requireEnabledCategory(bo.getCategoryId());
        String siteName = StringUtils.trim(bo.getSiteName());
        PortalNavSite entity = bo.getId() == null ? new PortalNavSite() : requireSite(bo.getId());
        if (siteMapper.exists(Wrappers.<PortalNavSite>lambdaQuery()
            .eq(PortalNavSite::getSiteName, siteName)
            .ne(entity.getId() != null, PortalNavSite::getId, entity.getId()))) {
            throw new ServiceException("站点名称已存在");
        }
        entity.setCategoryId(bo.getCategoryId());
        entity.setSiteName(siteName);
        entity.setSiteUrl(url);
        entity.setLogo(PortalAdminSupport.trimToNull(bo.getLogo()));
        entity.setSummary(PortalAdminSupport.trimToNull(bo.getSummary()));
        entity.setTags(PortalAdminSupport.joinTags(bo.getTags()));
        entity.setOfficial(PortalAdminSupport.flagOf(bo.getOfficial()));
        entity.setHot(PortalAdminSupport.flagOf(bo.getHot()));
        entity.setSortOrder(PortalAdminSupport.defaultInt(bo.getSortOrder(), 0));
        entity.setStatus(PortalAdminSupport.optionalIn(bo.getStatus(), "0", "0", "1"));
        if (entity.getId() == null) {
            entity.setVisitCount(0);
            siteMapper.insert(entity);
        } else {
            siteMapper.updateById(entity);
        }
        cacheEvictor.nav();
        return entity.getId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void changeStatus(PortalAdminBo.ChangeStatus bo) {
        PortalNavSite entity = requireSite(bo.getId());
        PortalNavSite update = new PortalNavSite();
        update.setId(entity.getId());
        update.setStatus(PortalAdminSupport.requireIn(bo.getStatus(), "状态", "0", "1"));
        siteMapper.updateById(update);
        cacheEvictor.nav();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void remove(List<Long> ids) {
        siteMapper.deleteByIds(ids);
        cacheEvictor.nav();
    }

    private PortalNavSite requireSite(Long id) {
        PortalNavSite entity = id == null ? null : siteMapper.selectById(id);
        if (entity == null) {
            throw new ServiceException("站点不存在或已删除");
        }
        return entity;
    }

    /** 分类必须存在且启用（03 §4.2） */
    private PortalNavCategory requireEnabledCategory(Long categoryId) {
        PortalNavCategory category = categoryId == null ? null : categoryMapper.selectById(categoryId);
        if (category == null || !"0".equals(category.getStatus())) {
            throw new ServiceException("分类不存在或已停用");
        }
        return category;
    }

    private Map<Long, PortalAdminVo.CodeName> categoryMap() {
        return queryMapper.selectCategoryNames().stream()
            .collect(Collectors.toMap(PortalAdminVo.CodeName::getId, Function.identity(), (a, b) -> a));
    }

    private PortalAdminVo.NavRow toRow(PortalNavSite entity, Map<Long, PortalAdminVo.CodeName> categories) {
        PortalAdminVo.CodeName category = categories.get(entity.getCategoryId());
        PortalAdminVo.NavRow row = new PortalAdminVo.NavRow();
        row.setId(String.valueOf(entity.getId()));
        row.setSiteName(entity.getSiteName());
        row.setSiteUrl(entity.getSiteUrl());
        row.setLogo(entity.getLogo());
        row.setSummary(entity.getSummary());
        row.setTags(PortalAdminSupport.splitTags(entity.getTags()));
        row.setCategoryId(String.valueOf(entity.getCategoryId()));
        row.setCategoryCode(category == null ? null : category.getCode());
        row.setCategoryName(category == null ? null : category.getName());
        row.setOfficial(PortalAdminSupport.isOn(entity.getOfficial()));
        row.setHot(PortalAdminSupport.isOn(entity.getHot()));
        row.setVisitCount(PortalAdminSupport.defaultInt(entity.getVisitCount(), 0));
        row.setSortOrder(PortalAdminSupport.defaultInt(entity.getSortOrder(), 0));
        row.setStatus(entity.getStatus());
        row.setCreateTime(PortalAdminSupport.formatTime(entity.getCreateTime()));
        return row;
    }
}
