package org.ruoyi.portal.service.impl;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.common.redis.utils.RedisUtils;
import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.domain.PortalCreditAccount;
import org.ruoyi.portal.domain.PortalCreditRecord;
import org.ruoyi.portal.domain.PortalFreeQuota;
import org.ruoyi.portal.mapper.PortalCreditAccountMapper;
import org.ruoyi.portal.mapper.PortalCreditRecordMapper;
import org.ruoyi.portal.mapper.PortalFreeQuotaMapper;
import org.ruoyi.portal.service.IPortalCreditService;
import org.ruoyi.portal.vo.PortalLedgerVo;
import org.ruoyi.portal.vo.PortalQuotaVo;
import org.ruoyi.system.service.ISysConfigService;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Date;
import java.util.List;
import java.util.Objects;

/**
 * 积分账户与额度实现：余额变动走乐观锁重试，流水只增不改（01 §4.3/§4.4）。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PortalCreditServiceImpl implements IPortalCreditService {

    private static final int OPTIMISTIC_RETRY = 5;
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern(PortalConstants.QUOTA_PERIOD_DATE_PATTERN);
    private static final Date EPOCH = new Date(0L);

    private final PortalCreditAccountMapper accountMapper;
    private final PortalCreditRecordMapper recordMapper;
    private final PortalFreeQuotaMapper freeQuotaMapper;
    private final ISysConfigService configService;

    @Override
    public PortalCreditAccount ensureAccount(Long userId, Long deptId) {
        PortalCreditAccount account = accountMapper.selectByUserId(userId);
        if (Objects.nonNull(account)) {
            return account;
        }
        PortalCreditAccount fresh = new PortalCreditAccount();
        fresh.setUserId(userId);
        fresh.setPoints(0);
        fresh.setTotalEarned(0);
        fresh.setTotalUsed(0);
        fresh.setVersion(0);
        fresh.setLastChangeTime(new Date());
        fresh.setCreateDept(deptId);
        fresh.setCreateBy(userId);
        fresh.setCreateTime(new Date());
        try {
            accountMapper.insert(fresh);
            return fresh;
        } catch (DuplicateKeyException e) {
            // 并发开户：以已存在行为准
            return accountMapper.selectByUserId(userId);
        }
    }

    @Override
    public PortalCreditAccount getAccount(Long userId) {
        return accountMapper.selectByUserId(userId);
    }

    @Override
    public int grantRegisterGift(Long userId, Long deptId) {
        if (!boolConfig(PortalConstants.CFG_REGISTER_GIFT_ENABLED, true)) {
            return 0;
        }
        if (recordMapper.countByTypeSince(userId, "register_gift", EPOCH) > 0) {
            return 0;
        }
        int points = intConfig(PortalConstants.CFG_REGISTER_GIFT_POINTS, 100);
        if (points <= 0) {
            return 0;
        }
        ensureAccount(userId, deptId);
        return changePoints(userId, points, "register_gift", "注册赠送积分", null, null) ? points : 0;
    }

    @Override
    public int grantDailyGift(Long userId) {
        if (!boolConfig(PortalConstants.CFG_DAILY_GIFT_ENABLED, false)) {
            return 0;
        }
        String today = LocalDate.now().format(DAY);
        String markKey = PortalConstants.REDIS_DAILY_GIFT_MARK + userId + ":" + today;
        if (Boolean.TRUE.equals(RedisUtils.hasKey(markKey))) {
            return 0;
        }
        if (recordMapper.countByTypeSince(userId, "daily_gift", dayStart(today)) > 0) {
            RedisUtils.setCacheObject(markKey, "1", Duration.ofHours(26));
            return 0;
        }
        int points = intConfig(PortalConstants.CFG_DAILY_GIFT_POINTS, 10);
        if (points <= 0) {
            return 0;
        }
        if (!changePoints(userId, points, "daily_gift", "每日登录赠送", null, null)) {
            return 0;
        }
        RedisUtils.setCacheObject(markKey, "1", Duration.ofHours(26));
        return points;
    }

    @Override
    public List<PortalQuotaVo> listCurrentQuotas(Long userId) {
        String today = LocalDate.now().format(DAY);
        List<PortalQuotaVo> result = new ArrayList<>();
        for (PortalQuotaVo row : freeQuotaMapper.selectQuotaRows(userId)) {
            if (!refreshQuota(userId, row, today)) {
                continue;
            }
            row.setPeriod(periodOf(row));
            fillRemaining(row);
            if (visible(row)) {
                result.add(row);
            }
        }
        result.sort(Comparator.comparing(PortalQuotaVo::getRemaining).reversed());
        return result;
    }

    @Override
    public TableDataInfo<PortalLedgerVo> ledgerPage(Long userId, String changeType, Integer pageNum, Integer pageSize) {
        Page<PortalLedgerVo> page = new Page<>(pageNum == null || pageNum < 1 ? 1 : pageNum,
            pageSize == null || pageSize < 1 ? 10 : Math.min(pageSize, 100));
        IPage<PortalLedgerVo> result = recordMapper.selectLedgerPage(page, userId, StringUtils.trimToNull(changeType));
        result.getRecords().forEach(row ->
            row.setChangeTypeLabel(PortalConstants.CHANGE_TYPE_LABELS.getOrDefault(row.getChangeType(), row.getChangeType())));
        return TableDataInfo.build(result);
    }

    @Override
    public boolean changePoints(Long userId, int delta, String changeType, String reason, Long agentId, Long invocationId) {
        return applyChange(userId, delta, changeType, reason, agentId, invocationId, userId) != null;
    }

    @Override
    public Long changePointsAsOperator(Long userId, int delta, String changeType, String reason, Long agentId,
                                       Long invocationId, Long operatorId) {
        PortalCreditRecord record = applyChange(userId, delta, changeType, reason, agentId, invocationId, operatorId);
        return record == null ? null : record.getId();
    }

    /**
     * @param operatorId 流水 create_by；成功返回写入的流水实体，余额不足或乐观锁重试超限返回 null
     */
    private PortalCreditRecord applyChange(Long userId, int delta, String changeType, String reason, Long agentId,
                                           Long invocationId, Long operatorId) {
        for (int i = 0; i < OPTIMISTIC_RETRY; i++) {
            PortalCreditAccount account = accountMapper.selectByUserId(userId);
            if (Objects.isNull(account)) {
                ensureAccount(userId, null);
                continue;
            }
            int earned = Math.max(delta, 0);
            int used = delta < 0 ? -delta : 0;
            if (account.getPoints() + delta < 0) {
                return null;
            }
            int rows = accountMapper.changePoints(userId, delta, earned, used, account.getVersion());
            if (rows == 1) {
                PortalCreditRecord record = new PortalCreditRecord();
                record.setUserId(userId);
                record.setChangeType(changeType);
                record.setPoints(delta);
                record.setBalanceAfter(account.getPoints() + delta);
                record.setAgentId(agentId);
                record.setInvocationId(invocationId);
                record.setReason(reason);
                record.setCreateDept(account.getCreateDept());
                record.setCreateBy(operatorId);
                record.setCreateTime(new Date());
                recordMapper.insert(record);
                return record;
            }
        }
        log.warn("门户积分变动乐观锁重试超限 userId={} delta={} type={}", userId, delta, changeType);
        return null;
    }

    /**
     * 每日额度惰性滚动：过期周期行不再展示；当期行缺失且配置有额度时新建当期行。
     *
     * @return 该行是否属于当前有效周期
     */
    private boolean refreshQuota(Long userId, PortalQuotaVo row, String today) {
        if (!"0".equals(row.getQuotaType())) {
            return true;
        }
        if (today.equals(row.getPeriod())) {
            return true;
        }
        int configCount = row.getConfigQuotaCount() == null ? 0 : row.getConfigQuotaCount();
        PortalFreeQuota current = freeQuotaMapper.selectByUserAgentPeriod(userId, row.getAgentId(), today);
        if (Objects.isNull(current) && configCount > 0) {
            PortalFreeQuota fresh = new PortalFreeQuota();
            fresh.setUserId(userId);
            fresh.setAgentId(row.getAgentId());
            fresh.setQuotaType("0");
            fresh.setPeriod(today);
            fresh.setTotalCount(configCount);
            fresh.setUsedCount(0);
            fresh.setRefundCount(0);
            fresh.setCreateTime(new Date());
            try {
                freeQuotaMapper.insert(fresh);
                row.setQuotaId(fresh.getId());
                row.setTotalCount(configCount);
                row.setUsedCount(0);
                row.setRefundCount(0);
                row.setPeriod(today);
                return true;
            } catch (DuplicateKeyException e) {
                current = freeQuotaMapper.selectByUserAgentPeriod(userId, row.getAgentId(), today);
            }
        }
        if (Objects.isNull(current)) {
            return false;
        }
        row.setQuotaId(current.getId());
        row.setTotalCount(current.getTotalCount());
        row.setUsedCount(current.getUsedCount());
        row.setRefundCount(current.getRefundCount());
        row.setPeriod(current.getPeriod());
        return true;
    }

    private void fillRemaining(PortalQuotaVo row) {
        if ("2".equals(row.getQuotaType())) {
            row.setRemaining(PortalConstants.QUOTA_REMAINING_UNLIMITED);
            return;
        }
        int total = nullToZero(row.getTotalCount());
        int used = nullToZero(row.getUsedCount());
        row.setRemaining(Math.max(total - used, 0));
    }

    /**
     * 契约 02 §4.8：总量型 period 固定 ALL，每日型为当期 yyyyMMdd
     */
    private String periodOf(PortalQuotaVo row) {
        if ("1".equals(row.getQuotaType())) {
            return PortalConstants.QUOTA_PERIOD_ALL;
        }
        return row.getPeriod();
    }

    /**
     * 契约 02 §4.4：只列 quotaType 0/1 且有用量或发放量的额度行
     */
    private static boolean visible(PortalQuotaVo row) {
        if ("2".equals(row.getQuotaType())) {
            return nullToZero(row.getUsedCount()) > 0;
        }
        return nullToZero(row.getUsedCount()) > 0 || nullToZero(row.getTotalCount()) > 0;
    }

    private static int nullToZero(Integer value) {
        return value == null ? 0 : value;
    }

    private static Date dayStart(String yyyyMMdd) {
        LocalDate day = LocalDate.parse(yyyyMMdd, DAY);
        return Date.from(day.atStartOfDay(ZoneId.systemDefault()).toInstant());
    }

    private boolean boolConfig(String key, boolean def) {
        String value = configService.selectConfigByKey(key);
        return StringUtils.isBlank(value) ? def : Boolean.parseBoolean(value.trim());
    }

    private int intConfig(String key, int def) {
        String value = configService.selectConfigByKey(key);
        try {
            return StringUtils.isBlank(value) ? def : Integer.parseInt(value.trim());
        } catch (NumberFormatException e) {
            log.warn("门户配置 {} 非法值 {}，回退默认 {}", key, value, def);
            return def;
        }
    }

}
