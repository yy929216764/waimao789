package org.ruoyi.portal;

import cn.hutool.extra.spring.SpringUtil;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.redisson.api.RBucket;
import org.redisson.api.RedissonClient;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.context.support.GenericApplicationContext;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * 纯 JUnit 环境下为 RedisUtils / JsonUtils 静态工具提供最小 Spring 上下文：
 * 注册 mock RedissonClient（bucket 恒为 null → 缓存未命中）与真实 ObjectMapper。
 */
public final class PortalSpringBridge {

    @SuppressWarnings("rawtypes")
    public static final RBucket BUCKET = mock(RBucket.class);
    public static final RedissonClient REDISSON = mock(RedissonClient.class);
    public static final CacheManager CACHE_MANAGER = mock(CacheManager.class);
    public static final Cache CACHE = mock(Cache.class);
    public static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private static boolean started;

    private PortalSpringBridge() {
    }

    public static synchronized void start() {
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
}
