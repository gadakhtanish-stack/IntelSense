import { useEffect, useRef, useState } from 'react';
import webSocketService from '../services/webSocketService';

/**
 * Hook to use WebSocket connection
 */
export const useWebSocket = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);
  const connectionAttempted = useRef(false);

  useEffect(() => {
    if (connectionAttempted.current) return;
    connectionAttempted.current = true;

    const connectWebSocket = async () => {
      try {
        await webSocketService.connect();
        setIsConnected(true);
        setError(null);
      } catch (err) {
        setError(err.message);
        setIsConnected(false);
      }
    };

    connectWebSocket();

    return () => {
      webSocketService.disconnect();
      setIsConnected(false);
    };
  }, []);

  return { isConnected, error };
};

/**
 * Hook to subscribe to review updates
 */
export const useReviewUpdates = (callback) => {
  const subscriptionRef = useRef(null);
  const { isConnected } = useWebSocket();

  useEffect(() => {
    if (isConnected && callback) {
      subscriptionRef.current = webSocketService.subscribeToReviews(callback);
    }

    return () => {
      if (subscriptionRef.current) {
        webSocketService.unsubscribe(subscriptionRef.current);
      }
    };
  }, [isConnected, callback]);

  return subscriptionRef.current;
};

/**
 * Hook to subscribe to prediction updates
 */
export const usePredictionUpdates = (callback) => {
  const subscriptionRef = useRef(null);
  const { isConnected } = useWebSocket();

  useEffect(() => {
    if (isConnected && callback) {
      subscriptionRef.current = webSocketService.subscribeToPredictions(callback);
    }

    return () => {
      if (subscriptionRef.current) {
        webSocketService.unsubscribe(subscriptionRef.current);
      }
    };
  }, [isConnected, callback]);

  return subscriptionRef.current;
};

/**
 * Hook to subscribe to activity updates
 */
export const useActivityUpdates = (callback) => {
  const subscriptionRef = useRef(null);
  const { isConnected } = useWebSocket();

  useEffect(() => {
    if (isConnected && callback) {
      subscriptionRef.current = webSocketService.subscribeToActivity(callback);
    }

    return () => {
      if (subscriptionRef.current) {
        webSocketService.unsubscribe(subscriptionRef.current);
      }
    };
  }, [isConnected, callback]);

  return subscriptionRef.current;
};

/**
 * Hook to handle real-time reviews with local state
 */
export const useRealtimeReviews = (initialReviews = []) => {
  const [reviews, setReviews] = useState(initialReviews);
  const { isConnected } = useWebSocket();

  useReviewUpdates((message) => {
    if (message.action === 'CREATE') {
      setReviews((prev) => [
        {
          id: message.reviewId,
          productName: message.productName,
          reviewText: message.reviewText,
          rating: message.rating,
          email: message.userName,
          createdAt: message.timestamp,
        },
        ...prev,
      ]);
    } else if (message.action === 'UPDATE') {
      setReviews((prev) =>
        prev.map((review) =>
          review.id === message.reviewId
            ? {
                ...review,
                productName: message.productName,
                reviewText: message.reviewText,
                rating: message.rating,
              }
            : review
        )
      );
    } else if (message.action === 'DELETE') {
      setReviews((prev) => prev.filter((review) => review.id !== message.reviewId));
    }
  });

  return { reviews, isConnected };
};

/**
 * Hook to handle real-time predictions with local state
 */
export const useRealtimePredictions = (initialPredictions = []) => {
  const [predictions, setPredictions] = useState(initialPredictions);
  const { isConnected } = useWebSocket();

  usePredictionUpdates((message) => {
    if (message.action === 'CREATED' || message.action === 'UPDATED') {
      setPredictions((prev) => {
        const exists = prev.find((p) => p.id === message.predictionId);
        if (exists) {
          return prev.map((p) =>
            p.id === message.predictionId
              ? {
                  id: message.predictionId,
                  reviewId: message.reviewId,
                  sentiment: message.sentiment,
                  confidence: message.confidence,
                  modelName: message.modelName,
                  timestamp: message.timestamp,
                }
              : p
          );
        }
        return [
          {
            id: message.predictionId,
            reviewId: message.reviewId,
            sentiment: message.sentiment,
            confidence: message.confidence,
            modelName: message.modelName,
            timestamp: message.timestamp,
          },
          ...prev,
        ];
      });
    }
  });

  return { predictions, isConnected };
};
