package org.ruoyi.portal.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.ruoyi.common.tenant.core.TenantEntity;

/**
 * 门户导航站点实体 portal_nav_site
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("portal_nav_site")
public class PortalNavSite extends TenantEntity {

    @TableId(value = "id", type = IdType.AUTO)
    private Long id;

    private Long categoryId;

    private String siteName;

    private String siteUrl;

    private String logo;

    private String summary;

    /** 逗号分隔标签 */
    private String tags;

    /** 是否官方：0 否 1 是 */
    private String official;

    /** 首页固定位：0 否 1 是 */
    private String hot;

    private Integer sortOrder;

    /** 状态：0 上架 1 下架 */
    private String status;

    private Integer visitCount;

    private String remark;

    @TableLogic(value = "0", delval = "2")
    private String delFlag;

}
