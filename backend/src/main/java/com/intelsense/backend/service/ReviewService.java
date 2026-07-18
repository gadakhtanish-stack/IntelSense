package com.intelsense.backend.service;

import com.intelsense.backend.dto.ReviewRequest;
import com.intelsense.backend.dto.ReviewResponse;
import com.intelsense.backend.dto.RealtimeReviewMessage;
import com.intelsense.backend.entity.Review;
import com.intelsense.backend.entity.User;
import com.intelsense.backend.repository.ReviewRepository;
import com.intelsense.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReviewService {
    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final RealtimeMessageService realtimeMessageService;

    public ReviewResponse createReview(String email, ReviewRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Review review = new Review();
        review.setProductName(request.getProductName());
        review.setReviewText(request.getReviewText());
        review.setRating(request.getRating());
        review.setUser(user);
        Review saved = reviewRepository.save(review);

        // Broadcast real-time update
        RealtimeReviewMessage message = new RealtimeReviewMessage(
                saved.getId(),
                user.getId(),
                saved.getProductName(),
                saved.getReviewText(),
                saved.getRating(),
                "CREATE",
                LocalDateTime.now(),
                user.getFirstName() + " " + user.getLastName()
        );
        realtimeMessageService.broadcastReviewUpdate(message);

        return new ReviewResponse(saved.getId(), saved.getProductName(), saved.getReviewText(), saved.getRating(), user.getEmail(), saved.getCreatedAt());
    }

    public ReviewResponse updateReview(Long reviewId, ReviewRequest request, String email) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new RuntimeException("Review not found"));

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!review.getUser().getId().equals(user.getId())) {
            throw new RuntimeException("Unauthorized to update this review");
        }

        review.setProductName(request.getProductName());
        review.setReviewText(request.getReviewText());
        review.setRating(request.getRating());
        Review updated = reviewRepository.save(review);

        // Broadcast real-time update
        RealtimeReviewMessage message = new RealtimeReviewMessage(
                updated.getId(),
                user.getId(),
                updated.getProductName(),
                updated.getReviewText(),
                updated.getRating(),
                "UPDATE",
                LocalDateTime.now(),
                user.getFirstName() + " " + user.getLastName()
        );
        realtimeMessageService.broadcastReviewUpdate(message);

        return new ReviewResponse(updated.getId(), updated.getProductName(), updated.getReviewText(), updated.getRating(), user.getEmail(), updated.getCreatedAt());
    }

    public void deleteReview(Long reviewId, String email) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new RuntimeException("Review not found"));

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!review.getUser().getId().equals(user.getId())) {
            throw new RuntimeException("Unauthorized to delete this review");
        }

        // Broadcast deletion before deleting from DB
        RealtimeReviewMessage message = new RealtimeReviewMessage(
                reviewId,
                user.getId(),
                review.getProductName(),
                review.getReviewText(),
                review.getRating(),
                "DELETE",
                LocalDateTime.now(),
                user.getFirstName() + " " + user.getLastName()
        );
        realtimeMessageService.broadcastReviewUpdate(message);

        reviewRepository.deleteById(reviewId);
    }

    public List<ReviewResponse> getAllReviews() {
        return reviewRepository.findAll().stream()
                .map(review -> new ReviewResponse(review.getId(), review.getProductName(), review.getReviewText(), review.getRating(), review.getUser().getEmail(), review.getCreatedAt()))
                .collect(Collectors.toList());
    }

    public List<ReviewResponse> getReviewsByUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return reviewRepository.findByUserId(user.getId()).stream()
                .map(review -> new ReviewResponse(review.getId(), review.getProductName(), review.getReviewText(), review.getRating(), review.getUser().getEmail(), review.getCreatedAt()))
                .collect(Collectors.toList());
    }
}

