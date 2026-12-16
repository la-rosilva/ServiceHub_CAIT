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
@Table(name = "notifications")
public class Notification {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "user_id", nullable = false)
	private User user;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "request_id")
	private ServiceRequest request;

	@Column(nullable = false, length = 255)
	private String message;

	@Column(name = "is_read", nullable = false)
	private boolean read;

	@Column(name = "created_at", nullable = false, insertable = false, updatable = false)
	private LocalDateTime createdAt;

	protected Notification() {
	}

	public Notification(User user, ServiceRequest request, String message) {
		this.user = user;
		this.request = request;
		this.message = message;
		this.read = false;
	}

	public Long getId() { return id; }
	public User getUser() { return user; }
	public ServiceRequest getRequest() { return request; }
	public String getMessage() { return message; }
	public boolean isRead() { return read; }
	public void setRead(boolean read) { this.read = read; }
	public LocalDateTime getCreatedAt() { return createdAt; }
}
