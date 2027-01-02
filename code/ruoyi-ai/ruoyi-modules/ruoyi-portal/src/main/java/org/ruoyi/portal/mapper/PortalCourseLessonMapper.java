package org.ruoyi.portal.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.ruoyi.portal.domain.PortalCourseLesson;

import java.util.List;

/**
 * 门户课程课时 Mapper（后台写侧 + lesson_count 回写统计）
 */
@Mapper
public interface PortalCourseLessonMapper extends BaseMapper<PortalCourseLesson> {

    /** 课程下全部课时行数（含逻辑删除行：判定「是否曾创建过课时」，01 §11.2） */
    @Select("select count(1) from portal_course_lesson where course_id = #{courseId}")
    long countAllByCourseId(@Param("courseId") Long courseId);

    /** 课程下有效课时数（del_flag='0'：lesson_count 回写口径） */
    @Select("select count(1) from portal_course_lesson where course_id = #{courseId} and del_flag = '0'")
    long countActiveByCourseId(@Param("courseId") Long courseId);

    /** 课程下有效课时最大 sort_order（无有效课时返回 null；新增缺省取最大值 + 1） */
    @Select("select max(sort_order) from portal_course_lesson where course_id = #{courseId} and del_flag = '0'")
    Integer selectMaxSortOrder(@Param("courseId") Long courseId);

    /** 课程下有效课时 id 集合（排序完整性校验用） */
    @Select("""
        select id from portal_course_lesson
        where course_id = #{courseId} and del_flag = '0'
        order by sort_order asc, id asc
        """)
    List<Long> selectActiveIdsByCourseId(@Param("courseId") Long courseId);
}
