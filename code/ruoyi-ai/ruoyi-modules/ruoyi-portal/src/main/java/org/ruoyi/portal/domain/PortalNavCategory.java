package org.ruoyi.portal.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.ruoyi.common.tenant.core.TenantEntity;

/**
 * 门户导航分类实体 portal_nav_category
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("portal_nav_category")
public class PortalNavCategory extends TenantEntity {

    @TableId(value = "id", type = IdType.AUTO)
    private Long id;

    private String categoryName;

    private String categoryCode;

    private String icon;

    private String description;

    private Integer sortOrder;

    /** 状态：0 启用 1 停用 */
    private String status;

    private String remark;

    /** 删除标志：0 存在 2 删除 */
    @TableLogic(value = "0", delval = "2")
    private String delFlag;

}
