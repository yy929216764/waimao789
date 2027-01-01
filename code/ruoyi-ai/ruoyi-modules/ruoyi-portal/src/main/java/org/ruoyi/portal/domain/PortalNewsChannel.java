package org.ruoyi.portal.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.ruoyi.common.tenant.core.TenantEntity;

/**
 * 门户资讯频道实体 portal_news_channel
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("portal_news_channel")
public class PortalNewsChannel extends TenantEntity {

    @TableId(value = "id", type = IdType.AUTO)
    private Long id;

    private String channelName;

    /** news / policy / global */
    private String channelCode;

    private Integer sortOrder;

    /** 状态：0 启用 1 停用 */
    private String status;

    private String remark;

    @TableLogic(value = "0", delval = "2")
    private String delFlag;

}
