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
@Table(name = "status_history")
public class StatusHistory {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "request_id", nullable = false)
	private ServiceRequest request;

	@Column(name = "old_status", length = 20)
	private String oldStatus;

	@Column(name = "new_status", nullable = false, length = 20)
	private String newStatus;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "changed_by", nullable = false)
	private User changedBy;

	@Column(length = 255)
	private String note;

	@Column(name = "changed_at", nullable = false, insertable = false, updatable = false)
	private LocalDateTime changedAt;

	protected StatusHistory() {
	}

	public StatusHistory(ServiceRequest request, String oldStatus, String newStatus, User changedBy, String note) {
		this.request = request;
		this.oldStatus = oldStatus;
		this.newStatus = newStatus;
		this.changedBy = changedBy;
		this.note = note;
	}

	public Long getId() { return id; }
	public ServiceRequest getRequest() { return request; }
	public String getOldStatus() { return oldStatus; }
	public String getNewStatus() { return newStatus; }
	public User getChangedBy() { return changedBy; }
	public String getNote() { return note; }
	public LocalDateTime getChangedAt() { return changedAt; }
}
