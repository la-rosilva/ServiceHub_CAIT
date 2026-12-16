package com.example.servicehub.entity;

import java.time.LocalDateTime;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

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
@Table(name = "request_comments")
public class RequestComment {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "request_id", nullable = false)
	private ServiceRequest request;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "author_id", nullable = false)
	private User author;

	@JdbcTypeCode(SqlTypes.LONGVARCHAR)
	@Column(nullable = false, columnDefinition = "TEXT")
	private String body;

	@Column(name = "is_internal", nullable = false)
	private boolean internal;

	@Column(name = "created_at", nullable = false, insertable = false, updatable = false)
	private LocalDateTime createdAt;

	protected RequestComment() {
	}

	public RequestComment(ServiceRequest request, User author, String body, boolean internal) {
		this.request = request;
		this.author = author;
		this.body = body;
		this.internal = internal;
	}

	public Long getId() { return id; }
	public ServiceRequest getRequest() { return request; }
	public User getAuthor() { return author; }
	public String getBody() { return body; }
	public boolean isInternal() { return internal; }
	public LocalDateTime getCreatedAt() { return createdAt; }
}
