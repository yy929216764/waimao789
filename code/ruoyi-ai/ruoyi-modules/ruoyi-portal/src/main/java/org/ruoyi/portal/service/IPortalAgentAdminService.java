package org.ruoyi.portal.service;

import org.ruoyi.common.mybatis.core.page.PageQuery;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.ruoyi.portal.vo.PortalPublicVo;

import java.util.List;

/**
 * 门户后台 · AI 工具管理（03-api-admin §5：agent_info + portal_agent_ext + portal_agent_field 组合保存）
 */
public interface IPortalAgentAdminService {

    TableDataInfo<PortalAdminVo.AgentRow> list(String agentName, String categoryCode, String providerCode,
                                              String publishStatus, String accessMode, PageQuery pageQuery);

    PortalAdminVo.AgentDetail detail(Long id);

    /** 组合保存（bo.id 为空即新增），返回 agent_info.id */
    Long save(PortalAdminBo.AgentSave bo);

    void changePublishStatus(PortalAdminBo.AgentPublish bo);

    void changeHome(PortalAdminBo.AgentHome bo);

    void remove(List<Long> ids);

    List<PortalPublicVo.FieldDef> fields(Long id);

    void saveFields(Long id, List<PortalPublicVo.FieldDef> fields);
}
