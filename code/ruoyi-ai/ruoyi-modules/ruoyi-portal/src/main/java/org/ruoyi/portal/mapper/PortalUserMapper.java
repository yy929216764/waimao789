package org.ruoyi.portal.mapper;

import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;
import org.ruoyi.portal.domain.PortalUserView;

/**
 * 门户账号读取与门户专属列（E1 login_email）写入。
 * <p>租户条件由基线 TenantLineInnerInterceptor 自动追加（sys_user 不在 tenant.excludes 内），
 * 因此这里不显式写 tenant_id 条件；del_flag 需显式过滤。</p>
 */
public interface PortalUserMapper {

    String COLUMNS = "user_id, dept_id, user_name, nick_name, user_type, status, password, avatar, login_email, tenant_id, create_time";

    @Select("select " + COLUMNS + " from sys_user where login_email = #{email} and del_flag = '0' and user_type = 'app_user' order by user_id limit 1")
    PortalUserView selectPortalUserByEmail(@Param("email") String email);

    @Select("select " + COLUMNS + " from sys_user where user_id = #{userId} and del_flag = '0' limit 1")
    PortalUserView selectPortalUserById(@Param("userId") Long userId);

    /**
     * 后台建账号（只有 user_name、login_email 为空）也要能用账号登录（PM seq=276 / 契约 02 §4.2 A14）。
     */
    @Select("select " + COLUMNS + " from sys_user where user_name = #{userName} and del_flag = '0' and user_type = 'app_user' order by user_id limit 1")
    PortalUserView selectPortalUserByUserName(@Param("userName") String userName);

    @Select("select count(1) from sys_user where login_email = #{email} and del_flag = '0'")
    long countByLoginEmail(@Param("email") String email);

    @Select("select count(1) from sys_user where user_name = #{userName} and del_flag = '0'")
    long countByUserName(@Param("userName") String userName);

    @Select("select count(1) from sys_user where nick_name = #{nickName} and del_flag = '0'")
    long countByNickName(@Param("nickName") String nickName);

    @Update("update sys_user set login_email = #{email}, update_time = now() where user_id = #{userId}")
    int updateLoginEmail(@Param("userId") Long userId, @Param("email") String email);

    @Update("update sys_user set nick_name = #{nickName}, update_time = now() where user_id = #{userId}")
    int updateNickName(@Param("userId") Long userId, @Param("nickName") String nickName);
}
