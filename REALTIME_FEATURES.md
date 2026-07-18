# IntelSense Real-Time Features Documentation

This document provides a comprehensive guide to the real-time features implemented in IntelSense.

## Overview

IntelSense now includes a complete real-time system powered by WebSockets with the following features:

1. **Live Review Updates** - Instant review creation, editing, and deletion across all clients
2. **Real-time Predictions** - Live sentiment analysis prediction updates
3. **Live Editing Sessions** - Concurrent editing support with conflict detection
4. **Optimistic Updates** - Client-side optimistic updates with automatic rollback on conflict
5. **Event Streaming** - Complete audit trail and event log
6. **Real-time Notifications** - Instant notifications for all users
7. **Activity Tracking** - Track user activity and editing sessions

## Architecture

### Backend Components

#### 1. WebSocket Configuration (`WebSocketConfig.java`)
- Configures STOMP messaging over WebSocket
- Enables simple message broker
- Registers endpoints at `/ws/connect`

#### 2. Real-time Message Service (`RealtimeMessageService.java`)
- Handles broadcasting of review updates
- Broadcasts prediction changes
- Sends user-specific notifications
- Broadcasts activity updates

#### 3. Real-time Controller (`RealtimeController.java`)
- Exposes WebSocket message handlers
- Routes incoming messages to appropriate handlers
- Manages subscriptions

#### 4. Enhanced Review Service (`ReviewService.java`)
- Integrates real-time broadcasting into CRUD operations
- Broadcasts changes immediately after DB operations
- Supports versioning for conflict detection

### Frontend Components

#### 1. WebSocket Service (`webSocketService.js`)
- Manages WebSocket connections
- Handles STOMP client setup
- Provides subscription management
- Implements automatic reconnection logic

#### 2. React Hooks (`useWebSocket.js`, `useEditingSession.js`)
- `useWebSocket()` - Manages WebSocket connection lifecycle
- `useReviewUpdates()` - Subscribe to review updates
- `usePredictionUpdates()` - Subscribe to prediction updates
- `useActivityUpdates()` - Subscribe to activity updates
- `useRealtimeReviews()` - Real-time review list with auto-sync
- `useRealtimePredictions()` - Real-time predictions with auto-sync
- `useEditingSession()` - Manage concurrent editing sessions
- `useOptimisticUpdate()` - Handle optimistic updates
- `useSyncChanges()` - Sync changes to server

#### 3. Components
- `ReviewList.jsx` - Displays real-time updated review list
- `ReviewForm.jsx` - Form for creating reviews with real-time sync

#### 4. Services
- `editingSessionService.js` - Manages concurrent editing sessions
- `conflictResolutionService.js` - Handles conflict detection and resolution
- `api.js` - REST API client for backend communication

## Database Schema

### New Tables for Real-time Support

1. **audit_logs** - Complete audit trail of all changes
2. **active_sessions** - Track user sessions
3. **collaboration_sessions** - Manage concurrent editing
4. **notifications** - Real-time alerts
5. **event_stream** - Event log for synchronization
6. **change_tracker** - Track changes for optimistic locking

See [database/migrations/README.md](database/migrations/README.md) for detailed schema information.

## Usage Guide

### Backend Setup

#### 1. Add WebSocket Dependencies
Dependencies are already added to `pom.xml`:
```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-websocket</artifactId>
</dependency>
```

#### 2. Run Database Migrations
```bash
cd database/migrations
./run-migrations.sh
```

Or manually:
```bash
mysql -h localhost -u root -p intelsense_db < V1__Initial_Schema.sql
mysql -h localhost -u root -p intelsense_db < V2__Add_Realtime_Support.sql
mysql -h localhost -u root -p intelsense_db < V3__Add_Notifications_and_Events.sql
```

#### 3. Start Backend
```bash
cd backend
mvn clean install
mvn spring-boot:run
```

The backend will start on `http://localhost:8080` with WebSocket available at `ws://localhost:8080/ws/connect`

### Frontend Setup

#### 1. Install Dependencies
```bash
cd frontend
npm install
```

#### 2. Start Development Server
```bash
npm run dev
```

Frontend will be available at `http://localhost:5173`

## Real-time Features Usage

### 1. Review Updates

Reviews are automatically synced in real-time across all connected clients.

```jsx
import ReviewList from './components/ReviewList';
import ReviewForm from './components/ReviewForm';

function App() {
  return (
    <>
      <ReviewForm />
      <ReviewList />
    </>
  );
}
```

The `ReviewList` component automatically:
- Displays all reviews
- Updates in real-time when new reviews are created
- Updates when reviews are edited
- Removes reviews when deleted
- Shows connection status

### 2. Live Editing Sessions

Manage concurrent editing with conflict detection:

```jsx
import { useEditingSession, useOptimisticUpdate } from './hooks/useEditingSession';

function ReviewEditor({ reviewId, userId, userName, initialData }) {
  const { isBeingEdited, activeEditors, broadcastEdit } = useEditingSession(
    reviewId,
    userId,
    userName
  );
  
  const { data, updateOptimistic, conflict, resolveConflict } = useOptimisticUpdate(
    reviewId,
    initialData
  );

  const handleChange = (field, value) => {
    updateOptimistic({ [field]: value });
    broadcastEdit({ [field]: value }, data.version + 1);
  };

  return (
    <div>
      <p>Active editors: {activeEditors.map(e => e.userName).join(', ')}</p>
      
      {conflict && (
        <div>
          <p>Conflict detected!</p>
          <button onClick={() => resolveConflict('local')}>Keep my changes</button>
          <button onClick={() => resolveConflict('remote')}>Use their changes</button>
        </div>
      )}
      
      {/* Form fields */}
    </div>
  );
}
```

### 3. Optimistic Updates

Updates are applied locally immediately, then synced with server:

```jsx
const { data, updateOptimistic, commitUpdate, rollbackUpdate } = useOptimisticUpdate(
  reviewId,
  initialData
);

const handleSubmit = async (changes) => {
  // Apply update locally
  const update = updateOptimistic(changes);
  
  try {
    // Sync with server
    await reviewAPI.updateReview(reviewId, changes);
    // Commit the update
    update.commit();
  } catch (error) {
    // Rollback on error
    update.rollback();
    console.error('Update failed:', error);
  }
};
```

### 4. Subscription to Updates

Subscribe to specific topics:

```jsx
import { useReviewUpdates, usePredictionUpdates } from './hooks/useWebSocket';

function Dashboard() {
  const [reviews, setReviews] = useState([]);
  const [predictions, setPredictions] = useState([]);

  useReviewUpdates((message) => {
    console.log('Review update:', message);
    if (message.action === 'CREATE') {
      setReviews(prev => [message, ...prev]);
    }
  });

  usePredictionUpdates((message) => {
    console.log('Prediction update:', message);
    setPredictions(prev => [message, ...prev]);
  });

  return (
    <div>
      {/* Render reviews and predictions */}
    </div>
  );
}
```

## WebSocket Message Types

### Review Messages
```json
{
  "reviewId": 123,
  "userId": 456,
  "productName": "Product Name",
  "reviewText": "Review content",
  "rating": 5,
  "action": "CREATE|UPDATE|DELETE",
  "timestamp": "2024-01-01T00:00:00",
  "userName": "User Name"
}
```

### Prediction Messages
```json
{
  "predictionId": 789,
  "reviewId": 123,
  "sentiment": "POSITIVE|NEGATIVE|NEUTRAL",
  "confidence": 0.95,
  "modelName": "Model v1",
  "action": "CREATED|UPDATED",
  "timestamp": "2024-01-01T00:00:00"
}
```

### Activity Messages
```json
{
  "activity": "USER_ONLINE|EDITING_REVIEW|SUBMITTED_REVIEW",
  "data": { /* context data */ },
  "timestamp": "2024-01-01T00:00:00"
}
```

## Conflict Resolution Strategies

The `ConflictResolutionService` handles conflicts in concurrent editing:

### 1. Server Priority (Default)
```javascript
const result = conflictResolutionService.applyServerVersion(entityId, version, data);
if (result.hasConflict) {
  // Server version takes precedence
  console.log('Server data:', result.serverData);
}
```

### 2. Three-Way Merge
```javascript
const merged = conflictResolutionService.threeWayMerge(baseVersion, localChanges, remoteChanges);
if (merged.hasConflict) {
  // Handle conflicts
  console.log('Conflicts:', merged.conflicts);
}
```

### 3. Optimistic Update with Rollback
```javascript
const update = conflictResolutionService.optimisticUpdate(entityId, changes);
// Later if needed:
update.rollback(); // Revert to previous state
update.commit();   // Confirm the update
```

## Error Handling

### Connection Errors
WebSocket automatically reconnects up to 5 times with exponential backoff:
```javascript
// Connection status
const { isConnected, error } = useWebSocket();

if (!isConnected) {
  // Show offline UI
  console.log('Connection lost. Retrying...');
}
```

### Sync Failures
Pending changes are stored locally and retry on reconnection:
```javascript
const { isSyncing, syncError, sync } = useSyncChanges(entityId, async (changes) => {
  await reviewAPI.updateReview(id, changes);
});

if (syncError) {
  console.error('Sync failed:', syncError);
}
```

## Performance Optimization

### 1. Message Filtering
Only subscribe to relevant topics to reduce network traffic.

### 2. Batch Updates
Group multiple changes before sending:
```javascript
const [pendingChanges, setPendingChanges] = useState({});

const addChange = (field, value) => {
  setPendingChanges(prev => ({ ...prev, [field]: value }));
};

const flushChanges = async () => {
  await reviewAPI.updateReview(id, pendingChanges);
  setPendingChanges({});
};
```

### 3. Debounced Broadcasting
Avoid flooding network with frequent small updates:
```javascript
import { debounce } from 'lodash';

const broadcastDebounced = debounce((changes) => {
  editingSessionService.broadcastEditChange(reviewId, changes, version);
}, 500);
```

## Monitoring and Debugging

### 1. Enable Debug Logging
```javascript
import webSocketService from './services/webSocketService';

// In development
webSocketService.stompClient.debug = (message) => {
  console.log('[WS]', message);
};
```

### 2. Monitor Sessions
```javascript
import editingSessionService from './services/editingSessionService';

// Get active editors
const editors = editingSessionService.getActiveEditorsForReview(reviewId);
console.log('Active editors:', editors);

// Check if being edited
const isEditing = editingSessionService.isReviewBeingEdited(reviewId);
```

### 3. Network Inspection
Use browser DevTools > Network > WS to monitor WebSocket traffic:
- Check frame messages
- Monitor subscription patterns
- Track message frequency

## Testing

### Unit Tests for Services
```bash
# Test WebSocket service
npm test -- webSocketService.test.js

# Test conflict resolution
npm test -- conflictResolutionService.test.js
```

### Integration Tests
```bash
# Full integration test
npm test -- integration/realtime.test.js
```

### Manual Testing Checklist
- [ ] Review creation appears instantly in all browser tabs
- [ ] Review deletion removes item from all tabs
- [ ] Typing in edit field shows in other tabs (without refresh)
- [ ] Conflict detection on simultaneous edits
- [ ] Connection status indicator updates
- [ ] Offline mode gracefully handles missing connection
- [ ] Auto-reconnection works after network interruption

## Troubleshooting

### Reviews not updating in real-time
1. Check WebSocket connection: `useWebSocket()` returns `isConnected: false`
2. Verify backend is running on port 8080
3. Check browser console for errors
4. Verify CORS settings allow localhost

### Conflicts not resolving
1. Check `conflictResolutionService` has correct version tracking
2. Verify server returns version numbers
3. Test with slow network to reproduce

### High memory usage
1. Unsubscribe from unused topics
2. Clear editing sessions on component unmount
3. Limit event stream history

## Next Steps

1. Implement persistence layer for offline support (IndexedDB)
2. Add encryption for sensitive data
3. Implement audit trail UI
4. Add real-time collaboration features (cursors, selections)
5. Performance testing and optimization
6. Mobile app integration

## Support

For issues or questions about real-time features, refer to:
- [Backend WebSocket Config](backend/src/main/java/com/intelsense/backend/config/WebSocketConfig.java)
- [Frontend WebSocket Service](frontend/src/services/webSocketService.js)
- [Database Migrations](database/migrations/README.md)
