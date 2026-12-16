package com.example.servicehub.service;

import java.time.Year;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import jakarta.persistence.EntityManager;

import com.example.servicehub.dto.CreateServiceRequestRequest;
import com.example.servicehub.dto.ServiceRequestResponse;
import com.example.servicehub.entity.AssignmentHistory;
import com.example.servicehub.entity.Category;
import com.example.servicehub.entity.Notification;
import com.example.servicehub.entity.RequestPriority;
import com.example.servicehub.entity.RequestStatus;
import com.example.servicehub.entity.ServiceRequest;
import com.example.servicehub.entity.StatusHistory;
import com.example.servicehub.entity.User;
import com.example.servicehub.repository.AssignmentHistoryRepository;
import com.example.servicehub.repository.CategoryRepository;
import com.example.servicehub.repository.NotificationRepository;
import com.example.servicehub.repository.ServiceRequestRepository;
import com.example.servicehub.repository.StatusHistoryRepository;
import com.example.servicehub.repository.UserRepository;
import com.example.servicehub.security.AuthenticatedUser;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ServiceRequestService {

	private final CategoryRepository categoryRepository;
	private final ServiceRequestRepository serviceRequestRepository;
	private final AssignmentHistoryRepository assignmentHistoryRepository;
	private final StatusHistoryRepository statusHistoryRepository;
	private final UserRepository userRepository;
	private final NotificationRepository notificationRepository;
	private final EntityManager entityManager;

	public ServiceRequestService(
			CategoryRepository categoryRepository,
			ServiceRequestRepository serviceRequestRepository,
			AssignmentHistoryRepository assignmentHistoryRepository,
			StatusHistoryRepository statusHistoryRepository,
			UserRepository userRepository,
			NotificationRepository notificationRepository,
			EntityManager entityManager) {
		this.categoryRepository = categoryRepository;
		this.serviceRequestRepository = serviceRequestRepository;
		this.assignmentHistoryRepository = assignmentHistoryRepository;
		this.statusHistoryRepository = statusHistoryRepository;
		this.userRepository = userRepository;
		this.notificationRepository = notificationRepository;
		this.entityManager = entityManager;
	}

	@Transactional(readOnly = true)
	public List<ServiceRequestResponse> findAll(AuthenticatedUser user) {
		List<ServiceRequest> requests = switch (user.role()) {
			case "ADMIN" -> serviceRequestRepository.findAll();
			case "AGENT" -> serviceRequestRepository.findAllByAssignedAgent_Id(user.id());
			case "USER" -> serviceRequestRepository.findAllByRequester_Id(user.id());
			default -> throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Role cannot access requests");
		};
		return requests.stream()
				.map(this::toResponse)
				.toList();
	}

	@Transactional(readOnly = true)
	public ServiceRequestResponse findById(long id, AuthenticatedUser user) {
		ServiceRequest serviceRequest = findRequest(id);
		if (!canAccess(serviceRequest, user)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Request not found");
		}
		return toResponse(serviceRequest);
	}

	@Transactional
	public ServiceRequestResponse create(CreateServiceRequestRequest request, AuthenticatedUser user) {
		if (!"USER".equals(user.role())) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only users can create requests");
		}
		Category category = categoryRepository.findById(request.categoryId())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
		User requester = loadActiveUser(user.id());
		RequestPriority priority = request.priority() == null ? RequestPriority.MEDIUM : request.priority();

		ServiceRequest serviceRequest = new ServiceRequest(
				generateReferenceNumber(),
				request.title(),
				request.description(),
				category,
				priority,
				requester);
		serviceRequestRepository.saveAndFlush(serviceRequest);
		entityManager.refresh(serviceRequest);

		statusHistoryRepository.save(new StatusHistory(
				serviceRequest,
				null,
				serviceRequest.getStatus().name(),
				requester,
				null));

		return toResponse(serviceRequest);
	}

	@Transactional
	public ServiceRequestResponse updateStatus(long id, RequestStatus newStatus, AuthenticatedUser user) {
		ServiceRequest serviceRequest = findRequest(id);
		if (!"ADMIN".equals(user.role())
				&& !("AGENT".equals(user.role())
						&& serviceRequest.getAssignedAgent() != null
						&& serviceRequest.getAssignedAgent().getId().equals(user.id()))) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not allowed to change this request status");
		}
		if (serviceRequest.getStatus() == newStatus) {
			return toResponse(serviceRequest);
		}

		User changedBy = loadActiveUser(user.id());
		RequestStatus oldStatus = serviceRequest.getStatus();
		LocalDateTime changedAt = LocalDateTime.now();

		serviceRequest.setStatus(newStatus);
		serviceRequest.setResolvedAt(newStatus == RequestStatus.RESOLVED
				? changedAt
				: newStatus == RequestStatus.CLOSED ? serviceRequest.getResolvedAt() : null);
		serviceRequest.setClosedAt(newStatus == RequestStatus.CLOSED ? changedAt : null);
		entityManager.flush();
		entityManager.refresh(serviceRequest);

		statusHistoryRepository.save(new StatusHistory(
				serviceRequest,
				oldStatus.name(),
				newStatus.name(),
				changedBy,
				null));
		notificationRepository.save(new Notification(
				serviceRequest.getRequester(),
				serviceRequest,
				"Your request is now " + newStatus.name().replace('_', ' ') + "."));

		return toResponse(serviceRequest);
	}

	@Transactional
	public ServiceRequestResponse assignAgent(long requestId, long agentId, AuthenticatedUser actor) {
		if (!"ADMIN".equals(actor.role())) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only admins can assign agents");
		}

		ServiceRequest serviceRequest = findRequest(requestId);
		User agent = userRepository.findByIdAndActiveTrue(agentId)
				.filter(candidate -> "AGENT".equals(candidate.getRole().getName()))
				.orElseThrow(() -> new ResponseStatusException(
						HttpStatus.NOT_FOUND, "Active agent not found"));
		User assignedBy = loadActiveUser(actor.id());
		if (!"ADMIN".equals(assignedBy.getRole().getName())) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only admins can assign agents");
		}

		User previousAgent = serviceRequest.getAssignedAgent();
		if (previousAgent != null && previousAgent.getId().equals(agent.getId())) {
			return toResponse(serviceRequest);
		}

		serviceRequest.setAssignedAgent(agent);
		if (serviceRequest.getStatus() == RequestStatus.OPEN) {
			serviceRequest.setStatus(RequestStatus.ASSIGNED);
		}
		assignmentHistoryRepository.save(new AssignmentHistory(
				serviceRequest,
				previousAgent,
				agent,
				assignedBy));
		entityManager.flush();
		entityManager.refresh(serviceRequest);
		if (previousAgent == null && serviceRequest.getStatus() == RequestStatus.ASSIGNED) {
			statusHistoryRepository.save(new StatusHistory(
					serviceRequest,
					"OPEN",
					"ASSIGNED",
					assignedBy,
					"Assigned to " + agent.getFullName()));
		}
		notificationRepository.save(new Notification(
				serviceRequest.getRequester(),
				serviceRequest,
				"Your request was assigned to " + agent.getFullName() + "."));

		return toResponse(serviceRequest);
	}

	private ServiceRequest findRequest(long id) {
		return serviceRequestRepository.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Request not found"));
	}

	private boolean canAccess(ServiceRequest serviceRequest, AuthenticatedUser user) {
		return switch (user.role()) {
			case "ADMIN" -> true;
			case "USER" -> serviceRequest.getRequester().getId().equals(user.id());
			case "AGENT" -> serviceRequest.getAssignedAgent() != null
					&& serviceRequest.getAssignedAgent().getId().equals(user.id());
			default -> false;
		};
	}

	private User loadActiveUser(Long id) {
		return userRepository.findByIdAndActiveTrue(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authenticated user is inactive"));
	}

	private String generateReferenceNumber() {
		String suffix = UUID.randomUUID().toString()
				.replace("-", "")
				.substring(0, 12)
				.toUpperCase(Locale.ROOT);
		return "SR-" + Year.now().getValue() + "-" + suffix;
	}

	private ServiceRequestResponse toResponse(ServiceRequest serviceRequest) {
		Long assignedAgentId = serviceRequest.getAssignedAgent() == null
				? null
				: serviceRequest.getAssignedAgent().getId();
		return new ServiceRequestResponse(
				serviceRequest.getId(),
				serviceRequest.getReferenceNumber(),
				serviceRequest.getTitle(),
				serviceRequest.getDescription(),
				serviceRequest.getCategory().getId(),
				serviceRequest.getPriority(),
				serviceRequest.getStatus(),
				serviceRequest.getRequester().getId(),
				assignedAgentId,
				serviceRequest.getDueAt(),
				serviceRequest.getResolvedAt(),
				serviceRequest.getClosedAt(),
				serviceRequest.getCreatedAt(),
				serviceRequest.getUpdatedAt());
	}
}
