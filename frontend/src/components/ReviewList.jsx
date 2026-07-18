import React, { useEffect, useState } from 'react';
import { useRealtimeReviews } from '../hooks/useWebSocket';
import { reviewAPI } from '../services/api';
import '../styles/ReviewList.css';

const ReviewList = () => {
  const [initialReviews, setInitialReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { reviews, isConnected } = useRealtimeReviews(initialReviews);

  useEffect(() => {
    loadReviews();
  }, []);

  const loadReviews = async () => {
    try {
      setLoading(true);
      const response = await reviewAPI.getAllReviews();
      setInitialReviews(response.data);
      setError(null);
    } catch (err) {
      setError('Failed to load reviews');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Are you sure you want to delete this review?')) {
      return;
    }

    try {
      await reviewAPI.deleteReview(reviewId);
      // Real-time update will handle the UI refresh
    } catch (err) {
      setError('Failed to delete review');
      console.error(err);
    }
  };

  if (loading) {
    return <div className="review-loading">Loading reviews...</div>;
  }

  return (
    <div className="review-list-container">
      <div className="review-list-header">
        <h2>Product Reviews</h2>
        <span className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
          {isConnected ? '🟢 Live' : '🔴 Offline'}
        </span>
      </div>

      {error && <div className="review-error">{error}</div>}

      {reviews.length === 0 ? (
        <div className="review-empty">No reviews found. Create one to get started!</div>
      ) : (
        <div className="review-grid">
          {reviews.map((review) => (
            <div key={review.id} className="review-card">
              <div className="review-header">
                <h3>{review.productName}</h3>
                <div className="review-rating">
                  {'⭐'.repeat(review.rating)}
                  <span className="rating-text">{review.rating}/5</span>
                </div>
              </div>
              <p className="review-text">{review.reviewText}</p>
              <div className="review-footer">
                <span className="review-author">by {review.email}</span>
                <span className="review-date">
                  {new Date(review.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="review-actions">
                <button
                  className="btn btn-delete"
                  onClick={() => handleDeleteReview(review.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReviewList;
