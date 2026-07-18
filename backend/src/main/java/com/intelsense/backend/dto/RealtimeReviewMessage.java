package com.intelsense.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RealtimeReviewMessage {
    private Long reviewId;
    private Long userId;
    private String productName;
    private String reviewText;
    private Integer rating;
    private String action; // CREATE, UPDATE, DELETE
    private LocalDateTime timestamp;
    private String userName;
}
