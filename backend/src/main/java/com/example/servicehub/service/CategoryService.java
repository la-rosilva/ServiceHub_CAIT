package com.example.servicehub.service;

import java.util.List;

import com.example.servicehub.dto.CategoryResponse;
import com.example.servicehub.repository.CategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoryService {

	private final CategoryRepository categoryRepository;

	public CategoryService(CategoryRepository categoryRepository) {
		this.categoryRepository = categoryRepository;
	}

	@Transactional(readOnly = true)
	public List<CategoryResponse> findAll() {
		return categoryRepository.findAll().stream()
				.map(category -> new CategoryResponse(
						category.getId(),
						category.getName(),
						category.getDescription(),
						category.getDefaultSlaHours(),
						category.isActive()))
				.toList();
	}
}
