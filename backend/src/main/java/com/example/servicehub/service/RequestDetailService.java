package com.example.servicehub.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.example.servicehub.dto.AssignmentHistoryResponse;
import com.example.servicehub.dto.CreateCommentRequest;
import com.example.servicehub.dto.NotificationResponse;
import com.example.servicehub.dto.RequestAttachmentResponse;
import com.example.servicehub.dto.RequestCommentResponse;
import com.example.servicehub.dto.StatusHistoryResponse;
import com.example.servicehub.entity.Attachment;
import com.example.servicehub.entity.Notification;
import com.example.servicehub.entity.RequestComment;
import com.example.servicehub.entity.ServiceRequest;
import com.example.servicehub.entity.User;
import com.example.servicehub.repository.AssignmentHistoryRepository;
import com.example.servicehub.repository.AttachmentRepository;
import com.example.servicehub.repository.NotificationRepository;
import com.example.servicehub.repository.RequestCommentRepository;
import com.example.servicehub.repository.ServiceRequestRepository;
import com.example.servicehub.repository.StatusHistoryRepository;
import com.example.servicehub.repository.UserRepository;
import com.example.servicehub.security.AuthenticatedUser;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class RequestDetailService {

	private final ServiceRequestRepository requestRepository;
	private final RequestCommentRepository commentRepository;
	private final AttachmentRepository attachmentRepository;
	private final StatusHistoryRepository statusHistoryRepository;
	private final AssignmentHistoryRepository assignmentHistoryRepository;
	private final NotificationRepository notificationRepository;
	private final UserRepository userRepository;
	private final Path attachmentDirectory;

	public RequestDetailService(
			ServiceRequestRepository requestRepository,
			RequestCommentRepository commentRepository,
			AttachmentRepository attachmentRepository,
			StatusHistoryRepository statusHistoryRepository,
			AssignmentHistoryRepository assignmentHistoryRepository,
			NotificationRepository notificationRepository,
			UserRepository userRepository,
			@Value("${servicehub.attachments.directory:uploads/attachments}") String attachmentDirectory) {
		this.requestRepository = requestRepository;
		this.commentRepository = commentRepository;
		this.attachmentRepository = attachmentRepository;
		this.statusHistoryRepository = statusHistoryRepository;
		this.assignmentHistoryRepository = assignmentHistoryRepository;
		this.notificationRepository = notificationRepository;
		this.userRepository = userRepository;
		this.attachmentDirectory = Path.of(attachmentDirectory).toAbsolutePath().normalize();
	}

	private ServiceRequest findAccessibleRequest(long id, AuthenticatedUser user) {
		ServiceRequest request = requestRepository.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Request not found"));
		boolean allowed = switch (user.role()) {
			case "ADMIN" -> true;
			case "USER" -> request.getRequester().getId().equals(user.id());
			case "AGENT" -> request.getAssignedAgent() != null
					&& request.getAssignedAgent().getId().equals(user.id());
			default -> false;
		};
		if (!allowed) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Request not found");
		}
		return request;
	}

	private User activeUser(AuthenticatedUser user) {
		return userRepository.findByIdAndActiveTrue(user.id())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authenticated user is inactive"));
	}

	@Transactional(readOnly = true)
	public List<RequestCommentResponse> comments(long id, AuthenticatedUser user) {
		ServiceRequest request = findAccessibleRequest(id, user);
		return commentRepository.findAllByRequest_IdOrderByCreatedAtAsc(id).stream()
				.filter(comment -> !comment.isInternal() || !"USER".equals(user.role()))
				.map(comment -> new RequestCommentResponse(
						comment.getId(), request.getId(), comment.getAuthor().getId(),
						comment.getBody(), comment.isInternal(), comment.getCreatedAt()))
				.toList();
	}

	@Transactional
	public RequestCommentResponse addComment(long id, CreateCommentRequest input, AuthenticatedUser user) {
		ServiceRequest request = findAccessibleRequest(id, user);
		if (input.internal() && "USER".equals(user.role())) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Users cannot add internal comments");
		}
		User author = activeUser(user);
		RequestComment comment = commentRepository.save(new RequestComment(
				request, author, input.body().trim(), input.internal()));
		createCommentNotifications(request, author, input.internal());
		return new RequestCommentResponse(
				comment.getId(), request.getId(), comment.getAuthor().getId(),
				comment.getBody(), comment.isInternal(), comment.getCreatedAt());
	}

	@Transactional(readOnly = true)
	public List<RequestAttachmentResponse> attachments(long id, AuthenticatedUser user) {
		findAccessibleRequest(id, user);
		return attachmentRepository.findAllByRequest_IdOrderByUploadedAtAsc(id).stream()
				.map(attachment -> new RequestAttachmentResponse(
						attachment.getId(), attachment.getRequest().getId(), attachment.getCommentId(),
						attachment.getFileName(), attachment.getFilePath(), attachment.getFileSize(),
						attachment.getContentType(), attachment.getUploadedBy().getId(),
						attachment.getUploadedAt()))
				.toList();
	}

	@Transactional
	public RequestAttachmentResponse addAttachment(long id, MultipartFile file, AuthenticatedUser user) {
		ServiceRequest request = findAccessibleRequest(id, user);
		if (file.isEmpty()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The selected file is empty");
		}
		String originalName = file.getOriginalFilename() == null ? "attachment" : file.getOriginalFilename();
		String safeName = Path.of(originalName).getFileName().toString()
				.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_");
		if (safeName.isBlank()) safeName = "attachment";
		if (safeName.length() > 200) safeName = safeName.substring(safeName.length() - 200);
		String storedName = UUID.randomUUID() + "-" + safeName;
		Path requestDirectory = attachmentDirectory.resolve(Long.toString(request.getId())).normalize();
		Path destination = requestDirectory.resolve(storedName).normalize();
		if (!destination.startsWith(attachmentDirectory)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid file name");
		}
		try {
			Files.createDirectories(requestDirectory);
			file.transferTo(destination);
		} catch (IOException exception) {
			throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not store the uploaded file", exception);
		}

		String filePath = request.getId() + "/" + storedName;
		String contentType = safeContentType(file.getContentType());
		Attachment attachment;
		try {
			attachment = attachmentRepository.save(new Attachment(
					request, safeName, filePath, file.getSize(), contentType, activeUser(user)));
		} catch (RuntimeException exception) {
			try {
				Files.deleteIfExists(destination);
			} catch (IOException cleanupException) {
				exception.addSuppressed(cleanupException);
			}
			throw exception;
		}
		return new RequestAttachmentResponse(
				attachment.getId(), request.getId(), null, attachment.getFileName(),
				attachment.getFilePath(), attachment.getFileSize(), attachment.getContentType(),
				attachment.getUploadedBy().getId(), attachment.getUploadedAt());
	}

	@Transactional(readOnly = true)
	public AttachmentContent attachmentContent(long requestId, long attachmentId, AuthenticatedUser user) {
		findAccessibleRequest(requestId, user);
		Attachment attachment = attachmentRepository.findByIdAndRequest_Id(attachmentId, requestId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Attachment not found"));
		Path path = attachmentDirectory.resolve(attachment.getFilePath()).normalize();
		if (!path.startsWith(attachmentDirectory) || !Files.isRegularFile(path)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Attachment file not found");
		}
		String contentType = attachment.getContentType() == null
				? "application/octet-stream"
				: attachment.getContentType();
		return new AttachmentContent(path, contentType, attachment.getFileName());
	}

	private void createCommentNotifications(ServiceRequest request, User author, boolean internal) {
		Map<Long, User> recipients = new LinkedHashMap<>();
		if ("USER".equals(author.getRole().getName())) {
			if (request.getAssignedAgent() != null) {
				recipients.put(request.getAssignedAgent().getId(), request.getAssignedAgent());
			}
			addActiveAdmins(recipients);
		} else if (internal) {
			if (request.getAssignedAgent() != null) {
				recipients.put(request.getAssignedAgent().getId(), request.getAssignedAgent());
			}
			addActiveAdmins(recipients);
		} else {
			recipients.put(request.getRequester().getId(), request.getRequester());
			if ("AGENT".equals(author.getRole().getName())) {
				addActiveAdmins(recipients);
			} else if (request.getAssignedAgent() != null) {
				recipients.put(request.getAssignedAgent().getId(), request.getAssignedAgent());
			}
		}

		String message = "New comment on " + request.getReferenceNumber() + " from " + author.getFullName() + ".";
		recipients.values().stream()
				.filter(User::isActive)
				.filter(recipient -> !recipient.getId().equals(author.getId()))
				.forEach(recipient -> notificationRepository.save(new Notification(recipient, request, message)));
	}

	private void addActiveAdmins(Map<Long, User> recipients) {
		userRepository.findAllByRole_NameOrderByIdAsc("ADMIN").stream()
				.filter(User::isActive)
				.forEach(admin -> recipients.put(admin.getId(), admin));
	}

	private String safeContentType(String contentType) {
		if (contentType == null) return "application/octet-stream";
		return switch (contentType.toLowerCase(java.util.Locale.ROOT)) {
			case "image/png", "image/jpeg", "image/gif", "image/webp", "image/bmp",
					"application/pdf", "text/plain" -> contentType;
			default -> "application/octet-stream";
		};
	}

	@Transactional(readOnly = true)
	public List<StatusHistoryResponse> statusHistory(long id, AuthenticatedUser user) {
		findAccessibleRequest(id, user);
		return statusHistoryRepository.findAllByRequest_IdOrderByChangedAtAsc(id).stream()
				.map(entry -> new StatusHistoryResponse(
						entry.getId(), entry.getRequest().getId(), entry.getOldStatus(),
						entry.getNewStatus(), entry.getChangedBy().getId(),
						entry.getNote(), entry.getChangedAt()))
				.toList();
	}

	@Transactional(readOnly = true)
	public List<AssignmentHistoryResponse> assignmentHistory(long id, AuthenticatedUser user) {
		findAccessibleRequest(id, user);
		return assignmentHistoryRepository.findAllByRequest_IdOrderByAssignedAtAsc(id).stream()
				.map(entry -> new AssignmentHistoryResponse(
						entry.getId(), entry.getRequest().getId(),
						entry.getFromAgent() == null ? null : entry.getFromAgent().getId(),
						entry.getToAgent().getId(), entry.getAssignedBy().getId(),
						entry.getAssignedAt()))
				.toList();
	}

	@Transactional(readOnly = true)
	public List<NotificationResponse> notifications(AuthenticatedUser user) {
		return notificationRepository.findAllByUser_IdOrderByCreatedAtDesc(user.id()).stream()
				.map(notification -> new NotificationResponse(
						notification.getId(), notification.getUser().getId(),
						notification.getRequest() == null ? null : notification.getRequest().getId(),
						notification.getMessage(), notification.isRead(),
						notification.getCreatedAt()))
				.toList();
	}

	@Transactional
	public void markNotificationRead(long notificationId, AuthenticatedUser user) {
		Notification notification = notificationRepository.findById(notificationId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));
		if (!notification.getUser().getId().equals(user.id())) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found");
		}
		notification.setRead(true);
	}

	@Transactional
	public void markAllNotificationsRead(AuthenticatedUser user) {
		for (Notification notification : notificationRepository.findAllByUser_IdOrderByCreatedAtDesc(user.id())) {
			notification.setRead(true);
		}
	}
}
