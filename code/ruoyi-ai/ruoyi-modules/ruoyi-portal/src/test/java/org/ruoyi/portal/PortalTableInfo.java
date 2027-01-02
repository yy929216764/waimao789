package org.ruoyi.portal;

import com.baomidou.mybatisplus.core.MybatisConfiguration;
import com.baomidou.mybatisplus.core.metadata.TableInfoHelper;
import org.apache.ibatis.builder.MapperBuilderAssistant;

/**
 * 纯 JUnit 环境下初始化 MyBatis-Plus 实体元数据（启用 Lambda 列解析）。
 */
public final class PortalTableInfo {

    private PortalTableInfo() {
    }

    public static void init(Class<?>... entityClasses) {
        for (Class<?> entityClass : entityClasses) {
            TableInfoHelper.initTableInfo(new MapperBuilderAssistant(new MybatisConfiguration(), ""), entityClass);
        }
    }
}
