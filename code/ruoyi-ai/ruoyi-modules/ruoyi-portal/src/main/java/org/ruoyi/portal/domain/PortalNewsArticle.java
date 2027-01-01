package org.ruoyi.portal.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.ruoyi.common.tenant.core.TenantEntity;

import java.time.LocalDate;

/**
 * 门户资讯文章实体 portal_news_article
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("portal_news_article")
public class PortalNewsArticle extends TenantEntity {

    @TableId(value = "id", type = IdType.AUTO)
    private Long id;

    private Long channelId;

    private String title;

    private String cover;

    private String summary;

    private String content;

    private String sourceName;

    private String sourceUrl;

    private LocalDate publishDate;

    private LocalDate snapshotDate;

    private String region;

    private String industry;

    /** 逗号分隔标签 */
    private String tags;

    /** 精选：0 否 1 是（出参字段名为 top） */
    private String topFlag;

    private Integer viewCount;

    /** 状态：0 已发布 1 下架 */
    private String status;

    /** 草稿：0 否 1 是 */
    private String isDraft;

    private String remark;

    @TableLogic(value = "0", delval = "2")
    private String delFlag;

}
