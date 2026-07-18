import webSocketService from './webSocketService';

class EditingSessionService {
  constructor() {
    this.activeSessions = new Map();
    this.editingUsers = new Map();
    this.subscribers = new Map();
  }

  /**
   * Start an editing session for a review
   */
  startEditingSession(reviewId, userId, userName) {
    const sessionId = `${reviewId}-${Date.now()}`;
    const session = {
      id: sessionId,
      reviewId,
      userId,
      userName,
      startTime: new Date(),
      version: 1,
    };

    this.activeSessions.set(sessionId, session);

    // Notify others
    this.broadcastEditingSessionStart({
      reviewId,
      userId,
      userName,
      sessionId,
      action: 'SESSION_START',
    });

    return sessionId;
  }

  /**
   * End an editing session
   */
  endEditingSession(sessionId) {
    const session = this.activeSessions.get(sessionId);
    if (!session) return;

    this.activeSessions.delete(sessionId);

    // Notify others
    this.broadcastEditingSessionEnd({
      reviewId: session.reviewId,
      userId: session.userId,
      sessionId,
      action: 'SESSION_END',
    });
  }

  /**
   * Get active editors for a review
   */
  getActiveEditorsForReview(reviewId) {
    const editors = [];
    this.activeSessions.forEach((session) => {
      if (session.reviewId === reviewId) {
        editors.push({
          userId: session.userId,
          userName: session.userName,
          startTime: session.startTime,
        });
      }
    });
    return editors;
  }

  /**
   * Check if a review is being edited
   */
  isReviewBeingEdited(reviewId) {
    for (const session of this.activeSessions.values()) {
      if (session.reviewId === reviewId) {
        return true;
      }
    }
    return false;
  }

  /**
   * Broadcast editing changes
   */
  broadcastEditChange(reviewId, changes, version) {
    const message = {
      reviewId,
      changes,
      version,
      timestamp: new Date().toISOString(),
      action: 'EDIT_CHANGE',
    };

    webSocketService.send('/app/edit/change', message);
    this.notifySubscribers(`review-${reviewId}`, message);
  }

  /**
   * Subscribe to changes for a specific review
   */
  subscribeToReviewChanges(reviewId, callback) {
    const key = `review-${reviewId}`;
    if (!this.subscribers.has(key)) {
      this.subscribers.set(key, []);
    }
    this.subscribers.get(key).push(callback);

    return () => {
      const callbacks = this.subscribers.get(key);
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    };
  }

  /**
   * Notify subscribers
   */
  notifySubscribers(key, data) {
    if (this.subscribers.has(key)) {
      this.subscribers.get(key).forEach((callback) => {
        try {
          callback(data);
        } catch (error) {
          console.error('Error in subscriber callback:', error);
        }
      });
    }
  }

  /**
   * Broadcast session start
   */
  broadcastEditingSessionStart(data) {
    webSocketService.send('/app/editing/session-start', data);
  }

  /**
   * Broadcast session end
   */
  broadcastEditingSessionEnd(data) {
    webSocketService.send('/app/editing/session-end', data);
  }

  /**
   * Clear all sessions (for cleanup)
   */
  clearAllSessions() {
    this.activeSessions.clear();
    this.editingUsers.clear();
  }
}

// Create singleton instance
const editingSessionService = new EditingSessionService();

export default editingSessionService;
