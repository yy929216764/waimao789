package org.ruoyi.portal.mapper;

import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.ruoyi.portal.domain.PortalClientRow;

/**
 * 门户专用客户端（sys_client）只读 Mapper。
 *
 * <p>sys_client 在基线 {@code tenant.excludes} 内（不按租户过滤），此处不显式写租户条件。
 * 仅用于签发门户令牌时读取 TTL 与 client_id，不做任何写操作。</p>
 */
public interface PortalClientMapper {

    @Select("""
        select client_id, client_key, grant_type, device_type, active_timeout, timeout, status
        from sys_client
        where client_key = #{clientKey}
        order by client_id
        limit 1
        """)
    PortalClientRow selectByClientKey(@Param("clientKey") String clientKey);
}
