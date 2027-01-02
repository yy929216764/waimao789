package org.ruoyi.portal.controller.admin;

import cn.dev33.satoken.annotation.SaCheckPermission;
import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.common.idempotent.annotation.RepeatSubmit;
import org.ruoyi.common.log.annotation.Log;
import org.ruoyi.common.log.enums.BusinessType;
import org.ruoyi.common.mybatis.core.page.PageQuery;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.common.web.core.BaseController;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.service.IPortalAgentAdminService;
import org.ruoyi.portal.service.support.PortalAdminSupport;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.ruoyi.portal.vo.PortalPublicVo;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 门户后台 · AI 工具管理（03-api-admin §5：三表组合保存、发布态、首页固定位、输入字段）
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/portal/admin/agent")
public class PortalAgentAdminController extends BaseController {

    private final IPortalAgentAdminService agentService;

    @SaCheckPermission("portal:agent:list")
    @GetMapping("/list")
    public TableDataInfo<PortalAdminVo.AgentRow> list(@RequestParam(required = false) String agentName,
                                                     @RequestParam(required = false) String categoryCode,
                                                     @RequestParam(required = false) String providerCode,
                                                     @RequestParam(required = false) String publishStatus,
                                                     @RequestParam(required = false) String accessMode,
                                                     PageQuery pageQuery) {
        return agentService.list(agentName, categoryCode, providerCode, publishStatus, accessMode, pageQuery);
    }

    @SaCheckPermission("portal:agent:query")
    @GetMapping("/{id}")
    public R<PortalAdminVo.AgentDetail> getInfo(@PathVariable Long id) {
        return R.ok(agentService.detail(id));
    }

    @SaCheckPermission("portal:agent:add")
    @Log(title = "门户智能体", businessType = BusinessType.INSERT, excludeParamNames = {"systemPrompt"})
    @RepeatSubmit()
    @PostMapping
    public R<Void> add(@Validated @RequestBody PortalAdminBo.AgentSave bo) {
        agentService.save(bo);
        return R.ok();
    }

    @SaCheckPermission("portal:agent:edit")
    @Log(title = "门户智能体", businessType = BusinessType.UPDATE, excludeParamNames = {"systemPrompt"})
    @RepeatSubmit()
    @PutMapping
    public R<Void> edit(@Validated @RequestBody PortalAdminBo.AgentSave bo) {
        agentService.save(bo);
        return R.ok();
    }

    @SaCheckPermission("portal:agent:edit")
    @Log(title = "门户智能体发布状态", businessType = BusinessType.UPDATE)
    @PutMapping("/publishStatus")
    public R<Void> changePublishStatus(@Validated @RequestBody PortalAdminBo.AgentPublish bo) {
        agentService.changePublishStatus(bo);
        return R.ok();
    }

    @SaCheckPermission("portal:agent:edit")
    @Log(title = "门户智能体首页固定位", businessType = BusinessType.UPDATE)
    @PutMapping("/home")
    public R<Void> changeHome(@Validated @RequestBody PortalAdminBo.AgentHome bo) {
        agentService.changeHome(bo);
        return R.ok();
    }

    @SaCheckPermission("portal:agent:remove")
    @Log(title = "门户智能体", businessType = BusinessType.DELETE)
    @DeleteMapping("/{ids}")
    public R<Void> remove(@PathVariable String ids) {
        agentService.remove(PortalAdminSupport.parseIds(ids));
        return R.ok();
    }

    @SaCheckPermission("portal:agent:query")
    @GetMapping("/{id}/fields")
    public R<List<PortalPublicVo.FieldDef>> fields(@PathVariable Long id) {
        return R.ok(agentService.fields(id));
    }

    @SaCheckPermission("portal:agent:edit")
    @Log(title = "门户智能体输入字段", businessType = BusinessType.UPDATE)
    @RepeatSubmit()
    @PutMapping("/{id}/fields")
    public R<Void> saveFields(@PathVariable Long id, @Validated @RequestBody List<PortalPublicVo.FieldDef> fields) {
        agentService.saveFields(id, fields);
        return R.ok();
    }
}
