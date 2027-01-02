package org.ruoyi.portal.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;
import org.ruoyi.portal.domain.PortalMediaOssRow;

/**
 * 媒体策略只读入口（02-api-portal §9.4 / 03-api-admin §13.3）：只取 host 所需的 domain/endpoint，不读取凭据列
 */
@Mapper
public interface PortalMediaConfigMapper {

    /** 默认 sys_oss_config 行（status='0'） */
    @Select("select domain, endpoint from sys_oss_config where status = '0' order by oss_config_id asc limit 1")
    PortalMediaOssRow selectDefaultOssConfig();
}
