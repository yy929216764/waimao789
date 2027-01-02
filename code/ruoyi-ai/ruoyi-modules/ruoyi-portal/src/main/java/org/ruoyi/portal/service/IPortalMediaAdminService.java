package org.ruoyi.portal.service;

import org.ruoyi.portal.vo.PortalMediaVo;
import org.springframework.web.multipart.MultipartFile;

/**
 * 门户媒体上传（03-api-admin §13.2）
 */
public interface IPortalMediaAdminService {

    /** 校验并上传（①文件 ②bizType ③权限 ④扩展名 ⑤大小 ⑥基线上传），返回出参 data */
    PortalMediaVo.UploadResult upload(MultipartFile file, String bizType);
}
