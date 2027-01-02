package org.ruoyi.system.service.impl;

import cn.hutool.extra.spring.SpringUtil;
import com.baomidou.mybatisplus.core.MybatisConfiguration;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.baomidou.mybatisplus.core.metadata.TableInfoHelper;
import org.apache.ibatis.builder.MapperBuilderAssistant;
import org.redisson.api.RBucket;
import org.redisson.api.RedissonClient;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.context.support.GenericApplicationContext;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * 单测用最小 Spring 桥：为 CacheUtils / RedisUtils 的静态初始化提供 mock 容器 bean，
 * 避免依赖真实 Redis 与 Spring Boot 上下文。
 */
final class TestSpringBridge {

    static final RedissonClient REDISSON = mock(RedissonClient.class);
    static final CacheManager CACHE_MANAGER = mock(CacheManager.class);
    @SuppressWarnings("rawtypes")
    static final RBucket BUCKET = mock(RBucket.class);
    static final Cache CACHE = mock(Cache.class);
    static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private static boolean started;

    private TestSpringBridge() {
    }

    static synchronized void start() {
        if (started) {
            return;
        }
        doReturn(BUCKET).when(REDISSON).getBucket(anyString());
        when(CACHE_MANAGER.getCache(anyString())).thenReturn(CACHE);
        GenericApplicationContext context = new GenericApplicationContext();
        context.getBeanFactory().registerSingleton("redissonClient", REDISSON);
        context.getBeanFactory().registerSingleton("cacheManager", CACHE_MANAGER);
        context.getBeanFactory().registerSingleton("objectMapper", OBJECT_MAPPER);
        context.refresh();
        new SpringUtil().setApplicationContext(context);
        started = true;
    }

    /**
     * 注册实体的 MyBatis-Plus TableInfo，供 LambdaQueryWrapper/LambdaUpdateWrapper 解析列。
     */
    static void initTable(Class<?> entityClass) {
        MapperBuilderAssistant assistant = new MapperBuilderAssistant(new MybatisConfiguration(), "");
        TableInfoHelper.initTableInfo(assistant, entityClass);
    }

    static void resetInteractions() {
        clearInvocations(REDISSON, BUCKET, CACHE_MANAGER, CACHE);
    }
}
