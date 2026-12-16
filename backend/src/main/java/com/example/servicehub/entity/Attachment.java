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
@Table(name = "attachments")
public class Attachment {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "request_id", nullable = false)
	private ServiceRequest request;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "comment_id")
	private RequestComment comment;

	@Column(name = "file_name", nullable = false, length = 255)
	private String fileName;

	@Column(name = "file_path", nullable = false, length = 500)
	private String filePath;

	@Column(name = "file_size")
	private Long fileSize;

	@Column(name = "content_type", length = 100)
	private String contentType;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "uploaded_by", nullable = false)
	private User uploadedBy;

	@Column(name = "uploaded_at", nullable = false, insertable = false, updatable = false)
	private LocalDateTime uploadedAt;

	protected Attachment() {
	}

	public Attachment(ServiceRequest request, String fileName, String filePath, Long fileSize,
			String contentType, User uploadedBy) {
		this.request = request;
		this.fileName = fileName;
		this.filePath = filePath;
		this.fileSize = fileSize;
		this.contentType = contentType;
		this.uploadedBy = uploadedBy;
	}

	public Long getId() { return id; }
	public ServiceRequest getRequest() { return request; }
	public Long getCommentId() { return comment == null ? null : comment.getId(); }
	public String getFileName() { return fileName; }
	public String getFilePath() { return filePath; }
	public Long getFileSize() { return fileSize; }
	public String getContentType() { return contentType; }
	public User getUploadedBy() { return uploadedBy; }
	public LocalDateTime getUploadedAt() { return uploadedAt; }
}
