package com.example.servicehub.service;

import java.nio.file.Path;

public record AttachmentContent(Path path, String contentType, String fileName) {
}
