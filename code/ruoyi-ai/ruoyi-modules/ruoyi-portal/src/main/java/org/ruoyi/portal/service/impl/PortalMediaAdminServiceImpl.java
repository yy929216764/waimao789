package org.ruoyi.portal.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.portal.constant.PortalMediaConstants;
import org.ruoyi.portal.service.IPortalMediaAdminService;
import org.ruoyi.portal.service.support.PortalMediaPolicy;
import org.ruoyi.portal.service.support.PortalMediaPolicyProvider;
import org.ruoyi.portal.service.support.PortalMediaPermitter;
import org.ruoyi.portal.vo.PortalMediaVo;
import org.ruoyi.system.domain.vo.SysOssVo;
import org.ruoyi.system.service.ISysOssService;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.Locale;

/**
 * 门户媒体上传实现（03-api-admin §13.2）
 * <p>
 * 底层复用基线 {@link ISysOssService#upload(MultipartFile)}（写 sys_oss 并返回访问地址），不改基线；
 * 固定校验顺序 ①文件 ②bizType ③权限(403) ④扩展名 ⑤大小 ⑥上传，错误文案与契约逐字一致。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PortalMediaAdminServiceImpl implements IPortalMediaAdminService {

    private final ISysOssService ossService;
    private final PortalMediaPolicyProvider policyProvider;
    private final PortalMediaPermitter permitter;

    @Override
    public PortalMediaVo.UploadResult upload(MultipartFile file, String bizType) {
        // ① 未携带文件 / 空文件
        if (file == null || file.isEmpty()) {
            throw new ServiceException(PortalMediaConstants.MSG_FILE_EMPTY);
        }
        // ② bizType 缺失或非法
        String type = StringUtils.trim(bizType);
        if (!PortalMediaConstants.BIZ_COURSE.equals(type) && !PortalMediaConstants.BIZ_ARTICLE.equals(type)) {
            throw new ServiceException(PortalMediaConstants.MSG_BIZ_TYPE_INVALID);
        }
        // ③ 权限：按 bizType 复用课程/资讯新增编辑权限（无权限 → NotPermissionException → 403）
        permitter.checkUpload(type);

        PortalMediaPolicy policy = policyProvider.current();
        String fileName = baseName(file.getOriginalFilename());
        String ext = extOf(fileName);
        // ④ 扩展名命中图片/视频允许列表
        String mediaType = policy.mediaTypeOf(ext);
        if (mediaType == null) {
            throw new ServiceException(String.format(PortalMediaConstants.MSG_UNSUPPORTED_TYPE,
                String.join(",", policy.getImageExtensions()), String.join(",", policy.getVideoExtensions())));
        }
        // ⑤ 大小上限（按形态取参数）
        long size = file.getSize();
        if (PortalMediaConstants.MEDIA_IMAGE.equals(mediaType)) {
            int maxMb = policy.getImageMaxSizeMb();
            if (size > maxMb * 1024L * 1024L) {
                throw new ServiceException(String.format(PortalMediaConstants.MSG_IMAGE_TOO_LARGE, maxMb));
            }
        } else {
            int maxMb = policy.getVideoMaxSizeMb();
            if (size > maxMb * 1024L * 1024L) {
                throw new ServiceException(String.format(PortalMediaConstants.MSG_VIDEO_TOO_LARGE, maxMb));
            }
        }
        // ⑥ 基线上传（异常统一收口为固定文案，不向前端泄漏内部细节）
        SysOssVo oss;
        try {
            oss = ossService.upload(file);
        } catch (Exception e) {
            log.warn("portal media upload failed bizType={} mediaType={} ext={} size={} error={}",
                type, mediaType, ext, size, e.getClass().getSimpleName());
            throw new ServiceException(PortalMediaConstants.MSG_UPLOAD_FAILED);
        }
        if (oss == null || oss.getOssId() == null || StringUtils.isBlank(oss.getUrl())) {
            log.warn("portal media upload returned empty result bizType={} mediaType={} ext={} size={}",
                type, mediaType, ext, size);
            throw new ServiceException(PortalMediaConstants.MSG_UPLOAD_FAILED);
        }
        PortalMediaVo.UploadResult result = new PortalMediaVo.UploadResult();
        result.setUrl(oss.getUrl());
        result.setFileName(StringUtils.isNotBlank(fileName) ? fileName : StringUtils.defaultString(oss.getOriginalName()));
        result.setOssId(String.valueOf(oss.getOssId()));
        result.setBizType(type);
        result.setMediaType(mediaType);
        result.setSize(size);
        result.setExt(ext);
        return result;
    }

    private String baseName(String originalFilename) {
        if (originalFilename == null) {
            return "";
        }
        String name = originalFilename.trim();
        int slash = Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\'));
        return slash >= 0 ? name.substring(slash + 1) : name;
    }

    private String extOf(String fileName) {
        if (StringUtils.isBlank(fileName)) {
            return "";
        }
        int dot = fileName.lastIndexOf('.');
        if (dot < 0 || dot == fileName.length() - 1) {
            return "";
        }
        return fileName.substring(dot + 1).toLowerCase(Locale.ROOT).trim();
    }
}
