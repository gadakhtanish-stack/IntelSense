import SockJS from 'sockjs-client';
import Stomp from 'stompjs';

class WebSocketService {
  constructor() {
    this.stompClient = null;
    this.isConnected = false;
    this.subscribers = new Map();
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 3000;
  }

  /**
   * Connect to WebSocket server
   */
  connect() {
    return new Promise((resolve, reject) => {
      try {
        const socket = new SockJS('http://localhost:8080/ws/connect');
        this.stompClient = Stomp.over(socket);

        // Disable debug logging in production
        this.stompClient.debug = null;

        this.stompClient.connect(
          {},
          (frame) => {
            console.log('WebSocket connected:', frame);
            this.isConnected = true;
            this.reconnectAttempts = 0;
            resolve(frame);
          },
          (error) => {
            console.error('WebSocket connection error:', error);
            this.handleConnectionError(error);
            reject(error);
          }
        );
      } catch (error) {
        console.error('Failed to create WebSocket connection:', error);
        reject(error);
      }
    });
  }

  /**
   * Disconnect from WebSocket server
   */
  disconnect() {
    if (this.stompClient && this.isConnected) {
      this.stompClient.disconnect(() => {
        console.log('WebSocket disconnected');
        this.isConnected = false;
      });
    }
  }

  /**
   * Subscribe to a topic with a callback
   */
  subscribe(destination, callback) {
    if (!this.stompClient || !this.isConnected) {
      console.warn(`Not connected. Cannot subscribe to ${destination}`);
      return null;
    }

    const subscription = this.stompClient.subscribe(destination, (message) => {
      try {
        const data = JSON.parse(message.body);
        callback(data);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
        callback(message.body);
      }
    });

    // Store subscription for cleanup
    if (!this.subscribers.has(destination)) {
      this.subscribers.set(destination, []);
    }
    this.subscribers.get(destination).push(subscription);

    return subscription;
  }

  /**
   * Subscribe to review updates
   */
  subscribeToReviews(callback) {
    return this.subscribe('/topic/reviews', callback);
  }

  /**
   * Subscribe to prediction updates
   */
  subscribeToPredictions(callback) {
    return this.subscribe('/topic/predictions', callback);
  }

  /**
   * Subscribe to activity updates
   */
  subscribeToActivity(callback) {
    return this.subscribe('/topic/activity', callback);
  }

  /**
   * Send a message to a destination
   */
  send(destination, message) {
    if (!this.stompClient || !this.isConnected) {
      console.warn(`Not connected. Cannot send to ${destination}`);
      return false;
    }

    try {
      this.stompClient.send(destination, {}, JSON.stringify(message));
      return true;
    } catch (error) {
      console.error('Error sending WebSocket message:', error);
      return false;
    }
  }

  /**
   * Create a new review via WebSocket
   */
  createReview(reviewData) {
    return this.send('/app/review/create', reviewData);
  }

  /**
   * Create a new prediction via WebSocket
   */
  createPrediction(predictionData) {
    return this.send('/app/prediction/create', predictionData);
  }

  /**
   * Send a ping for connection health check
   */
  ping() {
    return this.send('/app/ping', {});
  }

  /**
   * Unsubscribe from a specific subscription
   */
  unsubscribe(subscription) {
    if (subscription) {
      subscription.unsubscribe();
    }
  }

  /**
   * Unsubscribe from all subscriptions for a destination
   */
  unsubscribeFrom(destination) {
    if (this.subscribers.has(destination)) {
      const subscriptions = this.subscribers.get(destination);
      subscriptions.forEach((sub) => this.unsubscribe(sub));
      this.subscribers.delete(destination);
    }
  }

  /**
   * Check if connected
   */
  isConnectedToServer() {
    return this.isConnected;
  }

  /**
   * Handle connection errors with retry logic
   */
  handleConnectionError(error) {
    console.error('WebSocket error:', error);

    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(
        `Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`
      );

      setTimeout(() => {
        this.connect().catch(() => {
          this.handleConnectionError(error);
        });
      }, this.reconnectDelay);
    } else {
      console.error('Max reconnection attempts reached');
      this.isConnected = false;
    }
  }
}

// Create singleton instance
const webSocketService = new WebSocketService();

export default webSocketService;
