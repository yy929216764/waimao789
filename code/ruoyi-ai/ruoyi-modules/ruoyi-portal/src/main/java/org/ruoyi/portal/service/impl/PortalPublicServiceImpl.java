package org.ruoyi.portal.service.impl;

import cn.hutool.core.util.NumberUtil;
import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.common.json.utils.JsonUtils;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.common.redis.utils.RedisUtils;
import org.ruoyi.common.tenant.helper.TenantHelper;
import org.ruoyi.portal.mapper.PortalPublicQueryMapper;
import org.ruoyi.portal.service.IPortalPublicService;
import org.ruoyi.portal.vo.PortalPublicVo;
import org.ruoyi.system.service.ISysConfigService;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.function.Supplier;

/**
 * 门户公开只读服务实现（02-api-portal §3.1–§3.15）
 * <p>
 * 缓存键与 TTL 取自 docs/06 §6；数据量口径为种子级（站点 44 / 工具箱 128 / 智能体 26 / 资讯 12 / 课程 6），
 * 因此按「数据集缓存 + 服务层内存筛选分页」实现，写操作后由 WP-02 按同一批键主动失效。
 */
@RequiredArgsConstructor
@Service
public class PortalPublicServiceImpl implements IPortalPublicService {

    /** 固定文案：02 §1.3 / §3.3 / §3.7 / §3.9 / §3.12 / §3.14 */
    private static final String MSG_CATEGORY_CLOSED = "该场景分类暂未开放";
    private static final String MSG_ARTICLE_GONE = "该资讯已下架或不存在";
    private static final String MSG_COURSE_GONE = "该课程已下线或不存在";
    private static final String MSG_TOOL_GONE = "该工具不存在";
    private static final String MSG_AGENT_GONE = "该工具已下架或不存在";
    private static final int NOT_FOUND = 601;

    /** §3.1 热门关键词：固定 6 词（与原型种子一致，不读 sys_config） */
    private static final List<String> HOT_KEYWORDS =
        List.of("海外经销商", "报价", "关税", "哈萨克斯坦", "TikTok", "利润测算");

    private final PortalPublicQueryMapper queryMapper;
    private final ISysConfigService configService;

    // ------------------------------------------------------------------ §3.1

    @Override
    public PortalPublicVo.Home home(Long userId) {
        if (userId == null) {
            return cached("portal:home:aggregate", 300, () -> buildHome(null), PortalPublicVo.Home.class);
        }
        return cached("portal:recommend:user:" + userId, 600, () -> buildHome(userId), PortalPublicVo.Home.class);
    }

    private PortalPublicVo.Home buildHome(Long userId) {
        PortalPublicVo.Home home = new PortalPublicVo.Home();

        PortalPublicVo.Announcement announcement = new PortalPublicVo.Announcement();
        announcement.setEnabled(Boolean.parseBoolean(config("portal.announcement.enabled", "true")));
        announcement.setText(config("portal.announcement.text", ""));
        home.setAnnouncement(announcement);

        PortalPublicVo.NavTree tree = navTree();
        List<PortalPublicVo.ArticleCard> articles = articleList();

        PortalPublicVo.NewsPanel panel = new PortalPublicVo.NewsPanel();
        List<PortalPublicVo.ArticleCard> pool = new ArrayList<>(articles);
        panel.setTotal(pool.size());
        List<String> prefer = userId == null ? List.of() : safeList(() -> queryMapper.selectRecentCategoryCodes(userId));
        if (prefer.isEmpty()) {
            panel.setMode("featured");
            panel.setItems(pool.stream().filter(PortalPublicVo.ArticleCard::getTop).limit(6).toList());
            if (panel.getItems().isEmpty()) {
                panel.setItems(pool.stream().limit(6).toList());
            }
        } else {
            List<PortalPublicVo.ArticleCard> matched = pool.stream()
                .filter(a -> prefer.contains(a.getChannelCode()) || hasAny(a.getTags(), prefer)
                    || prefer.contains(a.getIndustry()))
                .toList();
            panel.setMode(matched.isEmpty() ? "featured" : "recommend");
            panel.setItems((matched.isEmpty() ? pool : matched).stream().limit(6).toList());
        }
        home.setNewsPanel(panel);

        List<PortalPublicVo.AgentCard> agents = agentList(null);
        home.setAgentTotal(agents.size());
        List<PortalPublicVo.AgentCard> homes = agents.stream()
            .filter(a -> Boolean.TRUE.equals(a.getHomeFlag()))
            .sorted(Comparator.comparingInt(a -> a.getHomeSort() == null ? Integer.MAX_VALUE : a.getHomeSort()))
            .limit(4)
            .collect(java.util.stream.Collectors.toCollection(ArrayList::new));
        if (homes.size() < 4) {
            List<String> picked = homes.stream().map(PortalPublicVo.AgentCard::getId).toList();
            agents.stream().filter(a -> !picked.contains(a.getId())).limit(4L - homes.size()).forEach(homes::add);
        }
        home.setAgents(homes);

        List<PortalPublicVo.SiteCard> sites = tree.getSites();
        home.setSiteTotal(sites.size());
        List<PortalPublicVo.SiteCard> hotSites = sites.stream()
            .filter(s -> Boolean.TRUE.equals(s.getHot())).limit(10)
            .collect(java.util.stream.Collectors.toCollection(ArrayList::new));
        if (hotSites.size() < 10) {
            List<String> pickedSites = hotSites.stream().map(PortalPublicVo.SiteCard::getId).toList();
            sites.stream().filter(s -> !pickedSites.contains(s.getId())).limit(10L - hotSites.size()).forEach(hotSites::add);
        }
        home.setSites(hotSites);

        List<PortalPublicVo.CourseCard> courses = courseList();
        home.setCourseTotal(courses.size());
        home.setCourses(courses.stream().limit(3).toList());
        home.setHotKeywords(HOT_KEYWORDS);
        return home;
    }

    // ------------------------------------------------------------------ §3.2 / §3.3 / §3.4

    @Override
    public List<PortalPublicVo.NavCategory> navCategories() {
        return navTree().getCategories();
    }

    @Override
    public PortalPublicVo.SiteListResult navSites(Long categoryId, String categoryCode, String q) {
        PortalPublicVo.NavTree tree = navTree();
        if (categoryId != null && tree.getCategories().stream().noneMatch(c -> String.valueOf(categoryId).equals(c.getId()))) {
            throw new ServiceException(MSG_CATEGORY_CLOSED, NOT_FOUND);
        }
        if (StringUtils.isNotBlank(categoryCode)
            && tree.getCategories().stream().noneMatch(c -> categoryCode.equalsIgnoreCase(c.getCategoryCode()))) {
            throw new ServiceException(MSG_CATEGORY_CLOSED, NOT_FOUND);
        }
        String kw = lower(q);
        List<PortalPublicVo.SiteCard> items = tree.getSites().stream()
            .filter(s -> categoryId == null || String.valueOf(categoryId).equals(s.getCategoryId()))
            .filter(s -> StringUtils.isBlank(categoryCode) || categoryCode.equalsIgnoreCase(s.getCategoryCode()))
            .filter(s -> kw == null || matches(kw, s.getSiteName(), s.getSummary(), StringUtils.join(s.getTags(), ' ')))
            .toList();
        PortalPublicVo.SiteListResult result = new PortalPublicVo.SiteListResult();
        result.setTotal(items.size());
        result.setItems(items);
        return result;
    }

    @Override
    public void navSiteVisit(Long siteId) {
        boolean known = navTree().getSites().stream().anyMatch(s -> String.valueOf(siteId).equals(s.getId()));
        if (!known) {
            throw new ServiceException(MSG_CATEGORY_CLOSED, NOT_FOUND);
        }
        queryMapper.incrSiteVisit(siteId);
        String key = "portal:counter:visit:site:" + siteId;
        RedisUtils.getClient().getMap(key).addAndGet("count", 1L);
        RedisUtils.expire(key, Duration.ofHours(24));
    }

    // ------------------------------------------------------------------ §3.5 / §3.6 / §3.7

    @Override
    public List<PortalPublicVo.NewsChannel> newsChannels() {
        return cachedList("portal:news:channels", 300, queryMapper::selectNewsChannels, PortalPublicVo.NewsChannel.class);
    }

    @Override
    public TableDataInfo<PortalPublicVo.ArticleCard> newsArticles(String channelCode, String q, int pageNum, int pageSize) {
        String ck = StringUtils.isBlank(channelCode) ? "all" : channelCode.trim().toLowerCase(Locale.ROOT);
        if (StringUtils.isBlank(q)) {
            String key = "portal:news:list:" + ck + ":" + pageNum;
            TableDataInfo<PortalPublicVo.ArticleCard> hit = cached(key, 300,
                () -> pageArticles(ck, null, pageNum, pageSize), TableDataInfo.class);
            return hit;
        }
        return pageArticles(ck, lower(q), pageNum, pageSize);
    }

    private TableDataInfo<PortalPublicVo.ArticleCard> pageArticles(String channelKey, String kw, int pageNum, int pageSize) {
        List<PortalPublicVo.ArticleCard> all = articleList().stream()
            .filter(a -> "all".equals(channelKey) || channelKey.equalsIgnoreCase(a.getChannelCode())
                || channelKey.equals(a.getChannelId()))
            .filter(a -> kw == null || matches(kw, a.getTitle(), a.getSummary(), StringUtils.join(a.getTags(), ' ')))
            .toList();
        return slice(all, pageNum, pageSize);
    }

    @Override
    public PortalPublicVo.ArticleDetail articleDetail(Long id) {
        PortalPublicVo.ArticleDetail detail = cached("portal:news:detail:" + id, 600,
            () -> queryMapper.selectArticleById(id), PortalPublicVo.ArticleDetail.class);
        if (detail == null) {
            throw new ServiceException(MSG_ARTICLE_GONE, NOT_FOUND);
        }
        detail.setTags(splitTags(detail.getTagsRaw()));
        List<PortalPublicVo.ArticleCard> related = articleList().stream()
            .filter(a -> Objects.equals(a.getChannelId(), detail.getChannelId()))
            .filter(a -> !Objects.equals(a.getId(), detail.getId()))
            .limit(3).toList();
        detail.setRelated(related);
        return detail;
    }

    // ------------------------------------------------------------------ §3.8 / §3.9

    @Override
    public TableDataInfo<PortalPublicVo.CourseCard> courses(String q, String level, int pageNum, int pageSize) {
        String kw = lower(q);
        List<PortalPublicVo.CourseCard> all = courseList().stream()
            .filter(c -> StringUtils.isBlank(level) || level.equalsIgnoreCase(c.getLevel()))
            .filter(c -> kw == null || matches(kw, c.getCourseName(), c.getSubTitle(), c.getLecturer(),
                c.getOrgName(), StringUtils.join(c.getTags(), ' ')))
            .toList();
        return slice(all, pageNum, pageSize);
    }

    @Override
    public PortalPublicVo.CourseDetail courseDetail(Long id) {
        PortalPublicVo.CourseDetail detail = cached("portal:course:detail:" + id, 600,
            () -> queryMapper.selectCourseById(id), PortalPublicVo.CourseDetail.class);
        if (detail == null) {
            throw new ServiceException(MSG_COURSE_GONE, NOT_FOUND);
        }
        detail.setTags(splitTags(detail.getTagsRaw()));
        String cid = String.valueOf(id);
        detail.setOutline(outlineMap().getOrDefault(cid, List.of()));
        List<PortalPublicVo.LessonVo> lessons = lessonMap().getOrDefault(cid, List.of());
        detail.setLessons(lessons);
        // DEF-RO-COURSE-01：出参 lessonCount 与同出参 lessons[] 同源，一律按真实有效课时行数
        detail.setLessonCount(lessons.size());
        List<PortalPublicVo.CourseCard> related = courseList().stream()
            .filter(c -> !Objects.equals(c.getId(), detail.getId()))
            .sorted(Comparator.comparingInt(c -> sameLevel(c.getLevel(), detail.getLevel()) ? 0 : 1))
            .limit(3).toList();
        detail.setRelated(related);
        return detail;
    }

    // ------------------------------------------------------------------ §3.10 / §3.11 / §3.12

    @Override
    public PortalPublicVo.ToolboxFacets toolboxFacets() {
        return cached("portal:toolbox:facets", 1800, () -> {
            List<PortalPublicVo.ToolboxRow> rows = toolboxRows();
            PortalPublicVo.ToolboxFacets facets = new PortalPublicVo.ToolboxFacets();
            facets.setTotal(rows.size());
            facets.setStages(facetItems(rows, "portal_tool_stage", PortalPublicVo.ToolboxRow::getStageCode));
            facets.setForms(facetItems(rows, "portal_tool_form", PortalPublicVo.ToolboxRow::getFormCode));
            facets.setPriorities(facetItems(rows, "portal_tool_priority", PortalPublicVo.ToolboxRow::getPriority));
            return facets;
        }, PortalPublicVo.ToolboxFacets.class);
    }

    @Override
    public TableDataInfo<PortalPublicVo.ToolboxCard> toolbox(String stage, String form, String priority, String q,
                                                             int pageNum, int pageSize) {
        String sk = StringUtils.isBlank(stage) ? "all" : stage.trim().toUpperCase(Locale.ROOT);
        String fk = StringUtils.isBlank(form) ? "all" : form.trim().toLowerCase(Locale.ROOT);
        List<PortalPublicVo.ToolboxCard> scoped = cachedList("portal:toolbox:list:" + sk + ":" + fk, 1800,
            () -> toolboxCards(sk, fk), PortalPublicVo.ToolboxCard.class);
        String kw = lower(q);
        List<PortalPublicVo.ToolboxCard> all = scoped.stream()
            .filter(c -> StringUtils.isBlank(priority) || priority.trim().toUpperCase(Locale.ROOT).equals(c.getPriority()))
            .filter(c -> kw == null || matches(kw, c.getItemCode(), c.getItemName(), c.getSummary(), c.getStageName()))
            .toList();
        return slice(all, pageNum, pageSize);
    }

    @Override
    public PortalPublicVo.ToolboxDetail toolboxDetail(String code) {
        String target = code == null ? "" : code.trim().toUpperCase(Locale.ROOT);
        PortalPublicVo.ToolboxRow row = toolboxRows().stream()
            .filter(r -> target.equals(r.getItemCode())).findFirst()
            .orElseThrow(() -> new ServiceException(MSG_TOOL_GONE, NOT_FOUND));
        PortalPublicVo.ToolboxCard card = toToolboxCard(row, stageNames(), formNames(), priorityNames());
        PortalPublicVo.ToolboxDetail detail = new PortalPublicVo.ToolboxDetail();
        copyToolbox(card, detail);
        detail.setSourceName(row.getSourceName());
        detail.setSourceUrl(row.getSourceUrl());
        detail.setUsage(parseUsage(row.getUsageDesc()));        if (row.getAgentId() != null) {
            agentList(null).stream().filter(a -> String.valueOf(row.getAgentId()).equals(a.getId())).findFirst()
                .ifPresent(a -> {
                    PortalPublicVo.AgentSuggestion sg = new PortalPublicVo.AgentSuggestion();
                    sg.setAgentId(a.getId());
                    sg.setSlug(a.getSlug());
                    sg.setAgentName(a.getAgentName());
                    detail.setAgentSuggestion(sg);
                });
        }
        return detail;
    }

    // ------------------------------------------------------------------ §3.13 / §3.14

    @Override
    public TableDataInfo<PortalPublicVo.AgentCard> agents(String categoryCode, String cost, String outputFormat,
                                                          String q, String sort, int pageNum, int pageSize) {
        String ck = StringUtils.isBlank(categoryCode) ? "all" : categoryCode.trim().toLowerCase(Locale.ROOT);
        List<PortalPublicVo.AgentCard> scoped = new ArrayList<>(agentList(ck));
        String kw = lower(q);
        List<PortalPublicVo.AgentCard> all = scoped.stream()
            .filter(a -> StringUtils.isBlank(outputFormat) || outputFormat.trim().equals(a.getOutputFormat()))
            .filter(a -> !"free".equalsIgnoreCase(cost) || Boolean.TRUE.equals(a.getIsFree()))
            .filter(a -> !"points".equalsIgnoreCase(cost) || !Boolean.TRUE.equals(a.getIsFree()))
            .filter(a -> kw == null || matches(kw, a.getAgentName(), a.getSubtitle(), a.getSummary(),
                StringUtils.join(a.getTags(), ' ')))
            .sorted(agentSort(sort))
            .toList();
        return slice(all, pageNum, pageSize);
    }

    @Override
    public PortalPublicVo.AgentDetail agentDetail(String slug) {
        PortalPublicVo.AgentDetail detail = cached("portal:agent:detail:" + slug, 300,
            () -> queryMapper.selectAgentBySlug(slug), PortalPublicVo.AgentDetail.class);
        if (detail == null) {
            throw new ServiceException(MSG_AGENT_GONE, NOT_FOUND);
        }
        detail.setTags(splitTags(detail.getTagsRaw()));
        detail.setHighlights(parseHighlights(detail.getHighlightsJson()));
        Map<Long, List<PortalPublicVo.FieldDef>> formMap = agentFormMap();
        List<PortalPublicVo.FieldDef> form = formMap.getOrDefault(Long.valueOf(detail.getId()), List.of());
        int maxInput = NumberUtil.parseInt(config("portal.invoke.maxInputLength", "4000"));
        form.forEach(f -> {
            if (f.getMaxValue() == null) {
                f.setMaxValue(maxInput);
            }
            if (f.getDefaultValue() == null) {
                f.setDefaultValue("");
            }
        });
        detail.setForm(form);
        detail.setInvokeHint(invokeHint(detail));
        return detail;
    }

    // ------------------------------------------------------------------ §3.15

    @Override
    public PortalPublicVo.SearchResult search(String q, String type) {
        String trimmed = q == null ? "" : q.trim();
        final String kwRaw = trimmed.length() > 50 ? trimmed.substring(0, 50) : trimmed;
        final String kw = lower(kwRaw);
        String t = StringUtils.isBlank(type) ? "all" : type.trim().toLowerCase(Locale.ROOT);
        String key = "portal:search:kw:" + Integer.toHexString(Objects.hash(kw, t));
        return cached(key, 120, () -> doSearch(kwRaw, kw, t), PortalPublicVo.SearchResult.class);
    }

    private PortalPublicVo.SearchResult doSearch(String raw, String kw, String type) {
        PortalPublicVo.SearchResult result = new PortalPublicVo.SearchResult();
        result.setQ(raw);
        Map<String, PortalPublicVo.SearchGroup> groups = new LinkedHashMap<>();
        boolean all = "all".equals(type);
        int total = 0;
        if (kw == null) {
            result.setTotal(0);
            result.setGroups(groups);
            return result;
        }
        if (all || "sites".equals(type)) {
            total += putGroup(groups, "sites", () -> navTree().getSites().stream()
                .filter(s -> matches(kw, s.getSiteName(), s.getSummary(), StringUtils.join(s.getTags(), ' ')))
                .toList(), 10);
        }
        if (all || "agents".equals(type)) {
            total += putGroup(groups, "agents", () -> agentList(null).stream()
                .filter(a -> matches(kw, a.getAgentName(), a.getSubtitle(), a.getSummary(), StringUtils.join(a.getTags(), ' ')))
                .toList(), 6);
        }
        if (all || "toolbox".equals(type)) {
            total += putGroup(groups, "toolbox", () -> toolboxCards("all", "all").stream()
                .filter(c -> matches(kw, c.getItemCode(), c.getItemName(), c.getSummary(), c.getStageName()))
                .toList(), 8);
        }
        if (all || "articles".equals(type)) {
            total += putGroup(groups, "articles", () -> articleList().stream()
                .filter(a -> matches(kw, a.getTitle(), a.getSummary(), StringUtils.join(a.getTags(), ' ')))
                .toList(), 6);
        }
        if (all || "courses".equals(type)) {
            total += putGroup(groups, "courses", () -> courseList().stream()
                .filter(c -> matches(kw, c.getCourseName(), c.getSubTitle(), c.getLecturer(), StringUtils.join(c.getTags(), ' ')))
                .toList(), 6);
        }
        result.setTotal(total);
        result.setGroups(groups);
        return result;
    }

    // ------------------------------------------------------------------ 数据集与工具

    private PortalPublicVo.NavTree navTree() {
        return cached("portal:nav:tree", 1800, () -> {
            PortalPublicVo.NavTree tree = new PortalPublicVo.NavTree();
            tree.setCategories(queryMapper.selectNavCategories());
            List<PortalPublicVo.SiteCard> sites = queryMapper.selectNavSites();
            sites.forEach(s -> s.setTags(splitTags(s.getTagsRaw())));
            tree.setSites(sites);
            return tree;
        }, PortalPublicVo.NavTree.class);
    }

    private List<PortalPublicVo.ArticleCard> articleList() {
        return cachedList("portal:news:data", 300, () -> {
            List<PortalPublicVo.ArticleCard> list = queryMapper.selectArticles();
            list.forEach(a -> a.setTags(splitTags(a.getTagsRaw())));
            return list;
        }, PortalPublicVo.ArticleCard.class);
    }

    private List<PortalPublicVo.CourseCard> courseList() {
        return cachedList("portal:course:list", 1800, () -> {
            List<PortalPublicVo.CourseCard> list = queryMapper.selectCourses();
            // DEF-RO-COURSE-01：卡片「N 节」按真实有效课时行数，不采信 portal_course.lesson_count 冗余列
            Map<String, List<PortalPublicVo.LessonVo>> lessons = lessonMap();
            list.forEach(c -> {
                c.setTags(splitTags(c.getTagsRaw()));
                c.setLessonCount(lessons.getOrDefault(c.getId(), List.of()).size());
            });
            return list;
        }, PortalPublicVo.CourseCard.class);
    }

    private Map<String, List<PortalPublicVo.Outline>> outlineMap() {
        Map<String, List<PortalPublicVo.Outline>> map = new LinkedHashMap<>();
        for (PortalPublicVo.OutlineRow row : cachedList("portal:course:outline:data", 1800,
            queryMapper::selectCourseOutlines, PortalPublicVo.OutlineRow.class)) {
            PortalPublicVo.Outline o = new PortalPublicVo.Outline();
            o.setSortOrder(row.getSortOrder());
            o.setSectionTitle(row.getSectionTitle());
            o.setContent(row.getContent());
            map.computeIfAbsent(String.valueOf(row.getCourseId()), k -> new ArrayList<>()).add(o);
        }
        return map;
    }

    /** §9.2 课时：按课程分组（仅 del_flag='0'，sort_order asc, id asc）；文档/视频课时仅回显对应内容字段 */
    private Map<String, List<PortalPublicVo.LessonVo>> lessonMap() {
        Map<String, List<PortalPublicVo.LessonVo>> map = new LinkedHashMap<>();
        for (PortalPublicVo.LessonRow row : cachedList("portal:course:lesson:data", 1800,
            queryMapper::selectCourseLessons, PortalPublicVo.LessonRow.class)) {
            PortalPublicVo.LessonVo vo = new PortalPublicVo.LessonVo();
            vo.setId(String.valueOf(row.getId()));
            vo.setLessonTitle(row.getLessonTitle());
            vo.setContentType(row.getContentType());
            if ("1".equals(row.getContentType())) {
                vo.setContentMd(null);
                vo.setVideoUrl(row.getVideoUrl());
            } else {
                vo.setContentMd(row.getContentMd());
                vo.setVideoUrl(null);
            }
            vo.setCover(row.getCover());
            vo.setDurationSeconds(row.getDurationSeconds());
            vo.setSortOrder(row.getSortOrder());
            map.computeIfAbsent(String.valueOf(row.getCourseId()), k -> new ArrayList<>()).add(vo);
        }
        return map;
    }

    private List<PortalPublicVo.ToolboxRow> toolboxRows() {
        return cachedList("portal:toolbox:data", 1800, queryMapper::selectToolboxItems, PortalPublicVo.ToolboxRow.class);
    }

    private List<PortalPublicVo.ToolboxCard> toolboxCards(String stageKey, String formKey) {
        Map<String, String> stages = stageNames();
        Map<String, String> forms = formNames();
        Map<String, String> priorities = priorityNames();
        return toolboxRows().stream()
            .filter(r -> "all".equals(stageKey) || stageKey.equals(r.getStageCode()))
            .filter(r -> "all".equals(formKey) || formKey.equals(r.getFormCode()))
            .map(r -> toToolboxCard(r, stages, forms, priorities))
            .toList();
    }

    private PortalPublicVo.ToolboxCard toToolboxCard(PortalPublicVo.ToolboxRow r, Map<String, String> stages,
                                                    Map<String, String> forms, Map<String, String> priorities) {
        PortalPublicVo.ToolboxCard c = new PortalPublicVo.ToolboxCard();
        c.setId(String.valueOf(r.getId()));
        c.setItemCode(r.getItemCode());
        c.setItemName(r.getItemName());
        c.setStageCode(r.getStageCode());
        c.setStageName(stages.getOrDefault(r.getStageCode(), r.getStageCode()));
        c.setFormCode(r.getFormCode());
        c.setFormName(forms.getOrDefault(r.getFormCode(), r.getFormCode()));
        c.setPriority(r.getPriority());
        c.setPriorityName(priorities.getOrDefault(r.getPriority(), r.getPriority()));
        c.setSummary(r.getSummary());
        c.setOnlineFlag(Boolean.TRUE.equals(r.getOnlineFlag()));
        c.setIsP0("P0".equals(r.getPriority()));
        return c;
    }

    private void copyToolbox(PortalPublicVo.ToolboxCard from, PortalPublicVo.ToolboxCard to) {
        to.setId(from.getId());
        to.setItemCode(from.getItemCode());
        to.setItemName(from.getItemName());
        to.setStageCode(from.getStageCode());
        to.setStageName(from.getStageName());
        to.setFormCode(from.getFormCode());
        to.setFormName(from.getFormName());
        to.setPriority(from.getPriority());
        to.setPriorityName(from.getPriorityName());
        to.setSummary(from.getSummary());
        to.setOnlineFlag(from.getOnlineFlag());
        to.setIsP0(from.getIsP0());
    }

    private List<PortalPublicVo.AgentCard> agentList(String categoryKey) {
        String ck = categoryKey == null ? "all" : categoryKey;
        return cachedList("portal:agent:list:" + ck, 600, () -> {
            List<PortalPublicVo.AgentCard> all = queryMapper.selectAgents();
            all.forEach(a -> a.setTags(splitTags(a.getTagsRaw())));
            return "all".equals(ck) ? all
                : all.stream().filter(a -> ck.equalsIgnoreCase(a.getCategoryCode())).toList();
        }, PortalPublicVo.AgentCard.class);
    }

    private Map<Long, List<PortalPublicVo.FieldDef>> agentFormMap() {
        Map<Long, List<PortalPublicVo.FieldDef>> map = new LinkedHashMap<>();
        for (PortalPublicVo.FieldRow row : cachedList("portal:agent:field:data", 300,
            queryMapper::selectAgentFields, PortalPublicVo.FieldRow.class)) {
            PortalPublicVo.FieldDef f = new PortalPublicVo.FieldDef();
            f.setFieldKey(row.getFieldKey());
            f.setFieldLabel(row.getFieldLabel());
            f.setFieldType(row.getFieldType());
            f.setRequired("1".equals(row.getRequired()));
            f.setPlaceholder(row.getPlaceholder());
            f.setDefaultValue(row.getDefaultValue());
            f.setMinValue(row.getMinValue());
            f.setMaxValue(row.getMaxValue());
            f.setSortOrder(row.getSortOrder());
            f.setOptions(parseOptions(row.getOptionsJson()));
            map.computeIfAbsent(row.getAgentId(), k -> new ArrayList<>()).add(f);
        }
        return map;
    }

    private List<PortalPublicVo.FacetItem> facetItems(List<PortalPublicVo.ToolboxRow> rows, String dictType,
                                                      java.util.function.Function<PortalPublicVo.ToolboxRow, String> getter) {
        Map<String, Long> counts = new LinkedHashMap<>();
        rows.forEach(r -> counts.merge(getter.apply(r), 1L, Long::sum));
        List<PortalPublicVo.FacetItem> items = new ArrayList<>();
        for (PortalPublicVo.DictItem d : dictItems(dictType)) {
            PortalPublicVo.FacetItem it = new PortalPublicVo.FacetItem();
            it.setCode(d.getCode());
            it.setName(d.getName());
            it.setCount(counts.getOrDefault(d.getCode(), 0L).intValue());
            items.add(it);
        }
        return items;
    }

    private List<PortalPublicVo.DictItem> dictItems(String dictType) {
        return cachedList("portal:dict:" + dictType, 1800,
            () -> queryMapper.selectDictItems(dictType), PortalPublicVo.DictItem.class);
    }

    private Map<String, String> stageNames() {
        return labelMap("portal_tool_stage");
    }

    private Map<String, String> formNames() {
        return labelMap("portal_tool_form");
    }

    private Map<String, String> priorityNames() {
        return labelMap("portal_tool_priority");
    }

    private Map<String, String> labelMap(String dictType) {
        Map<String, String> map = new LinkedHashMap<>();
        dictItems(dictType).forEach(d -> map.put(d.getCode(), d.getName()));
        return map;
    }

    private PortalPublicVo.ToolUsage parseUsage(String json) {
        PortalPublicVo.ToolUsage usage = new PortalPublicVo.ToolUsage();
        if (StringUtils.isBlank(json)) {
            return usage;
        }
        try {
            Map<String, Object> raw = JsonUtils.parseObject(json, Map.class);
            if (raw != null) {
                usage.setRole(str(raw.get("role")));
                usage.setInput(str(raw.get("input")));
                usage.setOutput(str(raw.get("output")));
                usage.setCheck(str(raw.get("check")));
            }
        } catch (Exception ignored) {
            // usage_desc 非 JSON 时四要素保持空串（§3.12）
        }
        return usage;
    }

    private List<String> parseHighlights(String json) {
        if (StringUtils.isBlank(json)) {
            return List.of();
        }
        try {
            List<String> list = JsonUtils.parseArray(json, String.class);
            return list == null ? List.of() : list;
        } catch (Exception ignored) {
            return splitTags(json);
        }
    }

    private List<PortalPublicVo.FieldOption> parseOptions(String json) {
        if (StringUtils.isBlank(json)) {
            return List.of();
        }
        try {
            List<PortalPublicVo.FieldOption> options = JsonUtils.parseArray(json, PortalPublicVo.FieldOption.class);
            return options == null ? List.of() : options;
        } catch (Exception ignored) {
            List<String> plain = JsonUtils.parseArray(json, String.class);
            if (plain == null) {
                return List.of();
            }
            return plain.stream().map(v -> {
                PortalPublicVo.FieldOption o = new PortalPublicVo.FieldOption();
                o.setLabel(v);
                o.setValue(v);
                return o;
            }).toList();
        }
    }

    private String invokeHint(PortalPublicVo.AgentCard a) {
        int points = a.getPointsPerCall() == null ? 0 : a.getPointsPerCall();
        int quota = a.getQuotaCount() == null ? 0 : a.getQuotaCount();
        StringBuilder sb = new StringBuilder();
        sb.append(points > 0 ? "本次 " + points + " 积分" : "本次免费");
        if ("0".equals(a.getQuotaType()) && quota > 0) {
            sb.append(" · 每日免费 ").append(quota).append(" 次");
        } else if ("1".equals(a.getQuotaType()) && quota > 0) {
            sb.append(" · 首单免费 ").append(quota).append(" 次");
        } else if ("2".equals(a.getQuotaType())) {
            sb.append(" · 免费额度不限次");
        }
        return sb.toString();
    }

    private Comparator<PortalPublicVo.AgentCard> agentSort(String sort) {
        if ("rating".equalsIgnoreCase(sort)) {
            return Comparator.comparingDouble((PortalPublicVo.AgentCard a) ->
                a.getRating() == null ? 0D : a.getRating()).reversed();
        }
        if ("priceAsc".equalsIgnoreCase(sort)) {
            return Comparator.comparingInt(a -> a.getPointsPerCall() == null ? 0 : a.getPointsPerCall());
        }
        return Comparator.comparingInt(a -> a.getHeatScore() == null ? 0 : -a.getHeatScore());
    }

    private int putGroup(Map<String, PortalPublicVo.SearchGroup> groups, String key,
                         Supplier<List<?>> full, int cap) {
        PortalPublicVo.SearchGroup group = new PortalPublicVo.SearchGroup();
        try {
            List<?> all = full.get();
            group.setTotal(all.size());
            group.setItems(all.size() > cap ? all.subList(0, cap) : all);
            group.setFailed(false);
            groups.put(key, group);
            return all.size();
        } catch (Exception e) {
            group.setTotal(0);
            group.setItems(List.of());
            group.setFailed(true);
            groups.put(key, group);
            return 0;
        }
    }

    private <T> TableDataInfo<T> slice(List<T> all, int pageNum, int pageSize) {
        int page = Math.max(pageNum, 1);
        int size = Math.min(Math.max(pageSize, 1), 100);
        int from = Math.min((page - 1) * size, all.size());
        int to = Math.min(from + size, all.size());
        TableDataInfo<T> data = TableDataInfo.build(new ArrayList<>(all.subList(from, to)));
        data.setTotal(all.size());
        data.setCode(200);
        data.setMsg("查询成功");
        return data;
    }

    private List<String> splitTags(String raw) {
        if (StringUtils.isBlank(raw)) {
            return List.of();
        }
        List<String> out = new ArrayList<>();
        for (String part : raw.split(",")) {
            String v = part.trim();
            if (!v.isEmpty() && !out.contains(v)) {
                out.add(v);
            }
        }
        return out;
    }

    private boolean hasAny(List<String> tags, List<String> codes) {
        return tags != null && tags.stream().anyMatch(codes::contains);
    }

    private boolean sameLevel(String a, String b) {
        return Objects.equals(a, b);
    }

    private String lower(String q) {
        if (q == null) {
            return null;
        }
        String t = q.trim().toLowerCase(Locale.ROOT);
        return t.isEmpty() ? null : t;
    }

    private boolean matches(String kw, String... fields) {
        for (String f : fields) {
            if (f != null && f.toLowerCase(Locale.ROOT).contains(kw)) {
                return true;
            }
        }
        return false;
    }

    private String str(Object o) {
        return o == null ? "" : String.valueOf(o);
    }

    private String config(String key, String fallback) {
        String v = configService.selectConfigByKey(key);
        return StringUtils.isBlank(v) ? fallback : v;
    }

    private <T> List<T> safeList(Supplier<List<T>> loader) {
        try {
            List<T> v = loader.get();
            return v == null ? List.of() : v;
        } catch (Exception e) {
            return List.of();
        }
    }

    private <T> T cached(String key, long ttl, Supplier<T> loader, Class<T> clazz) {
        String hit = TenantHelper.ignore(() -> RedisUtils.getCacheObject(key));
        if (StringUtils.isNotBlank(hit)) {
            return JsonUtils.parseObject(hit, clazz);
        }
        T value = loader.get();
        if (value != null) {
            TenantHelper.ignore(() -> RedisUtils.setCacheObject(key, JsonUtils.toJsonString(value), Duration.ofSeconds(ttl)));
        }
        return value;
    }

    private <T> List<T> cachedList(String key, long ttl, Supplier<List<T>> loader, Class<T> clazz) {
        String hit = TenantHelper.ignore(() -> RedisUtils.getCacheObject(key));
        if (StringUtils.isNotBlank(hit)) {
            List<T> list = JsonUtils.parseArray(hit, clazz);
            if (list != null) {
                return list;
            }
        }
        List<T> value = loader.get() == null ? List.of() : loader.get();
        TenantHelper.ignore(() -> RedisUtils.setCacheObject(key, JsonUtils.toJsonString(value), Duration.ofSeconds(ttl)));
        return value;
    }
}
