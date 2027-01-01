package org.ruoyi.common.chat.domain.vo.chat;


import cn.idev.excel.annotation.ExcelIgnoreUnannotated;
import cn.idev.excel.annotation.ExcelProperty;
import org.ruoyi.common.excel.annotation.ExcelDictFormat;
import org.ruoyi.common.excel.convert.ExcelDictConvert;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.ToString;
import org.ruoyi.common.chat.entity.chat.ChatModel;

import java.io.Serial;
import java.io.Serializable;

/**
 * 模型管理视图对象 chat_model
 *
 * @author ageerle
 * @date 2025-12-14
 */
@Data
@ExcelIgnoreUnannotated
@AutoMapper(target = ChatModel.class, convertGenerate = false)
public class ChatModelVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /**
     * 主键
     */
    @ExcelProperty(value = "主键")
    private Long id;

    /**
     * 模型分类
     */
    @ExcelProperty(value = "模型分类")
    private String category;

    /** 默认模型优先级，数值越小越优先；同值按ID排序。 */
    private Integer sortOrder;

    /**
     * 模型名称
     */
    @ExcelProperty(value = "模型名称")
    private String modelName;

    /**
     * 模型供应商
     */
    @ExcelProperty(value = "模型供应商")
    private String providerCode;

    /**
     * 模型描述
     */
    @ExcelProperty(value = "模型描述")
    private String modelDescribe;


    /**
     * 是否显示
     */
    @ExcelProperty(value = "是否显示")
    private String modelShow;

    /**
     * 状态：0 正常 1 停用（03-api-admin §5 模型管理单状态开关列）
     */
    @ExcelProperty(value = "状态", converter = ExcelDictConvert.class)
    @ExcelDictFormat(readConverterExp = "0=正常,1=停用")
    private String status;

    /**
     * 单次输出上限（token，可空）
     */
    @ExcelProperty(value = "输出上限")
    private Integer maxOutput;

    /**
     * 绑定该模型的门户智能体数（实时 count，不落库；含草稿与下架）
     */
    private Integer agentCount;

    /** 是否支持图片理解。 */
    private Boolean supportsVision;

    /**
     * 向量维度
     */
    @ExcelProperty(value = "向量维度")
    private Integer modelDimension;

    /**
     * 请求地址
     */
    @ExcelProperty(value = "请求地址")
    private String apiHost;

    /**
     * 密钥入参可写、出参一律不回显（列表、详情、日志与导出均不含，掩码串也不返回）。
     * 「是否已配置」由只读派生位 {@link #isApiKeyConfigured()} 表达（contracts/03 §4.2 v1.1）。
     */
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private String apiKey;

    /**
     * 备注
     */
    @ExcelProperty(value = "备注")
    private String remark;

    /**
     * 是否已配置密钥：判据固定为 {@code chat_model.api_key IS NOT NULL AND api_key <> ''}，
     * 列表与详情同源（详情 VO 继承本类）。前端「待配置」只读本位，不得由 apiKey 空值推断。
     */
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public boolean isApiKeyConfigured() {
        return apiKey != null && !apiKey.isEmpty();
    }

}

