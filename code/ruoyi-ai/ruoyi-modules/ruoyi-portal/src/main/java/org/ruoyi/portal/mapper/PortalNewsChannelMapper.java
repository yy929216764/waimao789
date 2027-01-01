package org.ruoyi.portal.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.ruoyi.portal.domain.PortalNewsChannel;

/**
 * 门户资讯频道 Mapper（后台内容域写侧）
 */
@Mapper
public interface PortalNewsChannelMapper extends BaseMapper<PortalNewsChannel> {

    /** 清理同编码历史逻辑删除行，避免 uk_code(channel_code, tenant_id, del_flag) 冲突 */
    @Delete("delete from portal_news_channel where channel_code = #{code} and del_flag = '2'")
    int purgeDeletedByCode(@Param("code") String code);

}
