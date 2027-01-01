package org.ruoyi.chat.service.chat.impl;

import org.ruoyi.common.chat.service.chat.IChatModelService;
import org.ruoyi.common.chat.domain.bo.chat.ChatModelBo;
import org.ruoyi.common.chat.entity.chat.ChatModel;
import org.ruoyi.common.chat.domain.vo.chat.ChatModelVo;
import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.common.mybatis.core.page.PageQuery;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.ruoyi.common.core.exception.ServiceException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.ruoyi.chat.mapper.ChatModelMapper;
import org.ruoyi.chat.mapper.PortalRefMapper;
import org.ruoyi.chat.domain.dto.PortalRefCounter;
import org.ruoyi.chat.domain.bo.chat.ChatProviderBo;
import org.ruoyi.chat.domain.vo.chat.ChatProviderVo;
import org.ruoyi.chat.service.chat.IChatProviderService;

import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 模型管理Service业务层处理
 *
 * @author ageerle
 * @date 2025-12-14
 */
@Slf4j
@RequiredArgsConstructor
@Service
public class ChatModelServiceImpl implements IChatModelService {

    private final ChatModelMapper baseMapper;
    private final IChatProviderService chatProviderService;

    /**
     * 门户引用计数（03-api-admin §5/§7 最小扩展）。
     * 采用字段注入而非构造注入，以保持既有构造器签名不变（基线单测按 2 参构造本类）。
     */
    @Autowired(required = false)
    private PortalRefMapper portalRefMapper;

    /**
     * 查询模型管理
     *
     * @param id 主键
     * @return 模型管理
     */
    @Override
    public ChatModelVo queryById(Long id){
        ChatModelVo model = baseMapper.selectVoById(id);
        if (model != null) {
            fillAgentCount(List.of(model));
        }
        return model;
    }

    /**
     * 根据模型名称查询模型
     *
     * @param modelName 模型名称
     * @return 模型管理
     */
    @Override
    public ChatModelVo selectModelByName(String modelName) {
        LambdaQueryWrapper<ChatModel> lqw = Wrappers.lambdaQuery();
        lqw.eq(ChatModel::getModelName, modelName);
        lqw.last("LIMIT 1");
        ChatModelVo model = baseMapper.selectVoOne(lqw);
        if (model != null) {
            chatProviderService.requireEnabled(model.getProviderCode());
        }
        return model;
    }

    /**
     * 分页查询模型管理列表
     *
     * @param bo        查询条件
     * @param pageQuery 分页参数
     * @return 模型管理分页列表
     */
    @Override
    public TableDataInfo<ChatModelVo> queryPageList(ChatModelBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<ChatModel> lqw = buildQueryWrapper(bo);
        Page<ChatModelVo> result = baseMapper.selectVoPage(pageQuery.build(), lqw);
        fillAgentCount(result.getRecords());
        return TableDataInfo.build(result);
    }

    /**
     * 查询符合条件的模型管理列表
     *
     * @param bo 查询条件
     * @return 模型管理列表
     */
    @Override
    public List<ChatModelVo> queryList(ChatModelBo bo) {
        LambdaQueryWrapper<ChatModel> lqw = buildQueryWrapper(bo);
        List<ChatModelVo> list = baseMapper.selectVoList(lqw);
        fillAgentCount(list);
        return list;
    }

    @Override
    public List<ChatModelVo> queryAvailableList(ChatModelBo bo) {
        ChatProviderBo providerQuery = new ChatProviderBo();
        providerQuery.setStatus("0");
        List<String> providerCodes = chatProviderService.queryList(providerQuery).stream()
            .map(ChatProviderVo::getProviderCode)
            .distinct()
            .toList();
        if (providerCodes.isEmpty()) {
            return List.of();
        }
        return baseMapper.selectVoList(buildQueryWrapper(bo)
            .in(ChatModel::getProviderCode, providerCodes));
    }

    private LambdaQueryWrapper<ChatModel> buildQueryWrapper(ChatModelBo bo) {
        LambdaQueryWrapper<ChatModel> lqw = Wrappers.lambdaQuery();
        lqw.orderByAsc(ChatModel::getSortOrder, ChatModel::getId);
        lqw.eq(StringUtils.isNotBlank(bo.getCategory()), ChatModel::getCategory, bo.getCategory());
        lqw.like(StringUtils.isNotBlank(bo.getModelName()), ChatModel::getModelName, bo.getModelName());
        lqw.eq(StringUtils.isNotBlank(bo.getProviderCode()), ChatModel::getProviderCode, bo.getProviderCode());
        lqw.eq(StringUtils.isNotBlank(bo.getModelDescribe()), ChatModel::getModelDescribe, bo.getModelDescribe());
        lqw.eq(StringUtils.isNotBlank(bo.getModelShow()), ChatModel::getModelShow, bo.getModelShow());
        lqw.eq(StringUtils.isNotBlank(bo.getStatus()), ChatModel::getStatus, bo.getStatus());
        lqw.eq(StringUtils.isNotBlank(bo.getApiHost()), ChatModel::getApiHost, bo.getApiHost());
        return lqw;
    }

    /**
     * 新增模型管理
     *
     * @param bo 模型管理
     * @return 是否新增成功
     */
    @Override
    public Boolean insertByBo(ChatModelBo bo) {
        ChatModel add = toEntity(bo);
        chatProviderService.requireEnabled(add.getProviderCode());
        boolean flag = baseMapper.insert(add) > 0;
        if (flag) {
            bo.setId(add.getId());
        }
        return flag;
    }

    /**
     * 修改模型管理
     *
     * @param bo 模型管理
     * @return 是否修改成功
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public Boolean updateByBo(ChatModelBo bo) {
        ChatModel update = toEntity(bo);
        ChatModel current = selectByIdForUpdate(update.getId());
        if (current == null) {
            return false;
        }
        chatProviderService.requireEnabled(
            update.getProviderCode() == null ? current.getProviderCode() : update.getProviderCode());
        return baseMapper.updateById(update) > 0;
    }

    private ChatModel selectByIdForUpdate(Long id) {
        if (id == null) {
            throw new IllegalArgumentException("Model id is required for update");
        }
        LambdaQueryWrapper<ChatModel> lock = Wrappers.lambdaQuery();
        lock.eq(ChatModel::getId, id).last("FOR UPDATE");
        return baseMapper.selectOne(lock);
    }

    private ChatModel toEntity(ChatModelBo source) {
        if (source == null) {
            throw new IllegalArgumentException("Model command is required");
        }
        ChatModel target = new ChatModel();
        target.setSearchValue(source.getSearchValue());
        target.setCreateDept(source.getCreateDept());
        target.setCreateBy(source.getCreateBy());
        target.setCreateTime(source.getCreateTime());
        target.setUpdateBy(source.getUpdateBy());
        target.setUpdateTime(source.getUpdateTime());
        if (source.getParams() != null) {
            target.setParams(new LinkedHashMap<>(source.getParams()));
        }
        target.setId(source.getId());
        target.setCategory(source.getCategory());
        target.setSortOrder(source.getSortOrder());
        target.setModelName(source.getModelName());
        target.setProviderCode(source.getProviderCode());
        target.setModelDescribe(source.getModelDescribe());
        target.setModelShow(source.getModelShow());
        target.setStatus(source.getStatus());
        target.setMaxOutput(source.getMaxOutput());
        target.setSupportsVision(source.getSupportsVision());
        target.setModelDimension(source.getModelDimension());
        target.setApiHost(source.getApiHost());
        target.setApiKey(source.getApiKey());
        target.setRemark(source.getRemark());
        return target;
    }

    /**
     * 校验并批量删除模型管理信息
     *
     * @param ids     待删除的主键集合
     * @param isValid 是否进行有效性校验
     * @return 是否删除成功
     */
    @Override
    public Boolean deleteWithValidByIds(Collection<Long> ids, Boolean isValid) {
        if(isValid){
            // 03-api-admin §7：基线此处为 TODO，门面层补引用校验（最小增量，不改成功路径）
            requireUnboundByPortalAgents(ids);
        }
        return baseMapper.deleteByIds(ids) > 0;
    }

    /** 模型删除守卫：被门户智能体绑定即拦截，并回传具体绑定数 */
    private void requireUnboundByPortalAgents(Collection<Long> ids) {
        if (portalRefMapper == null || ids == null || ids.isEmpty()) {
            return;
        }
        for (Long id : ids) {
            int bound = portalRefMapper.countAgentsByModelId(id);
            if (bound > 0) {
                throw new ServiceException("该模型已被 " + bound + " 个智能体绑定，不可删除");
            }
        }
    }

    /** 列表/详情补 agentCount（实时 count，不落库；无 Spring 上下文时保持 null 不影响基线单测） */
    private void fillAgentCount(List<ChatModelVo> models) {
        if (portalRefMapper == null || models == null || models.isEmpty()) {
            return;
        }
        Map<Long, Integer> counts = new HashMap<>();
        for (PortalRefCounter counter : portalRefMapper.countAgentsByModel()) {
            if (counter.getId() != null) {
                counts.put(counter.getId(), counter.getTotal() == null ? 0 : counter.getTotal());
            }
        }
        for (ChatModelVo model : models) {
            model.setAgentCount(counts.getOrDefault(model.getId(), 0));
        }
    }

    /**
     * 按厂商批量更新密钥
     *
     * @param providerCode 厂商编码
     * @param apiKey       密钥
     * @return 是否更新成功
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public Boolean updateApiKeyByProvider(String providerCode, String apiKey) {
        if (StringUtils.isBlank(providerCode) || StringUtils.isBlank(apiKey)) {
            throw new IllegalArgumentException("厂商编码和密钥不能为空");
        }
        LambdaUpdateWrapper<ChatModel> uw = Wrappers.lambdaUpdate();
        uw.set(ChatModel::getApiKey, apiKey)
            .eq(ChatModel::getProviderCode, providerCode);
        return baseMapper.update(null, uw) > 0;
    }
}
