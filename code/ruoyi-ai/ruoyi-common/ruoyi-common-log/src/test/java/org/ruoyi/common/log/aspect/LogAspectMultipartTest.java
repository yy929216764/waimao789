package org.ruoyi.common.log.aspect;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@Tag("dev")
class LogAspectMultipartTest {

    @Test
    void describesSingleFileWithMetadataOnly() {
        MockMultipartFile file = new MockMultipartFile("file", "photo.jpg", "image/jpeg", "SECRET-BYTES".getBytes());
        String summary = LogAspect.describeMultipart(file);
        assertTrue(summary != null && summary.contains("name=photo.jpg"));
        assertTrue(summary.contains("size=12"));
        assertTrue(summary.contains("contentType=image/jpeg"));
        assertFalse(summary.contains("SECRET"));
    }

    @Test
    void describesFileArrayAndFileCollection() {
        MockMultipartFile image = new MockMultipartFile("file", "a.png", "image/png", new byte[]{1, 2});
        MockMultipartFile video = new MockMultipartFile("file", "b.mp4", "video/mp4", new byte[]{3});
        String arraySummary = LogAspect.describeMultipart(new MockMultipartFile[]{image, video});
        assertTrue(arraySummary.contains("name=a.png"));
        assertTrue(arraySummary.contains("size=2"));
        assertTrue(arraySummary.contains("contentType=image/png"));
        assertTrue(arraySummary.contains("name=b.mp4"));
        assertTrue(arraySummary.contains("size=1"));
        assertTrue(arraySummary.contains("contentType=video/mp4"));
        assertEquals(arraySummary, LogAspect.describeMultipart(List.of(image, video)));
    }

    @Test
    void ignoresNonMultipartArguments() {
        assertNull(LogAspect.describeMultipart("bizType"));
        assertNull(LogAspect.describeMultipart(List.of("a", "b")));
        assertNull(LogAspect.describeMultipart(null));
    }

    @Test
    void toleratesMissingFilenameAndContentType() {
        MockMultipartFile file = new MockMultipartFile("file", null, null, new byte[0]);
        String summary = LogAspect.describeMultipart(file);
        assertTrue(summary != null && summary.contains("name="));
        assertTrue(summary.contains("size=0"));
        assertTrue(summary.contains("contentType="));
    }
}
