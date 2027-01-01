package org.ruoyi.portal.service.impl;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.domain.PortalNavCategory;
import org.ruoyi.portal.mapper.PortalAdminQueryMapper;
import org.ruoyi.portal.mapper.PortalNavCategoryMapper;
import org.ruoyi.portal.mapper.PortalNavSiteMapper;
import org.ruoyi.portal.service.support.PortalCacheEvictor;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Tag;

@Tag("dev")
class PortalCategoryAdminServiceImplTest {

    private final PortalNavCategoryMapper categoryMapper = mock(PortalNavCategoryMapper.class);
    private final PortalNavSiteMapper siteMapper = mock(PortalNavSiteMapper.class);
    private final PortalAdminQueryMapper queryMapper = mock(PortalAdminQueryMapper.class);
    private final PortalCacheEvictor cacheEvictor = mock(PortalCacheEvictor.class);

    private PortalCategoryAdminServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new PortalCategoryAdminServiceImpl(categoryMapper, siteMapper, queryMapper, cacheEvictor);
        when(queryMapper.selectSiteCountByCategory()).thenReturn(List.of());
    }

    private PortalAdminBo.CategorySave bo(String code, String name) {
        PortalAdminBo.CategorySave bo = new PortalAdminBo.CategorySave();
        bo.setCategoryCode(code);
        bo.setCategoryName(name);
        return bo;
    }

    @Test
    void addRejectsCodeOutsideDictionary() {
        ServiceException error = assertThrows(ServiceException.class,
            () -> service.save(bo("unknown", "未知分类")));
        assertEquals("分类编码不在允许范围", error.getMessage());
        verify(categoryMapper, never()).insert(any(PortalNavCategory.class));
    }

    @Test
    void addRejectsDuplicateCode() {
        when(categoryMapper.exists(any())).thenReturn(true);
        ServiceException error = assertThrows(ServiceException.class,
            () -> service.save(bo("market", "市场")));
        assertEquals("分类编码已存在", error.getMessage());
    }

    @Test
    void addPersistsDefaultsAndEvictsCache() {
        when(categoryMapper.exists(any())).thenReturn(false);
        when(categoryMapper.insert(any(PortalNavCategory.class))).thenAnswer(invocation -> {
            invocation.getArgument(0, PortalNavCategory.class).setId(99L);
            return 1;
        });
        Long id = service.save(bo("market", " 市场与国别 "));
        assertEquals(99L, id);
        verify(categoryMapper).insert(any(PortalNavCategory.class));
        verify(cacheEvictor).category();
    }

    @Test
    void editRejectsCodeChangeWhenSitesReferenceCategory() {
        PortalNavCategory existing = new PortalNavCategory();
        existing.setId(5L);
        existing.setCategoryCode("market");
        existing.setCategoryName("市场");
        when(categoryMapper.selectById(5L)).thenReturn(existing);
        when(siteMapper.selectCount(any())).thenReturn(2L);
        when(categoryMapper.exists(any())).thenReturn(false);

        PortalAdminBo.CategorySave bo = bo("finance", "市场");
        bo.setId(5L);
        ServiceException error = assertThrows(ServiceException.class, () -> service.save(bo));
        assertEquals("分类编码已被站点引用，不可修改", error.getMessage());
    }

    @Test
    void removeRejectsWhenCategoryStillHasSites() {
        PortalNavCategory existing = new PortalNavCategory();
        existing.setId(5L);
        existing.setCategoryCode("market");
        when(categoryMapper.selectById(5L)).thenReturn(existing);
        when(siteMapper.selectCount(any())).thenReturn(3L);

        ServiceException error = assertThrows(ServiceException.class, () -> service.remove(List.of(5L)));
        assertEquals("该分类下有 3 个站点，请先移除或迁移站点", error.getMessage());
        verify(categoryMapper, never()).deleteById(any(Long.class));
    }

    @Test
    void removePurgesSoftDeletedDuplicatesBeforeLogicalDelete() {
        PortalNavCategory existing = new PortalNavCategory();
        existing.setId(5L);
        existing.setCategoryCode("market");
        when(categoryMapper.selectById(5L)).thenReturn(existing);
        when(siteMapper.selectCount(any())).thenReturn(0L);

        service.remove(List.of(5L));
        verify(categoryMapper).purgeDeletedByCode(eq("market"));
        verify(categoryMapper).deleteById(5L);
        verify(cacheEvictor).category();
    }

    @Test
    void changeStatusRejectsIllegalValue() {
        PortalNavCategory existing = new PortalNavCategory();
        existing.setId(5L);
        when(categoryMapper.selectById(5L)).thenReturn(existing);
        PortalAdminBo.ChangeStatus bo = new PortalAdminBo.ChangeStatus();
        bo.setId(5L);
        bo.setStatus("9");
        assertThrows(ServiceException.class, () -> service.changeStatus(bo));
        verify(categoryMapper, never()).updateById(any(PortalNavCategory.class));
    }

    @Test
    void detailMissingThrows() {
        when(categoryMapper.selectById(any())).thenReturn(null);
        ServiceException error = assertThrows(ServiceException.class, () -> service.detail(404L));
        assertEquals("分类不存在或已删除", error.getMessage());
    }

    @Test
    void listFillsSiteCountFromAggregate() {
        PortalNavCategory entity = new PortalNavCategory();
        entity.setId(7L);
        entity.setCategoryCode("store");
        entity.setCategoryName("店铺");
        entity.setStatus("0");
        when(categoryMapper.selectPage(any(), any())).thenAnswer(invocation -> {
            com.baomidou.mybatisplus.extension.plugins.pagination.Page<PortalNavCategory> page =
                invocation.getArgument(0);
            page.setRecords(List.of(entity));
            page.setTotal(1);
            return page;
        });
        org.ruoyi.portal.vo.PortalAdminVo.CountItem item = new org.ruoyi.portal.vo.PortalAdminVo.CountItem();
        item.setId(7L);
        item.setTotal(4);
        when(queryMapper.selectSiteCountByCategory()).thenReturn(List.of(item));

        var result = service.list(null, null, new org.ruoyi.common.mybatis.core.page.PageQuery(10, 1));
        assertEquals(1, result.getRows().size());
        assertEquals(4, result.getRows().get(0).getSiteCount());
        assertEquals("7", result.getRows().get(0).getId());
        verify(categoryMapper, never()).insert(any(PortalNavCategory.class));
    }
}
