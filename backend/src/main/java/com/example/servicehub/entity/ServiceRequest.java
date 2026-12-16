package com.example.servicehub.entity;

import java.time.LocalDateTime;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "service_requests")
public class ServiceRequest {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "reference_no", nullable = false, unique = true, length = 20)
	private String referenceNumber;

	@Column(nullable = false, length = 150)
	private String title;

	@JdbcTypeCode(SqlTypes.LONGVARCHAR)
	@Column(nullable = false, columnDefinition = "TEXT")
	private String description;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "category_id", nullable = false)
	private Category category;

	@Enumerated(EnumType.STRING)
	@JdbcTypeCode(SqlTypes.CHAR)
	@Column(nullable = false, columnDefinition = "ENUM('LOW','MEDIUM','HIGH','URGENT')")
	private RequestPriority priority;

	@Enumerated(EnumType.STRING)
	@JdbcTypeCode(SqlTypes.CHAR)
	@Column(nullable = false, columnDefinition = "ENUM('OPEN','ASSIGNED','IN_PROGRESS','ON_HOLD','RESOLVED','CLOSED','REOPENED','CANCELLED')")
	private RequestStatus status;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "requester_id", nullable = false)
	private User requester;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "assigned_agent_id")
	private User assignedAgent;

	@Column(name = "due_at")
	private LocalDateTime dueAt;

	@Column(name = "resolved_at")
	private LocalDateTime resolvedAt;

	@Column(name = "closed_at")
	private LocalDateTime closedAt;

	@Column(name = "created_at", nullable = false, insertable = false, updatable = false)
	private LocalDateTime createdAt;

	@Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
	private LocalDateTime updatedAt;

	protected ServiceRequest() {
	}

	public ServiceRequest(
			String referenceNumber,
			String title,
			String description,
			Category category,
			RequestPriority priority,
			User requester) {
		this.referenceNumber = referenceNumber;
		this.title = title;
		this.description = description;
		this.category = category;
		this.priority = priority;
		this.status = RequestStatus.OPEN;
		this.requester = requester;
		this.dueAt = LocalDateTime.now().plusHours(category.getDefaultSlaHours());
	}

	public Long getId() {
		return id;
	}

	public String getReferenceNumber() {
		return referenceNumber;
	}

	public String getTitle() {
		return title;
	}

	public String getDescription() {
		return description;
	}

	public Category getCategory() {
		return category;
	}

	public RequestPriority getPriority() {
		return priority;
	}

	public RequestStatus getStatus() {
		return status;
	}

	public void setStatus(RequestStatus status) {
		this.status = status;
	}

	public User getRequester() {
		return requester;
	}

	public User getAssignedAgent() {
		return assignedAgent;
	}

	public void setAssignedAgent(User assignedAgent) {
		this.assignedAgent = assignedAgent;
	}

	public LocalDateTime getDueAt() {
		return dueAt;
	}

	public LocalDateTime getResolvedAt() {
		return resolvedAt;
	}

	public void setResolvedAt(LocalDateTime resolvedAt) {
		this.resolvedAt = resolvedAt;
	}

	public LocalDateTime getClosedAt() {
		return closedAt;
	}

	public void setClosedAt(LocalDateTime closedAt) {
		this.closedAt = closedAt;
	}

	public LocalDateTime getCreatedAt() {
		return createdAt;
	}

	public LocalDateTime getUpdatedAt() {
		return updatedAt;
	}
}
