package org.ruoyi.portal.controller.admin;

import cn.dev33.satoken.annotation.SaCheckPermission;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.common.excel.utils.ExcelUtil;
import org.ruoyi.common.log.annotation.Log;
import org.ruoyi.common.log.enums.BusinessType;
import org.ruoyi.common.mybatis.core.page.PageQuery;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.common.web.core.BaseController;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.service.IPortalUserAdminService;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.ruoyi.portal.vo.PortalUserExportVo;
import org.springframework.validation.annotation.Validated;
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
 * 门户后台 · 门户用户（03-api-admin §6.1，读侧聚合 + 启停；积分调整一律走 §6.3）
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/portal/admin/user/portal")
public class PortalUserAdminController extends BaseController {

    private final IPortalUserAdminService userAdminService;

    @SaCheckPermission("portal:user:list")
    @GetMapping("/list")
    public TableDataInfo<PortalAdminVo.PortalUserRow> list(@RequestParam(required = false) String email,
                                                          @RequestParam(required = false) String nickname,
                                                          @RequestParam(required = false) String status,
                                                          PageQuery pageQuery) {
        return userAdminService.list(email, nickname, status, pageQuery);
    }

    @SaCheckPermission("portal:user:export")
    @Log(title = "门户用户", businessType = BusinessType.EXPORT)
    @PostMapping("/export")
    public void export(@RequestParam(required = false) String email,
                       @RequestParam(required = false) String nickname,
                       @RequestParam(required = false) String status,
                       HttpServletResponse response) {
        List<PortalUserExportVo> list = userAdminService.exportList(email, nickname, status);
        ExcelUtil.exportExcel(list, "门户用户数据", PortalUserExportVo.class, response);
    }

    @SaCheckPermission("portal:user:query")
    @GetMapping("/{userId}")
    public R<PortalAdminVo.PortalUserDetail> getInfo(@PathVariable Long userId) {
        return R.ok(userAdminService.detail(userId));
    }

    @SaCheckPermission("portal:user:edit")
    @Log(title = "门户用户状态", businessType = BusinessType.UPDATE)
    @PutMapping("/{userId}/status")
    public R<Void> changeStatus(@PathVariable Long userId, @Validated @RequestBody PortalAdminBo.UserStatus bo) {
        userAdminService.changeStatus(userId, bo.getStatus());
        return R.ok();
    }
}
