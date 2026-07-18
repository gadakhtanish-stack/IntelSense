package com.intelsense.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RealtimePredictionMessage {
    private Long predictionId;
    private Long reviewId;
    private String sentiment;
    private Double confidence;
    private String modelName;
    private String action; // CREATED, UPDATED
    private LocalDateTime timestamp;
}
