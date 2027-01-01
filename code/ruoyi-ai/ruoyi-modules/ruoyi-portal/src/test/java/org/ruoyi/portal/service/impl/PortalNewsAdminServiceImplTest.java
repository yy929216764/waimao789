package org.ruoyi.portal.service.impl;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.domain.PortalNewsArticle;
import org.ruoyi.portal.domain.PortalNewsChannel;
import org.ruoyi.portal.mapper.PortalAdminQueryMapper;
import org.ruoyi.portal.mapper.PortalNewsArticleMapper;
import org.ruoyi.portal.mapper.PortalNewsChannelMapper;
import org.ruoyi.portal.service.support.PortalCacheEvictor;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Tag;

@Tag("dev")
class PortalNewsAdminServiceImplTest {

    private final PortalNewsArticleMapper articleMapper = mock(PortalNewsArticleMapper.class);
    private final PortalNewsChannelMapper channelMapper = mock(PortalNewsChannelMapper.class);
    private final PortalAdminQueryMapper queryMapper = mock(PortalAdminQueryMapper.class);
    private final PortalCacheEvictor cacheEvictor = mock(PortalCacheEvictor.class);

    private PortalNewsAdminServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new PortalNewsAdminServiceImpl(articleMapper, channelMapper, queryMapper, cacheEvictor);
        PortalNewsChannel channel = new PortalNewsChannel();
        channel.setId(1L);
        channel.setChannelCode("news");
        channel.setStatus("0");
        when(channelMapper.selectById(1L)).thenReturn(channel);
    }

    private PortalAdminBo.ArticleSave valid() {
        PortalAdminBo.ArticleSave bo = new PortalAdminBo.ArticleSave();
        bo.setChannelId(1L);
        bo.setTitle("哈萨克斯坦关税新规");
        bo.setContent("正文");
        bo.setPublishDate("2027-01-02");
        bo.setSourceName("海关总署");
        return bo;
    }

    @Test
    void saveRequiresEnabledChannel() {
        PortalNewsChannel disabled = new PortalNewsChannel();
        disabled.setId(2L);
        disabled.setStatus("1");
        when(channelMapper.selectById(2L)).thenReturn(disabled);
        PortalAdminBo.ArticleSave bo = valid();
        bo.setChannelId(2L);
        ServiceException error = assertThrows(ServiceException.class, () -> service.saveArticle(bo));
        assertEquals("频道不存在或已停用", error.getMessage());
    }

    @Test
    void saveRequiresContentAndPublishDate() {
        PortalAdminBo.ArticleSave noContent = valid();
        noContent.setContent(" ");
        assertEquals("正文不能为空", assertThrows(ServiceException.class,
            () -> service.saveArticle(noContent)).getMessage());

        PortalAdminBo.ArticleSave noDate = valid();
        noDate.setPublishDate(null);
        assertEquals("发布日期不能为空", assertThrows(ServiceException.class,
            () -> service.saveArticle(noDate)).getMessage());
    }

    @Test
    void publishedArticleRequiresSourceName() {
        PortalAdminBo.ArticleSave bo = valid();
        bo.setStatus("0");
        bo.setSourceName(null);
        assertEquals("发布必须填写来源", assertThrows(ServiceException.class,
            () -> service.saveArticle(bo)).getMessage());
    }

    @Test
    void draftForcesOffShelfStatus() {
        PortalAdminBo.ArticleSave bo = valid();
        bo.setStatus("0");
        bo.setIsDraft("1");
        when(articleMapper.insert(any(PortalNewsArticle.class))).thenAnswer(invocation -> {
            invocation.getArgument(0, PortalNewsArticle.class).setId(11L);
            return 1;
        });
        service.saveArticle(bo);
        var captor = org.mockito.ArgumentCaptor.forClass(PortalNewsArticle.class);
        verify(articleMapper).insert(captor.capture());
        assertEquals("1", captor.getValue().getStatus());
        assertEquals("1", captor.getValue().getIsDraft());
        assertEquals("2027-01-02", captor.getValue().getPublishDate().toString());
    }

    @Test
    void regionMustExistInDictionary() {
        when(queryMapper.selectDictValues("portal_news_region")).thenReturn(List.of("中亚"));
        PortalAdminBo.ArticleSave bo = valid();
        bo.setRegion("西欧");
        assertEquals("地区取值不在允许范围", assertThrows(ServiceException.class,
            () -> service.saveArticle(bo)).getMessage());
    }

    @Test
    void sourceUrlMustBeHttp() {
        PortalAdminBo.ArticleSave bo = valid();
        bo.setSourceUrl("ftp://x.com");
        assertEquals("来源链接须为合法的 http(s) 地址", assertThrows(ServiceException.class,
            () -> service.saveArticle(bo)).getMessage());
    }

    @Test
    void deleteRejectsPublishedArticle() {
        PortalNewsArticle published = new PortalNewsArticle();
        published.setId(3L);
        published.setStatus("0");
        when(articleMapper.selectByIds(List.of(3L))).thenReturn(List.of(published));
        ServiceException error = assertThrows(ServiceException.class, () -> service.removeArticles(List.of(3L)));
        assertEquals("已发布文章不可删除，请先下架", error.getMessage());
        verify(articleMapper, never()).deleteByIds(any());
    }

    @Test
    void deleteAllowsOffShelfArticleAndEvicts() {
        PortalNewsArticle off = new PortalNewsArticle();
        off.setId(3L);
        off.setStatus("1");
        when(articleMapper.selectByIds(List.of(3L))).thenReturn(List.of(off));
        service.removeArticles(List.of(3L));
        verify(articleMapper).deleteByIds(List.of(3L));
        verify(cacheEvictor).news();
    }

    @Test
    void channelStatusToggleValidatesEnum() {
        PortalNewsChannel channel = new PortalNewsChannel();
        channel.setId(1L);
        when(channelMapper.selectById(1L)).thenReturn(channel);
        PortalAdminBo.ChangeStatus bo = new PortalAdminBo.ChangeStatus();
        bo.setId(1L);
        bo.setStatus("2");
        assertThrows(ServiceException.class, () -> service.changeChannelStatus(bo));
        verify(channelMapper, never()).updateById(any(PortalNewsChannel.class));
    }
}
