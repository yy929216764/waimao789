package org.ruoyi.portal.service;

import org.ruoyi.common.mybatis.core.page.PageQuery;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.vo.PortalAdminVo;

import java.util.List;

/**
 * 门户后台 · 资讯内容（03-api-admin §4.3：频道只启停，文章全量 CRUD）
 */
public interface IPortalNewsAdminService {

    List<PortalAdminVo.ChannelRow> channelList();

    void changeChannelStatus(PortalAdminBo.ChangeStatus bo);

    TableDataInfo<PortalAdminVo.ArticleRow> articleList(String title, Long channelId, String channelCode,
                                                        String status, String isDraft, Boolean top,
                                                        String beginTime, String endTime, PageQuery pageQuery);

    PortalAdminVo.ArticleDetail articleDetail(Long id);

    Long saveArticle(PortalAdminBo.ArticleSave bo);

    void changeArticleStatus(PortalAdminBo.ChangeStatus bo);

    void removeArticles(List<Long> ids);
}
