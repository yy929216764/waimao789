package org.ruoyi.portal.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.ruoyi.portal.domain.PortalNavCategory;

/**
 * 门户导航分类 Mapper（后台内容域写侧）
 */
@Mapper
public interface PortalNavCategoryMapper extends BaseMapper<PortalNavCategory> {

    /**
     * 清理同编码的历史逻辑删除行。
     * uk_code(category_code, tenant_id, del_flag) 使「删除→新建→再删除」会撞唯一键，
     * 因此逻辑删除前先清掉已删除的旧行（仅影响 del_flag='2' 的垃圾行）。
     */
    @Delete("delete from portal_nav_category where category_code = #{code} and del_flag = '2'")
    int purgeDeletedByCode(@Param("code") String code);

}
