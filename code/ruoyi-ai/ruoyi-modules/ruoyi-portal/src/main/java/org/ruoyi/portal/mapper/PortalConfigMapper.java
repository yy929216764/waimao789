package org.ruoyi.portal.mapper;

import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.ruoyi.portal.domain.PortalConfigRow;

import java.util.List;

/**
 * sys_config 只读入口（03 §6.2）：写操作仍走基线 {@code ISysConfigService}，保证缓存刷新口径一致。
 */
public interface PortalConfigMapper {

    @Select("select config_id, config_key, config_value, config_name, update_by, update_time"
        + " from sys_config where config_key = #{configKey} limit 1")
    PortalConfigRow selectByKey(@Param("configKey") String configKey);

    @Select("""
        <script>
        select config_id, config_key, config_value, config_name, update_by, update_time
        from sys_config
        where config_key in
        <foreach collection="keys" item="k" open="(" separator="," close=")">#{k}</foreach>
        </script>
        """)
    List<PortalConfigRow> selectByKeys(@Param("keys") List<String> keys);
}
