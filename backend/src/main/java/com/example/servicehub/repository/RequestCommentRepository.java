package com.example.servicehub.repository;

import java.util.List;

import com.example.servicehub.entity.RequestComment;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RequestCommentRepository extends JpaRepository<RequestComment, Long> {
	List<RequestComment> findAllByRequest_IdOrderByCreatedAtAsc(Long requestId);
}
