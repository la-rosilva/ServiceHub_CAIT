package com.example.servicehub.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "assignment_history")
public class AssignmentHistory {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "request_id", nullable = false)
	private ServiceRequest request;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "from_agent_id")
	private User fromAgent;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "to_agent_id", nullable = false)
	private User toAgent;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "assigned_by", nullable = false)
	private User assignedBy;

	@Column(name = "assigned_at", nullable = false, insertable = false, updatable = false)
	private LocalDateTime assignedAt;

	protected AssignmentHistory() {
	}

	public AssignmentHistory(ServiceRequest request, User fromAgent, User toAgent, User assignedBy) {
		this.request = request;
		this.fromAgent = fromAgent;
		this.toAgent = toAgent;
		this.assignedBy = assignedBy;
	}

	public Long getId() { return id; }
	public ServiceRequest getRequest() { return request; }
	public User getFromAgent() { return fromAgent; }
	public User getToAgent() { return toAgent; }
	public User getAssignedBy() { return assignedBy; }
	public LocalDateTime getAssignedAt() { return assignedAt; }
}
