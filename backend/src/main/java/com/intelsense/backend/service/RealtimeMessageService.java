package com.intelsense.backend.service;

import com.intelsense.backend.dto.RealtimePredictionMessage;
import com.intelsense.backend.dto.RealtimeReviewMessage;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class RealtimeMessageService {

    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Broadcast a review message to all connected clients
     */
    public void broadcastReviewUpdate(RealtimeReviewMessage message) {
        messagingTemplate.convertAndSend("/topic/reviews", message);
    }

    /**
     * Broadcast a prediction message to all connected clients
     */
    public void broadcastPredictionUpdate(RealtimePredictionMessage message) {
        messagingTemplate.convertAndSend("/topic/predictions", message);
    }

    /**
     * Send a message to a specific user
     */
    public void sendToUser(String userId, String destination, Object message) {
        messagingTemplate.convertAndSendToUser(userId, destination, message);
    }

    /**
     * Broadcast activity update to all clients
     */
    public void broadcastActivityUpdate(String activity, Object data) {
        messagingTemplate.convertAndSend("/topic/activity", new ActivityUpdateMessage(activity, data));
    }

    private static class ActivityUpdateMessage {
        public String activity;
        public Object data;

        public ActivityUpdateMessage(String activity, Object data) {
            this.activity = activity;
            this.data = data;
        }
    }
}
