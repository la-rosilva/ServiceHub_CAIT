package com.example.servicehub.repository;

import java.util.List;
import java.util.Optional;

import com.example.servicehub.entity.Attachment;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AttachmentRepository extends JpaRepository<Attachment, Long> {
	List<Attachment> findAllByRequest_IdOrderByUploadedAtAsc(Long requestId);

	Optional<Attachment> findByIdAndRequest_Id(Long id, Long requestId);
}
