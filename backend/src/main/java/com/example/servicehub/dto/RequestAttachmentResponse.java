package com.example.servicehub.dto;

import java.time.LocalDateTime;

public record RequestAttachmentResponse(
		Long id,
		Long requestId,
		Long commentId,
		String fileName,
		String filePath,
		Long fileSize,
		String contentType,
		Long uploadedBy,
		LocalDateTime uploadedAt) {
}
