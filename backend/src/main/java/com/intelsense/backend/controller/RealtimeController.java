package com.intelsense.backend.controller;

import com.intelsense.backend.dto.RealtimePredictionMessage;
import com.intelsense.backend.dto.RealtimeReviewMessage;
import com.intelsense.backend.service.RealtimeMessageService;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.messaging.simp.annotation.SubscribeMapping;
import org.springframework.stereotype.Controller;

import java.time.LocalDateTime;

@Controller
@RequiredArgsConstructor
public class RealtimeController {

    private final RealtimeMessageService realtimeMessageService;

    /**
     * Handle incoming review messages and broadcast to all subscribers
     */
    @MessageMapping("/review/create")
    @SendTo("/topic/reviews")
    public RealtimeReviewMessage handleReviewCreate(RealtimeReviewMessage message) {
        message.setTimestamp(LocalDateTime.now());
        message.setAction("CREATE");
        return message;
    }

    /**
     * Handle incoming prediction messages and broadcast to all subscribers
     */
    @MessageMapping("/prediction/create")
    @SendTo("/topic/predictions")
    public RealtimePredictionMessage handlePredictionCreate(RealtimePredictionMessage message) {
        message.setTimestamp(LocalDateTime.now());
        message.setAction("CREATED");
        return message;
    }

    /**
     * Subscribe to review updates
     */
    @SubscribeMapping("/topic/reviews")
    public String subscribeReviews() {
        return "Connected to review updates";
    }

    /**
     * Subscribe to prediction updates
     */
    @SubscribeMapping("/topic/predictions")
    public String subscribePredictions() {
        return "Connected to prediction updates";
    }

    /**
     * Subscribe to activity updates
     */
    @SubscribeMapping("/topic/activity")
    public String subscribeActivity() {
        return "Connected to activity updates";
    }

    /**
     * Ping endpoint for connection health check
     */
    @MessageMapping("/ping")
    @SendTo("/topic/pong")
    public String handlePing() {
        return "PONG";
    }
}
