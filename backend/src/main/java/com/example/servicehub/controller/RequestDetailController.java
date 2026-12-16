package com.example.servicehub.controller;

import java.util.List;

import com.example.servicehub.dto.AssignmentHistoryResponse;
import com.example.servicehub.dto.CreateCommentRequest;
import com.example.servicehub.dto.NotificationResponse;
import com.example.servicehub.dto.RequestAttachmentResponse;
import com.example.servicehub.dto.RequestCommentResponse;
import com.example.servicehub.dto.StatusHistoryResponse;
import com.example.servicehub.service.AttachmentContent;
import com.example.servicehub.security.AuthenticatedUser;
import com.example.servicehub.service.RequestDetailService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@SecurityRequirement(name = "bearerAuth")
public class RequestDetailController {

	private final RequestDetailService detailService;

	public RequestDetailController(RequestDetailService detailService) {
		this.detailService = detailService;
	}

	@GetMapping("/api/requests/{id}/comments")
	public List<RequestCommentResponse> comments(@PathVariable long id, @AuthenticationPrincipal AuthenticatedUser user) {
		return detailService.comments(id, user);
	}

	@PostMapping("/api/requests/{id}/comments")
	public ResponseEntity<RequestCommentResponse> addComment(
			@PathVariable long id,
			@Valid @RequestBody CreateCommentRequest request,
			@AuthenticationPrincipal AuthenticatedUser user) {
		return ResponseEntity.status(HttpStatus.CREATED).body(detailService.addComment(id, request, user));
	}

	@GetMapping("/api/requests/{id}/attachments")
	public List<RequestAttachmentResponse> attachments(@PathVariable long id, @AuthenticationPrincipal AuthenticatedUser user) {
		return detailService.attachments(id, user);
	}

	@PostMapping("/api/requests/{id}/attachments")
	public ResponseEntity<RequestAttachmentResponse> addAttachment(
			@PathVariable long id,
			@RequestParam("file") MultipartFile file,
			@AuthenticationPrincipal AuthenticatedUser user) {
		return ResponseEntity.status(HttpStatus.CREATED).body(detailService.addAttachment(id, file, user));
	}

	@GetMapping("/api/requests/{id}/attachments/{attachmentId}/content")
	public ResponseEntity<Resource> attachmentContent(
			@PathVariable long id,
			@PathVariable long attachmentId,
			@AuthenticationPrincipal AuthenticatedUser user) {
		AttachmentContent content = detailService.attachmentContent(id, attachmentId, user);
		MediaType mediaType = MediaType.parseMediaType(content.contentType());
		ContentDisposition disposition = content.contentType().startsWith("image/")
				? ContentDisposition.inline().filename(content.fileName()).build()
				: ContentDisposition.attachment().filename(content.fileName()).build();
		return ResponseEntity.ok()
				.contentType(mediaType)
				.header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
				.header("X-Content-Type-Options", "nosniff")
				.body(new FileSystemResource(content.path()));
	}

	@GetMapping("/api/requests/{id}/status-history")
	public List<StatusHistoryResponse> statusHistory(@PathVariable long id, @AuthenticationPrincipal AuthenticatedUser user) {
		return detailService.statusHistory(id, user);
	}

	@GetMapping("/api/requests/{id}/assignment-history")
	public List<AssignmentHistoryResponse> assignmentHistory(@PathVariable long id, @AuthenticationPrincipal AuthenticatedUser user) {
		return detailService.assignmentHistory(id, user);
	}

	@GetMapping("/api/notifications")
	public List<NotificationResponse> notifications(@AuthenticationPrincipal AuthenticatedUser user) {
		return detailService.notifications(user);
	}

	@PatchMapping("/api/notifications/{id}/read")
	public void markRead(@PathVariable long id, @AuthenticationPrincipal AuthenticatedUser user) {
		detailService.markNotificationRead(id, user);
	}

	@PatchMapping("/api/notifications/read-all")
	public void markAllRead(@AuthenticationPrincipal AuthenticatedUser user) {
		detailService.markAllNotificationsRead(user);
	}
}
