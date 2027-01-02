package org.ruoyi.portal.controller.admin;

import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.common.log.annotation.Log;
import org.ruoyi.common.log.enums.BusinessType;
import org.ruoyi.common.web.core.BaseController;
import org.ruoyi.portal.service.IPortalMediaAdminService;
import org.ruoyi.portal.vo.PortalMediaVo;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * 门户后台 · 媒体上传（03-api-admin §13.2，OSS 上传基础设施，不新增权限标识）
 * <p>
 * 权限按 bizType 在服务层编程校验（portal:course:add/edit 或 portal:article:add/edit），
 * 以保持契约固定校验顺序 ①文件 ②bizType ③权限(403) ④扩展名 ⑤大小 ⑥上传；
 * {@code @Log} 仅记录 bizType（MultipartFile 由日志切面过滤），不记录任何凭据。
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/portal/admin/media")
public class PortalMediaAdminController extends BaseController {

    private final IPortalMediaAdminService mediaAdminService;

    /** §13.2 门户媒体上传 */
    @Log(title = "门户媒体上传", businessType = BusinessType.INSERT)
    @PostMapping("/upload")
    public R<PortalMediaVo.UploadResult> upload(@RequestParam(value = "file", required = false) MultipartFile file,
                                                @RequestParam(value = "bizType", required = false) String bizType) {
        return R.ok(mediaAdminService.upload(file, bizType));
    }
}
