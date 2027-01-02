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
import org.ruoyi.portal.domain.PortalNewsArticle;
import org.ruoyi.portal.domain.PortalNewsChannel;
import org.ruoyi.portal.mapper.PortalAdminQueryMapper;
import org.ruoyi.portal.mapper.PortalNewsArticleMapper;
import org.ruoyi.portal.mapper.PortalNewsChannelMapper;
import org.ruoyi.portal.service.IPortalNewsAdminService;
import org.ruoyi.portal.service.support.PortalAdminSupport;
import org.ruoyi.portal.service.support.PortalCacheEvictor;
import org.ruoyi.portal.service.support.PortalMediaContentGuard;
import org.ruoyi.portal.service.support.PortalMediaPolicy;
import org.ruoyi.portal.service.support.PortalMediaPolicyProvider;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 门户后台 · 资讯内容实现（03-api-admin §4.3 + §7 文章删除守卫）
 */
@Service
@RequiredArgsConstructor
public class PortalNewsAdminServiceImpl implements IPortalNewsAdminService {

    private static final String DICT_REGION = "portal_news_region";
    private static final String DICT_INDUSTRY = "portal_news_industry";

    private final PortalNewsArticleMapper articleMapper;
    private final PortalNewsChannelMapper channelMapper;
    private final PortalAdminQueryMapper queryMapper;
    private final PortalCacheEvictor cacheEvictor;
    private final PortalMediaPolicyProvider mediaPolicyProvider;

    @Override
    public List<PortalAdminVo.ChannelRow> channelList() {
        Map<Long, Integer> counts = PortalAdminSupport.countMap(queryMapper.selectArticleCountByChannel());
        return channelMapper.selectList(Wrappers.<PortalNewsChannel>lambdaQuery()
                .orderByAsc(PortalNewsChannel::getSortOrder, PortalNewsChannel::getId))
            .stream()
            .map(item -> {
                PortalAdminVo.ChannelRow row = new PortalAdminVo.ChannelRow();
                row.setId(String.valueOf(item.getId()));
                row.setChannelCode(item.getChannelCode());
                row.setChannelName(item.getChannelName());
                row.setSortOrder(PortalAdminSupport.defaultInt(item.getSortOrder(), 0));
                row.setStatus(item.getStatus());
                row.setArticleCount(PortalAdminSupport.countOf(counts, item.getId()));
                return row;
            })
            .toList();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void changeChannelStatus(PortalAdminBo.ChangeStatus bo) {
        PortalNewsChannel channel = requireChannel(bo.getId());
        PortalNewsChannel update = new PortalNewsChannel();
        update.setId(channel.getId());
        update.setStatus(PortalAdminSupport.requireIn(bo.getStatus(), "状态", "0", "1"));
        channelMapper.updateById(update);
        cacheEvictor.news();
    }

    @Override
    public TableDataInfo<PortalAdminVo.ArticleRow> articleList(String title, Long channelId, String channelCode,
                                                              String status, String isDraft, Boolean top,
                                                              String beginTime, String endTime, PageQuery pageQuery) {
        Long resolvedChannelId = resolveChannelId(channelId, channelCode);
        LambdaQueryWrapper<PortalNewsArticle> lqw = Wrappers.<PortalNewsArticle>lambdaQuery()
            .like(StringUtils.isNotBlank(title), PortalNewsArticle::getTitle, title)
            .eq(resolvedChannelId != null, PortalNewsArticle::getChannelId, resolvedChannelId)
            .eq(StringUtils.isNotBlank(status), PortalNewsArticle::getStatus, status)
            .eq(StringUtils.isNotBlank(isDraft), PortalNewsArticle::getIsDraft, isDraft)
            .eq(top != null, PortalNewsArticle::getTopFlag, PortalAdminSupport.flagOf(top))
            .ge(StringUtils.isNotBlank(beginTime), PortalNewsArticle::getPublishDate, PortalAdminSupport.parseDate(beginTime, "开始日期"))
            .le(StringUtils.isNotBlank(endTime), PortalNewsArticle::getPublishDate, PortalAdminSupport.parseDate(endTime, "结束日期"))
            .orderByDesc(PortalNewsArticle::getPublishDate, PortalNewsArticle::getId);
        Page<PortalNewsArticle> page = articleMapper.selectPage(pageQuery.build(), lqw);
        Map<Long, PortalAdminVo.CodeName> channels = channelMap();
        List<PortalAdminVo.ArticleRow> rows = page.getRecords().stream()
            .map(item -> toRow(item, channels, false))
            .toList();
        TableDataInfo<PortalAdminVo.ArticleRow> result = TableDataInfo.build(rows);
        result.setTotal(page.getTotal());
        return result;
    }

    @Override
    public PortalAdminVo.ArticleDetail articleDetail(Long id) {
        PortalNewsArticle entity = requireArticle(id);
        return (PortalAdminVo.ArticleDetail) toRow(entity, channelMap(), true);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long saveArticle(PortalAdminBo.ArticleSave bo) {
        PortalNewsChannel channel = requireEnabledChannel(bo.getChannelId());
        if (StringUtils.isBlank(bo.getContent())) {
            throw new ServiceException("正文不能为空");
        }
        String status = PortalAdminSupport.optionalIn(bo.getStatus(), "1", "0", "1");
        String isDraft = PortalAdminSupport.optionalIn(bo.getIsDraft(), "0", "0", "1");
        // 草稿一律不进前台（03 §4.3）
        if ("1".equals(isDraft)) {
            status = "1";
        }
        if ("0".equals(status) && StringUtils.isBlank(bo.getSourceName())) {
            throw new ServiceException("发布必须填写来源");
        }
        LocalDate publishDate = PortalAdminSupport.parseDate(bo.getPublishDate(), "发布日期");
        if (publishDate == null) {
            throw new ServiceException("发布日期不能为空");
        }
        LocalDate snapshotDate = PortalAdminSupport.parseDate(bo.getSnapshotDate(), "快照日期");
        String region = PortalAdminSupport.trimToNull(bo.getRegion());
        String industry = PortalAdminSupport.trimToNull(bo.getIndustry());
        requireDictValue(region, DICT_REGION, "地区取值不在允许范围");
        requireDictValue(industry, DICT_INDUSTRY, "行业取值不在允许范围");

        PortalNewsArticle entity = bo.getId() == null ? new PortalNewsArticle() : requireArticle(bo.getId());
        // 封面与正文媒体白名单校验（03 §13.5；正文保存前剥离 <video autoplay>）
        PortalMediaPolicy mediaPolicy = mediaPolicyProvider.current();
        String cover = PortalAdminSupport.trimToNull(bo.getCover());
        PortalMediaContentGuard.validateCover(cover, entity.getCover(), mediaPolicy);
        String content = PortalMediaContentGuard.normalizeAndValidate(bo.getContent(), mediaPolicy);
        entity.setChannelId(channel.getId());
        entity.setTitle(StringUtils.trim(bo.getTitle()));
        entity.setCover(cover);
        entity.setSummary(PortalAdminSupport.trimToNull(bo.getSummary()));
        entity.setContent(content);
        entity.setSourceName(PortalAdminSupport.trimToNull(bo.getSourceName()));
        entity.setSourceUrl(PortalAdminSupport.optionalHttpUrl(bo.getSourceUrl()));
        entity.setPublishDate(publishDate);
        entity.setSnapshotDate(snapshotDate == null ? LocalDate.now() : snapshotDate);
        entity.setRegion(region);
        entity.setIndustry(industry);
        entity.setTags(PortalAdminSupport.joinTags(bo.getTags()));
        entity.setTopFlag(PortalAdminSupport.flagOf(bo.getTop()));
        entity.setStatus(status);
        entity.setIsDraft(isDraft);
        entity.setRemark(PortalAdminSupport.trimToNull(bo.getRemark()));
        if (entity.getId() == null) {
            entity.setViewCount(0);
            articleMapper.insert(entity);
        } else {
            articleMapper.updateById(entity);
        }
        cacheEvictor.newsDetail(entity.getId());
        return entity.getId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void changeArticleStatus(PortalAdminBo.ChangeStatus bo) {
        PortalNewsArticle entity = requireArticle(bo.getId());
        String status = PortalAdminSupport.requireIn(bo.getStatus(), "状态", "0", "1");
        PortalNewsArticle update = new PortalNewsArticle();
        update.setId(entity.getId());
        update.setStatus(status);
        if ("0".equals(status)) {
            // 发布即脱离草稿态
            update.setIsDraft("0");
            if (StringUtils.isBlank(entity.getSourceName())) {
                throw new ServiceException("发布必须填写来源");
            }
        }
        articleMapper.updateById(update);
        cacheEvictor.newsDetail(entity.getId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void removeArticles(List<Long> ids) {
        for (PortalNewsArticle article : articleMapper.selectByIds(ids)) {
            if ("0".equals(article.getStatus())) {
                throw new ServiceException("已发布文章不可删除，请先下架");
            }
        }
        articleMapper.deleteByIds(ids);
        cacheEvictor.news();
    }

    /** channelId 优先；只给 channelCode 时按频道编码解析（03 §4.3 两种入参等价） */
    private Long resolveChannelId(Long channelId, String channelCode) {
        if (channelId != null) {
            return channelId;
        }
        if (StringUtils.isBlank(channelCode)) {
            return null;
        }
        PortalNewsChannel channel = channelMapper.selectOne(Wrappers.<PortalNewsChannel>lambdaQuery()
            .eq(PortalNewsChannel::getChannelCode, channelCode.trim())
            .last("limit 1"));
        if (channel == null) {
            throw new ServiceException("频道不存在或已停用");
        }
        return channel.getId();
    }

    private void requireDictValue(String value, String dictType, String message) {
        if (value == null) {
            return;
        }
        Set<String> values = new HashSet<>(queryMapper.selectDictValues(dictType));
        if (!values.contains(value)) {
            throw new ServiceException(message);
        }
    }

    private PortalNewsChannel requireChannel(Long id) {
        PortalNewsChannel channel = id == null ? null : channelMapper.selectById(id);
        if (channel == null) {
            throw new ServiceException("频道不存在或已停用");
        }
        return channel;
    }

    private PortalNewsChannel requireEnabledChannel(Long id) {
        PortalNewsChannel channel = requireChannel(id);
        if (!"0".equals(channel.getStatus())) {
            throw new ServiceException("频道不存在或已停用");
        }
        return channel;
    }

    private PortalNewsArticle requireArticle(Long id) {
        PortalNewsArticle entity = id == null ? null : articleMapper.selectById(id);
        if (entity == null) {
            throw new ServiceException("资讯不存在或已删除");
        }
        return entity;
    }

    private Map<Long, PortalAdminVo.CodeName> channelMap() {
        return queryMapper.selectChannelNames().stream()
            .collect(Collectors.toMap(PortalAdminVo.CodeName::getId, Function.identity(), (a, b) -> a));
    }

    private PortalAdminVo.ArticleRow toRow(PortalNewsArticle entity,
                                           Map<Long, PortalAdminVo.CodeName> channels, boolean withContent) {
        PortalAdminVo.ArticleRow target = withContent ? new PortalAdminVo.ArticleDetail() : new PortalAdminVo.ArticleRow();
        PortalAdminVo.CodeName channel = channels.get(entity.getChannelId());
        target.setId(String.valueOf(entity.getId()));
        target.setChannelId(String.valueOf(entity.getChannelId()));
        target.setChannelCode(channel == null ? null : channel.getCode());
        target.setChannelName(channel == null ? null : channel.getName());
        target.setTitle(entity.getTitle());
        target.setSummary(entity.getSummary());
        target.setCover(entity.getCover());
        target.setSourceName(entity.getSourceName());
        target.setSourceUrl(entity.getSourceUrl());
        target.setPublishDate(PortalAdminSupport.formatDate(entity.getPublishDate()));
        target.setSnapshotDate(PortalAdminSupport.formatDate(entity.getSnapshotDate()));
        target.setRegion(entity.getRegion());
        target.setIndustry(entity.getIndustry());
        target.setTags(PortalAdminSupport.splitTags(entity.getTags()));
        target.setTop(PortalAdminSupport.isOn(entity.getTopFlag()));
        target.setIsDraft(entity.getIsDraft());
        target.setStatus(entity.getStatus());
        target.setViewCount(PortalAdminSupport.defaultInt(entity.getViewCount(), 0));
        target.setCreateTime(PortalAdminSupport.formatTime(entity.getCreateTime()));
        target.setUpdateTime(PortalAdminSupport.formatTime(entity.getUpdateTime()));
        if (withContent) {
            ((PortalAdminVo.ArticleDetail) target).setContent(entity.getContent());
        }
        return target;
    }
}
