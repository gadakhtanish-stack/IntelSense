import React, { useState, useEffect } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import { reviewAPI } from '../services/api';
import webSocketService from '../services/webSocketService';
import '../styles/ReviewForm.css';

const ReviewForm = ({ onReviewCreated, existingReview = null, onUpdate = null }) => {
  const [formData, setFormData] = useState({
    productName: '',
    reviewText: '',
    rating: 5,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const { isConnected } = useWebSocket();

  useEffect(() => {
    if (existingReview) {
      setFormData({
        productName: existingReview.productName,
        reviewText: existingReview.reviewText,
        rating: existingReview.rating,
      });
    }
  }, [existingReview]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === 'rating' ? parseInt(value) : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      if (existingReview) {
        // Update existing review
        await reviewAPI.updateReview(existingReview.id, formData);
        setSuccess(true);
        if (onUpdate) onUpdate();
      } else {
        // Create new review
        const response = await reviewAPI.createReview(formData);
        
        // Broadcast via WebSocket
        if (isConnected) {
          webSocketService.createReview({
            reviewId: response.data.id,
            productName: formData.productName,
            reviewText: formData.reviewText,
            rating: formData.rating,
            timestamp: new Date().toISOString(),
          });
        }

        setSuccess(true);
        setFormData({ productName: '', reviewText: '', rating: 5 });

        if (onReviewCreated) {
          onReviewCreated(response.data);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save review');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="review-form-container">
      <h2>{existingReview ? 'Edit Review' : 'Create a New Review'}</h2>
      
      <form onSubmit={handleSubmit} className="review-form">
        {error && <div className="form-error">{error}</div>}
        {success && (
          <div className="form-success">
            {existingReview ? 'Review updated successfully!' : 'Review created successfully!'}
          </div>
        )}

        <div className="form-group">
          <label htmlFor="productName">Product Name *</label>
          <input
            type="text"
            id="productName"
            name="productName"
            value={formData.productName}
            onChange={handleChange}
            placeholder="Enter product name"
            required
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label htmlFor="rating">Rating *</label>
          <select
            id="rating"
            name="rating"
            value={formData.rating}
            onChange={handleChange}
            required
            disabled={loading}
          >
            <option value="1">1 - Poor</option>
            <option value="2">2 - Fair</option>
            <option value="3">3 - Good</option>
            <option value="4">4 - Very Good</option>
            <option value="5">5 - Excellent</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="reviewText">Review Text *</label>
          <textarea
            id="reviewText"
            name="reviewText"
            value={formData.reviewText}
            onChange={handleChange}
            placeholder="Write your detailed review here..."
            rows="6"
            required
            disabled={loading}
          />
        </div>

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading || !isConnected}
          >
            {loading ? 'Saving...' : 'Submit Review'}
          </button>
          {!isConnected && (
            <span className="connection-warning">
              ⚠️ Offline - Your review will be submitted when connection is restored
            </span>
          )}
        </div>
      </form>
    </div>
  );
};

export default ReviewForm;
