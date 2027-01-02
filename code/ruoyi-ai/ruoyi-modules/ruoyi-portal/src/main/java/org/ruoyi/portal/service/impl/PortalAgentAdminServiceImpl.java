package org.ruoyi.portal.service.impl;

import com.baomidou.mybatisplus.core.conditions.update.UpdateWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import org.ruoyi.chat.domain.Agent;
import org.ruoyi.chat.mapper.AgentMapper;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.service.support.PortalJson;
import org.ruoyi.common.mybatis.core.page.PageQuery;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.domain.PortalAgentExt;
import org.ruoyi.portal.domain.PortalAgentField;
import org.ruoyi.portal.domain.PortalNavCategory;
import org.ruoyi.portal.mapper.PortalAdminQueryMapper;
import org.ruoyi.portal.mapper.PortalAgentExtMapper;
import org.ruoyi.portal.mapper.PortalAgentFieldMapper;
import org.ruoyi.portal.mapper.PortalNavCategoryMapper;
import org.ruoyi.portal.service.IPortalAgentAdminService;
import org.ruoyi.portal.service.support.PortalAdminSupport;
import org.ruoyi.portal.service.support.PortalCacheEvictor;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.ruoyi.portal.vo.PortalPublicVo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * 门户后台 · AI 工具管理实现（03-api-admin §5 组合保存 + §7 智能体删除守卫）
 * <p>
 * 三表落库：agent_info（基线，无 del_flag）、portal_agent_ext（门户三态与计费额度）、
 * portal_agent_field（输入字段，整体覆盖）。删除口径 = ext.del_flag='2' + agent_info.status='1'。
 */
@Service
@RequiredArgsConstructor
public class PortalAgentAdminServiceImpl implements IPortalAgentAdminService {

    private static final Pattern SLUG_PATTERN = Pattern.compile("^[a-z0-9][a-z0-9-]{1,79}$");
    private static final Pattern FIELD_KEY_PATTERN = Pattern.compile("^[a-zA-Z][a-zA-Z0-9_]{0,39}$");
    private static final Pattern PLATFORM_APP_CODE_PATTERN =
        Pattern.compile(PortalConstants.PLATFORM_APP_CODE_PATTERN);

    private final AgentMapper agentMapper;
    private final PortalAgentExtMapper extMapper;
    private final PortalAgentFieldMapper fieldMapper;
    private final PortalNavCategoryMapper categoryMapper;
    private final PortalAdminQueryMapper queryMapper;
    private final PortalCacheEvictor cacheEvictor;

    @Override
    public TableDataInfo<PortalAdminVo.AgentRow> list(String agentName, String categoryCode, String providerCode,
                                                     String publishStatus, String accessMode, PageQuery pageQuery) {
        Page<PortalAdminVo.AgentRow> page = pageQuery.build();
        List<PortalAdminVo.AgentRow> rows = queryMapper.selectAgentList(page,
            StringUtils.trimToNull(agentName), StringUtils.trimToNull(categoryCode),
            StringUtils.trimToNull(providerCode), StringUtils.trimToNull(publishStatus),
            StringUtils.trimToNull(accessMode));
        Map<Long, Integer> invocations = PortalAdminSupport.countMap(queryMapper.selectInvocationCountByAgent());
        for (PortalAdminVo.AgentRow row : rows) {
            row.setMcpToolIds(readIdList(row.getMcpToolIdsRaw()));
            row.setInvocationCount(PortalAdminSupport.countOf(invocations, Long.valueOf(row.getId())));
        }
        TableDataInfo<PortalAdminVo.AgentRow> result = TableDataInfo.build(rows);
        result.setTotal(page.getTotal());
        return result;
    }

    @Override
    public PortalAdminVo.AgentDetail detail(Long id) {
        PortalAdminVo.AgentDetail detail = id == null ? null : queryMapper.selectAgentDetail(id);
        if (detail == null) {
            throw new ServiceException("智能体不存在或已删除");
        }
        detail.setMcpToolIds(readIdList(detail.getMcpToolIdsRaw()));
        detail.setHighlights(readStringList(detail.getHighlightsRaw()));
        detail.setTags(PortalAdminSupport.splitTags(detail.getTagsRaw()));
        detail.setFields(readFields(id));
        Map<Long, Integer> invocations = PortalAdminSupport.countMap(queryMapper.selectInvocationCountByAgent());
        detail.setInvocationCount(PortalAdminSupport.countOf(invocations, id));
        return detail;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long save(PortalAdminBo.AgentSave bo) {
        String accessMode = resolveAccessMode(bo.getAccessMode());
        int timeoutSeconds = resolveTimeoutSeconds(bo.getTimeoutSeconds());
        String platformAppCode = StringUtils.trimToNull(bo.getPlatformAppCode());
        boolean modeB = PortalConstants.ACCESS_MODE_B.equals(accessMode);
        if (modeB) {
            if (platformAppCode == null) {
                throw new ServiceException(PortalConstants.MSG_PLATFORM_APP_CODE_REQUIRED);
            }
            if (!PLATFORM_APP_CODE_PATTERN.matcher(platformAppCode).matches()) {
                throw new ServiceException(PortalConstants.MSG_PLATFORM_APP_CODE_INVALID);
            }
            requireQianwenEnabled(bo.getProviderCode());
        }
        String slug = StringUtils.trim(bo.getSlug());
        if (StringUtils.isBlank(slug) || !SLUG_PATTERN.matcher(slug).matches()) {
            throw new ServiceException("平台调用编码格式不正确");
        }
        requireSlugUnique(slug, bo.getId());
        requireCategoryEnabled(bo.getCategoryCode());
        requireBilling(bo);
        requirePublishStatus(bo.getPublishStatus());

        Agent agent;
        if (modeB) {
            agent = saveModeBAgent(bo);
        } else {
            PortalAdminVo.ModelRef model = requireModel(bo.getModelId());
            String providerCode = StringUtils.trim(bo.getProviderCode());
            if (StringUtils.isNotBlank(providerCode) && !providerCode.equals(model.getProviderCode())) {
                throw new ServiceException("所选模型与供应商不匹配");
            }
            PortalAdminVo.ProviderRef provider = queryMapper.selectProviderRef(null, model.getProviderCode());
            if (provider == null || !"0".equals(provider.getStatus())) {
                throw new ServiceException("所选供应商已停用，无法绑定");
            }
            List<String> toolIds = normalizeToolIds(bo.getMcpToolIds());
            requireToolsEnabled(toolIds);
            if (bo.getId() == null) {
                agent = new Agent();
                agent.setStatus("0");
                applyAgentColumns(agent, bo, toolIds, model);
                agentMapper.insert(agent);
            } else {
                agent = agentMapper.selectById(bo.getId());
                if (agent == null) {
                    throw new ServiceException("智能体不存在或已删除");
                }
                if ("0".equals(StringUtils.trim(bo.getPublishStatus()))) {
                    requirePublishable(agent);
                }
                UpdateWrapper<Agent> update = Wrappers.<Agent>update()
                    .eq("id", agent.getId())
                    .set("agent_name", StringUtils.trim(bo.getAgentName()))
                    .set("agent_describe", PortalAdminSupport.trimToNull(bo.getDescription()))
                    .set("agent_show", PortalAdminSupport.trimToNull(bo.getIcon()))
                    .set("model_id", bo.getModelId())
                    .set("enable_thinking", PortalAdminSupport.flagOf(bo.getEnableThinking()))
                    .set("system_prompt", PortalAdminSupport.trimToNull(bo.getSystemPrompt()))
                    .set("mcp_tool_ids", PortalJson.toJson(toLongList(toolIds)))
                    .set("remark", PortalAdminSupport.trimToNull(bo.getRemark()));
                agentMapper.update(null, update);
            }
        }

        PortalAgentExt ext = upsertExt(agent.getId(), slug, bo, accessMode, timeoutSeconds, platformAppCode);
        // 仅在显式提交 fields 时整体覆盖字段；缺省（null）保留既有 portal_agent_field 行（DEF-RO-AGENTSAVE-FIELDSWIPE-01）
        if (bo.getFields() != null) {
            overwriteFields(agent.getId(), ext.getId(), bo.getFields());
        }
        cacheEvictor.agent();
        return agent.getId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void changePublishStatus(PortalAdminBo.AgentPublish bo) {
        PortalAgentExt ext = requireExt(bo.getId());
        String status = StringUtils.trim(bo.getPublishStatus());
        if (!List.of("0", "1", "2").contains(status)) {
            throw new ServiceException("发布状态不合法");
        }
        if ("0".equals(status)) {
            requirePublishable(agentMapper.selectById(ext.getAgentId()));
        }
        extMapper.update(null, Wrappers.<PortalAgentExt>update()
            .eq("id", ext.getId())
            .set("publish_status", status));
        cacheEvictor.agent();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void changeHome(PortalAdminBo.AgentHome bo) {
        PortalAgentExt ext = requireExt(bo.getId());
        extMapper.update(null, Wrappers.<PortalAgentExt>update()
            .eq("id", ext.getId())
            .set("home_flag", PortalAdminSupport.flagOf(bo.getHomeFlag()))
            .set("home_sort", PortalAdminSupport.defaultInt(bo.getHomeSort(), 0)));
        cacheEvictor.agent();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void remove(List<Long> ids) {
        Map<Long, Integer> invocations = PortalAdminSupport.countMap(queryMapper.selectInvocationCountByAgent());
        for (Long id : ids) {
            PortalAgentExt ext = extMapper.selectOne(Wrappers.<PortalAgentExt>lambdaQuery()
                .eq(PortalAgentExt::getAgentId, id)
                .last("limit 1"));
            if (ext == null) {
                // ADM-06：门户域无该智能体时不得静默返回「操作成功」——与 detail/changeHome/
                // changePublishStatus 同一 requireExt 口径，避免调用方以为已删除而库里其实没动。
                throw new ServiceException("智能体不存在或已删除");
            }
            int count = PortalAdminSupport.countOf(invocations, id);
            if (count > 0) {
                throw new ServiceException("该智能体已有 " + count + " 条调用记录，不可删除，请改为下架");
            }
            extMapper.purgeDeleted(ext.getSlug(), id);
            extMapper.deleteById(ext.getId());
            // agent_info 无 del_flag：停用即门户删除态
            agentMapper.update(null, Wrappers.<Agent>update()
                .eq("id", id)
                .set("status", "1"));
            fieldMapper.purgeDeletedByAgent(id);
            fieldMapper.delete(Wrappers.<PortalAgentField>lambdaQuery().eq(PortalAgentField::getAgentId, id));
        }
        cacheEvictor.agent();
    }

    @Override
    public List<PortalPublicVo.FieldDef> fields(Long id) {
        requireExt(id);
        return readFields(id);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void saveFields(Long id, List<PortalPublicVo.FieldDef> fields) {
        PortalAgentExt ext = requireExt(id);
        overwriteFields(id, ext.getId(), fields);
        cacheEvictor.agent();
    }

    // ------------------------------------------------------------ 接入模式（03 §13.6）

    private String resolveAccessMode(String raw) {
        if (StringUtils.isBlank(raw)) {
            return PortalConstants.ACCESS_MODE_A;
        }
        String value = raw.trim();
        if (!PortalConstants.ACCESS_MODE_A.equals(value) && !PortalConstants.ACCESS_MODE_B.equals(value)) {
            throw new ServiceException(PortalConstants.MSG_ACCESS_MODE_INVALID);
        }
        return value;
    }

    private int resolveTimeoutSeconds(Integer value) {
        if (value == null) {
            return PortalConstants.AGENT_TIMEOUT_DEFAULT_SECONDS;
        }
        if (value < PortalConstants.AGENT_TIMEOUT_MIN_SECONDS || value > PortalConstants.AGENT_TIMEOUT_MAX_SECONDS) {
            throw new ServiceException(PortalConstants.MSG_TIMEOUT_OUT_OF_RANGE);
        }
        return value;
    }

    /** B 模式供应商判定：providerCode 必须为 qianwen 且供应商启用 */
    private void requireQianwenEnabled(String providerCode) {
        if (!PortalConstants.PROVIDER_QIANWEN.equals(StringUtils.trim(providerCode))) {
            throw new ServiceException(PortalConstants.MSG_B_MODE_PROVIDER_INVALID);
        }
        PortalAdminVo.ProviderRef provider = queryMapper.selectProviderRef(null, PortalConstants.PROVIDER_QIANWEN);
        if (provider == null || !"0".equals(provider.getStatus())) {
            throw new ServiceException(PortalConstants.MSG_B_MODE_PROVIDER_INVALID);
        }
    }

    /**
     * B 模式写入 agent_info：model_id / system_prompt / mcp_tool_ids / enable_thinking
     * 忽略提交值、保留库中原值（新增行为列 NOT NULL 取提交模型或默认启用对话模型占位）。
     */
    private Agent saveModeBAgent(PortalAdminBo.AgentSave bo) {
        if (bo.getId() == null) {
            Long bindModelId = bo.getModelId() != null ? bo.getModelId() : queryMapper.selectBindableChatModelId();
            if (bindModelId == null) {
                throw new ServiceException("请选择对话模型");
            }
            Agent agent = new Agent();
            agent.setAgentName(StringUtils.trim(bo.getAgentName()));
            agent.setAgentDescribe(PortalAdminSupport.trimToNull(bo.getDescription()));
            agent.setAgentShow(PortalAdminSupport.trimToNull(bo.getIcon()));
            agent.setModelId(bindModelId);
            agent.setEnableThinking("0");
            agent.setSystemPrompt(null);
            agent.setMcpToolIds("[]");
            agent.setSkillNames("[]");
            agent.setKnowledgeIds("[]");
            agent.setStatus("0");
            agent.setRemark(PortalAdminSupport.trimToNull(bo.getRemark()));
            agentMapper.insert(agent);
            return agent;
        }
        Agent agent = agentMapper.selectById(bo.getId());
        if (agent == null) {
            throw new ServiceException("智能体不存在或已删除");
        }
        if ("0".equals(StringUtils.trim(bo.getPublishStatus()))) {
            requirePublishable(agent);
        }
        UpdateWrapper<Agent> update = Wrappers.<Agent>update()
            .eq("id", agent.getId())
            .set("agent_name", StringUtils.trim(bo.getAgentName()))
            .set("agent_describe", PortalAdminSupport.trimToNull(bo.getDescription()))
            .set("agent_show", PortalAdminSupport.trimToNull(bo.getIcon()))
            .set("remark", PortalAdminSupport.trimToNull(bo.getRemark()));
        agentMapper.update(null, update);
        return agent;
    }

    // ------------------------------------------------------------ 校验

    private void requireSlugUnique(String slug, Long excludeId) {
        boolean exists = extMapper.exists(Wrappers.<PortalAgentExt>lambdaQuery()
            .eq(PortalAgentExt::getSlug, slug)
            .ne(excludeId != null, PortalAgentExt::getAgentId, excludeId));
        if (exists) {
            throw new ServiceException("平台调用编码已存在");
        }
    }

    private void requireCategoryEnabled(String categoryCode) {
        if (StringUtils.isBlank(categoryCode)) {
            throw new ServiceException("分类不存在或已停用");
        }
        String code = categoryCode.trim();
        if (!PortalAdminSupport.NAV_CATEGORY_CODES.contains(code)) {
            throw new ServiceException("分类不存在或已停用");
        }
        PortalNavCategory category = categoryMapper.selectOne(Wrappers.<PortalNavCategory>lambdaQuery()
            .eq(PortalNavCategory::getCategoryCode, code)
            .last("limit 1"));
        if (category == null || !"0".equals(category.getStatus())) {
            throw new ServiceException("分类不存在或已停用");
        }
    }

    private void requireBilling(PortalAdminBo.AgentSave bo) {
        String outputFormat = PortalAdminSupport.optionalIn(bo.getOutputFormat(), "0", "0", "1");
        if (!List.of("0", "1").contains(outputFormat)) {
            throw new ServiceException("计费参数不合法");
        }
        int points = PortalAdminSupport.defaultInt(bo.getPointsPerCall(), 0);
        if (points < 0 || points > 9999) {
            throw new ServiceException("计费参数不合法");
        }
        String quotaType = PortalAdminSupport.optionalIn(bo.getQuotaType(), "0", "0", "1", "2");
        int quotaCount = PortalAdminSupport.defaultInt(bo.getQuotaCount(), 0);
        if (quotaCount < 0 || quotaCount > 100000) {
            throw new ServiceException("计费参数不合法");
        }
    }

    private void requirePublishStatus(String publishStatus) {
        if (StringUtils.isNotBlank(publishStatus) && !List.of("0", "1", "2").contains(publishStatus)) {
            throw new ServiceException("发布状态不合法");
        }
    }

    /**
     * 发布守卫（03 §5 PUT /publishStatus）：上架仅以 {@code agent_info.status='0'} 为准，
     * 不参考 {@code portal_agent_ext.publish_status} 当前值（同态提交幂等放行）。
     */
    private void requirePublishable(Agent agent) {
        if (agent == null || !"0".equals(agent.getStatus())) {
            throw new ServiceException("智能体已停用，无法上架");
        }
    }

    private PortalAdminVo.ModelRef requireModel(Long modelId) {
        if (modelId == null) {
            throw new ServiceException("请选择对话模型");
        }
        PortalAdminVo.ModelRef model = queryMapper.selectModelRefs(List.of(modelId)).stream().findFirst().orElse(null);
        if (model == null) {
            throw new ServiceException("所选模型不存在");
        }
        if (!"chat".equals(model.getCategory())) {
            throw new ServiceException("仅支持绑定对话类模型");
        }
        if (!"0".equals(model.getStatus())) {
            throw new ServiceException("所选模型已停用");
        }
        return model;
    }

    private void requireToolsEnabled(List<String> toolIds) {
        if (toolIds.isEmpty()) {
            return;
        }
        List<Long> numeric = toLongList(toolIds);
        Map<Long, PortalAdminVo.ToolRef> refs = new java.util.HashMap<>();
        for (PortalAdminVo.ToolRef ref : queryMapper.selectToolRefs(numeric)) {
            refs.put(ref.getId(), ref);
        }
        for (Long id : numeric) {
            PortalAdminVo.ToolRef ref = refs.get(id);
            if (ref == null || !"ENABLED".equals(ref.getStatus())) {
                throw new ServiceException("所选 MCP 工具不存在或已停用");
            }
        }
    }

    private List<String> normalizeToolIds(List<String> raw) {
        if (raw == null || raw.isEmpty()) {
            return List.of();
        }
        Set<String> set = new LinkedHashSet<>();
        for (String item : raw) {
            String value = StringUtils.trim(item);
            if (StringUtils.isBlank(value)) {
                continue;
            }
            if (!value.chars().allMatch(Character::isDigit)) {
                throw new ServiceException("所选 MCP 工具不存在或已停用");
            }
            set.add(value);
        }
        return new ArrayList<>(set);
    }

    // ------------------------------------------------------------ 落库

    private void applyAgentColumns(Agent agent, PortalAdminBo.AgentSave bo, List<String> toolIds,
                                   PortalAdminVo.ModelRef model) {
        agent.setAgentName(StringUtils.trim(bo.getAgentName()));
        agent.setAgentDescribe(PortalAdminSupport.trimToNull(bo.getDescription()));
        agent.setAgentShow(PortalAdminSupport.trimToNull(bo.getIcon()));
        agent.setModelId(model.getId());
        agent.setEnableThinking(PortalAdminSupport.flagOf(bo.getEnableThinking()));
        agent.setSystemPrompt(PortalAdminSupport.trimToNull(bo.getSystemPrompt()));
        agent.setMcpToolIds(PortalJson.toJson(toLongList(toolIds)));
        agent.setSkillNames("[]");
        agent.setKnowledgeIds("[]");
        agent.setStatus("0");
        agent.setRemark(PortalAdminSupport.trimToNull(bo.getRemark()));
    }

    private PortalAgentExt upsertExt(Long agentId, String slug, PortalAdminBo.AgentSave bo,
                                     String accessMode, int timeoutSeconds, String platformAppCode) {
        PortalAgentExt ext = extMapper.selectOne(Wrappers.<PortalAgentExt>lambdaQuery()
            .eq(PortalAgentExt::getAgentId, agentId)
            .last("limit 1"));
        boolean insert = ext == null;
        if (insert) {
            ext = new PortalAgentExt();
            ext.setAgentId(agentId);
        }
        ext.setSlug(slug);
        ext.setCategoryCode(StringUtils.trim(bo.getCategoryCode()));
        ext.setIcon(PortalAdminSupport.trimToNull(bo.getIcon()));
        ext.setSummary(PortalAdminSupport.trimToNull(bo.getSummary()));
        ext.setSubtitle(PortalAdminSupport.trimToNull(bo.getSubtitle()));
        ext.setHighlightsJson(writeStringList(bo.getHighlights()));
        ext.setTags(PortalAdminSupport.joinTags(bo.getTags()));
        ext.setOutputFormat(PortalAdminSupport.optionalIn(bo.getOutputFormat(), insert ? "0" : ext.getOutputFormat(), "0", "1"));
        ext.setPointsPerCall(PortalAdminSupport.defaultInt(bo.getPointsPerCall(), 0));
        ext.setQuotaType(PortalAdminSupport.optionalIn(bo.getQuotaType(), insert ? "0" : ext.getQuotaType(), "0", "1", "2"));
        ext.setQuotaCount(PortalAdminSupport.defaultInt(bo.getQuotaCount(), 0));
        ext.setPlatformAppCode(platformAppCode);
        ext.setAccessMode(accessMode);
        ext.setTimeoutSeconds(timeoutSeconds);
        ext.setHomeFlag(PortalAdminSupport.flagOf(bo.getHomeFlag()));
        ext.setHomeSort(PortalAdminSupport.defaultInt(bo.getHomeSort(), 0));
        ext.setPublishStatus(StringUtils.isBlank(bo.getPublishStatus())
            ? (insert ? "1" : ext.getPublishStatus()) : bo.getPublishStatus());
        ext.setHeatScore(PortalAdminSupport.defaultInt(bo.getHeatScore(), insert ? 0 : PortalAdminSupport.defaultInt(ext.getHeatScore(), 0)));
        ext.setRating(bo.getRating() == null && !insert
            ? ext.getRating() : BigDecimal.valueOf(PortalAdminSupport.defaultDouble(bo.getRating(), 0D)));
        ext.setSortOrder(PortalAdminSupport.defaultInt(bo.getSortOrder(), 0));
        ext.setRemark(PortalAdminSupport.trimToNull(bo.getRemark()));
        if (insert) {
            extMapper.purgeDeleted(slug, agentId);
            extMapper.insert(ext);
        } else {
            UpdateWrapper<PortalAgentExt> update = Wrappers.<PortalAgentExt>update()
                .eq("id", ext.getId())
                .set("slug", ext.getSlug())
                .set("category_code", ext.getCategoryCode())
                .set("icon", ext.getIcon())
                .set("summary", ext.getSummary())
                .set("subtitle", ext.getSubtitle())
                .set("highlights_json", ext.getHighlightsJson())
                .set("tags", ext.getTags())
                .set("output_format", ext.getOutputFormat())
                .set("points_per_call", ext.getPointsPerCall())
                .set("quota_type", ext.getQuotaType())
                .set("quota_count", ext.getQuotaCount())
                .set("platform_app_code", ext.getPlatformAppCode())
                .set("access_mode", ext.getAccessMode())
                .set("timeout_seconds", ext.getTimeoutSeconds())
                .set("home_flag", ext.getHomeFlag())
                .set("home_sort", ext.getHomeSort())
                .set("publish_status", ext.getPublishStatus())
                .set("heat_score", ext.getHeatScore())
                .set("rating", ext.getRating())
                .set("sort_order", ext.getSortOrder())
                .set("remark", ext.getRemark());
            extMapper.update(null, update);
        }
        return ext;
    }

    private void overwriteFields(Long agentId, Long extId, List<PortalPublicVo.FieldDef> fields) {
        fieldMapper.purgeDeletedByAgent(agentId);
        fieldMapper.delete(Wrappers.<PortalAgentField>lambdaQuery().eq(PortalAgentField::getAgentId, agentId));
        if (fields == null || fields.isEmpty()) {
            return;
        }
        Set<String> keys = new LinkedHashSet<>();
        int index = 0;
        for (PortalPublicVo.FieldDef def : fields) {
            index++;
            if (def == null) {
                continue;
            }
            String key = StringUtils.trim(def.getFieldKey());
            if (StringUtils.isBlank(key) || !FIELD_KEY_PATTERN.matcher(key).matches()) {
                throw new ServiceException("字段标识格式不正确");
            }
            if (!keys.add(key)) {
                throw new ServiceException("字段标识重复");
            }
            if (StringUtils.isBlank(def.getFieldLabel())) {
                throw new ServiceException("字段名称不能为空");
            }
            String type = PortalAdminSupport.requireIn(def.getFieldType(), "字段类型",
                PortalAdminSupport.FIELD_TYPES.toArray(new String[0]));
            List<PortalPublicVo.FieldOption> options = validOptions(def, type);
            PortalAgentField row = new PortalAgentField();
            row.setAgentId(agentId);
            row.setExtId(extId);
            row.setFieldKey(key);
            row.setFieldLabel(StringUtils.trim(def.getFieldLabel()));
            row.setFieldType(type);
            row.setRequired(Boolean.FALSE.equals(def.getRequired()) ? "0" : "1");
            row.setPlaceholder(PortalAdminSupport.trimToNull(def.getPlaceholder()));
            row.setDefaultValue(PortalAdminSupport.trimToNull(def.getDefaultValue()));
            row.setOptionsJson(options.isEmpty() ? null : PortalJson.toJson(options));
            row.setMinValue(def.getMinValue());
            row.setMaxValue(def.getMaxValue());
            row.setSortOrder(def.getSortOrder() == null ? index : def.getSortOrder());
            fieldMapper.insert(row);
        }
    }

    private List<PortalPublicVo.FieldOption> validOptions(PortalPublicVo.FieldDef def, String type) {
        List<PortalPublicVo.FieldOption> source = def.getOptions();
        if (!"select".equals(type)) {
            return List.of();
        }
        if (source == null || source.isEmpty()) {
            throw new ServiceException("下拉字段必须提供选项");
        }
        List<PortalPublicVo.FieldOption> result = new ArrayList<>(source.size());
        Set<String> values = new LinkedHashSet<>();
        for (PortalPublicVo.FieldOption option : source) {
            String value = option == null ? null : StringUtils.trim(option.getValue());
            if (StringUtils.isBlank(value)) {
                throw new ServiceException("下拉选项取值不能为空");
            }
            if (!values.add(value)) {
                throw new ServiceException("下拉选项取值重复");
            }
            PortalPublicVo.FieldOption clean = new PortalPublicVo.FieldOption();
            clean.setValue(value);
            clean.setLabel(StringUtils.isBlank(option.getLabel()) ? value : StringUtils.trim(option.getLabel()));
            result.add(clean);
        }
        return result;
    }

    private PortalAgentExt requireExt(Long agentId) {
        PortalAgentExt ext = agentId == null ? null : extMapper.selectOne(Wrappers.<PortalAgentExt>lambdaQuery()
            .eq(PortalAgentExt::getAgentId, agentId)
            .last("limit 1"));
        if (ext == null) {
            throw new ServiceException("智能体不存在或已删除");
        }
        return ext;
    }

    // ------------------------------------------------------------ JSON 装配

    private List<PortalPublicVo.FieldDef> readFields(Long agentId) {
        return fieldMapper.selectList(Wrappers.<PortalAgentField>lambdaQuery()
                .eq(PortalAgentField::getAgentId, agentId)
                .orderByAsc(PortalAgentField::getSortOrder, PortalAgentField::getId))
            .stream()
            .map(row -> {
                PortalPublicVo.FieldDef def = new PortalPublicVo.FieldDef();
                def.setFieldKey(row.getFieldKey());
                def.setFieldLabel(row.getFieldLabel());
                def.setFieldType(row.getFieldType());
                def.setRequired(!"0".equals(row.getRequired()));
                def.setPlaceholder(row.getPlaceholder());
                def.setDefaultValue(row.getDefaultValue());
                def.setOptions(readOptions(row.getOptionsJson()));
                def.setMinValue(row.getMinValue());
                def.setMaxValue(row.getMaxValue());
                def.setSortOrder(PortalAdminSupport.defaultInt(row.getSortOrder(), 0));
                return def;
            })
            .toList();
    }

    /** 兼容 [{label,value}] 与 ["value"] 两种历史形态（虚竹 seq=325 同源问题） */
    private List<PortalPublicVo.FieldOption> readOptions(String json) {
        List<PortalPublicVo.FieldOption> result = new ArrayList<>();
        JsonNode node = readTree(json);
        if (node == null || !node.isArray()) {
            return result;
        }
        for (JsonNode item : node) {
            PortalPublicVo.FieldOption option = new PortalPublicVo.FieldOption();
            if (item.isObject()) {
                option.setValue(text(item, "value"));
                option.setLabel(PortalAdminSupport.defaultIfBlank(text(item, "label"), option.getValue()));
            } else {
                option.setValue(item.asText());
                option.setLabel(item.asText());
            }
            if (StringUtils.isNotBlank(option.getValue())) {
                result.add(option);
            }
        }
        return result;
    }

    private List<String> readStringList(String json) {
        List<String> result = new ArrayList<>();
        JsonNode node = readTree(json);
        if (node == null || !node.isArray()) {
            return result;
        }
        for (JsonNode item : node) {
            String value = item.isObject() ? text(item, "value") : item.asText();
            if (StringUtils.isNotBlank(value)) {
                result.add(value);
            }
        }
        return result;
    }

    private List<String> readIdList(String json) {
        return readStringList(json);
    }

    private JsonNode readTree(String json) {
        if (StringUtils.isBlank(json)) {
            return null;
        }
        try {
            return PortalJson.tree(json);
        } catch (Exception e) {
            return null;
        }
    }

    private String text(JsonNode node, String field) {
        return node != null && node.hasNonNull(field) ? node.get(field).asText() : null;
    }

    private String writeStringList(List<String> values) {
        if (values == null || values.isEmpty()) {
            return null;
        }
        List<String> clean = new ArrayList<>();
        for (String value : values) {
            String item = StringUtils.trim(value);
            if (StringUtils.isNotBlank(item)) {
                clean.add(item);
            }
        }
        return clean.isEmpty() ? null : PortalJson.toJson(clean);
    }

    private List<Long> toLongList(List<String> ids) {
        List<Long> result = new ArrayList<>(ids.size());
        for (String id : ids) {
            result.add(Long.valueOf(id));
        }
        return result;
    }
}
