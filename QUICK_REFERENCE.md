# IntelSense Quick Reference Guide

A quick reference guide for developers working with the IntelSense real-time platform.

## Quick Start (5 minutes)

```bash
# 1. Database (2 min)
cd database/migrations
./run-migrations.sh
# Select "yes" when prompted

# 2. Backend (1 min)
cd backend
mvn spring-boot:run
# Wait for "Started BackendApplication"

# 3. Frontend (1 min)
cd frontend
npm install
npm run dev

# Open http://localhost:5173
```

## Common Commands

### Backend
```bash
# Clean build
mvn clean install

# Run development server
mvn spring-boot:run

# Run tests
mvn test

# Build JAR
mvn package

# Run compiled JAR
java -jar target/backend-0.0.1-SNAPSHOT.jar
```

### Frontend
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Format code
npm run format
```

### Database
```bash
# Run migrations
cd database/migrations
./run-migrations.sh

# Manual MySQL commands
mysql -h localhost -u root -p intelsense_db

# List tables
SHOW TABLES;

# Check migrations
SELECT * FROM migration_history;

# View audit logs
SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 10;
```

## Architecture Quick View

```
WebSocket Flow
├─ Client: useWebSocket() connects
├─ Server: WebSocketConfig accepts connection
├─ Broker: STOMP routes messages
├─ Subscribers: Receive /topic/reviews updates
└─ Update: Component re-renders with new data

CRUD Flow
├─ Frontend: ReviewForm.jsx calls reviewAPI
├─ Backend: ReviewService.saveReview()
├─ WebSocket: RealtimeMessageService broadcasts
├─ All Clients: Receive update via /topic/reviews
└─ Component: useRealtimeReviews() updates state
```

## File Organization

```
Key Frontend Paths:
- Services:     src/services/
- Hooks:        src/hooks/
- Components:   src/components/
- Styles:       src/styles/

Key Backend Paths:
- Config:       src/main/java/com/intelsense/backend/config/
- Controller:   src/main/java/com/intelsense/backend/controller/
- Service:      src/main/java/com/intelsense/backend/service/
- Entity:       src/main/java/com/intelsense/backend/entity/
- DTO:          src/main/java/com/intelsense/backend/dto/
```

## Real-Time Features Reference

### Subscribe to Updates
```javascript
// In React component
import { useReviewUpdates } from './hooks/useWebSocket';

useReviewUpdates((message) => {
  console.log('Review updated:', message);
  // Handle: CREATE, UPDATE, DELETE
});
```

### Create Review with Sync
```javascript
// In ReviewForm component
import { reviewAPI } from './services/api';

const response = await reviewAPI.createReview({
  productName: 'Product',
  reviewText: 'Review text',
  rating: 5
});
// Real-time broadcast happens automatically
```

### Editing Session
```javascript
// Track concurrent editors
import { useEditingSession } from './hooks/useEditingSession';

const { activeEditors, isBeingEdited } = useEditingSession(
  reviewId,
  userId,
  userName
);
```

### Optimistic Updates
```javascript
// Update UI immediately, sync with server
const { updateOptimistic, commitUpdate } = useOptimisticUpdate(id, data);

updateOptimistic({ field: newValue }); // UI updates instantly
await syncToServer(); // Then sync
commitUpdate(); // Confirm
```

## Common Issues & Quick Fixes

| Issue | Solution |
|-------|----------|
| Port 8080 in use | `lsof -i :8080` then `kill -9 PID` |
| npm install fails | `npm cache clean --force && rm -rf node_modules` |
| WebSocket connection error | Check backend running: `curl http://localhost:8080/api/reviews` |
| Database connection error | Verify MySQL running: `mysql -u root -p` |
| Migrations fail | Run manually: `mysql < migrations/V1__Initial_Schema.sql` |
| React hot reload fails | Clear browser cache or use incognito mode |
| Reviews not updating | Check DevTools > Network > WS for WebSocket messages |

## Testing Checklist

```
Real-time Testing:
☐ Create review in Tab 1 → appears in Tab 2
☐ Edit review in Tab 1 → updates in Tab 2
☐ Delete review in Tab 1 → removed from Tab 2
☐ Offline mode: DevTools > Offline
☐ Reconnect: Toggle DevTools Network throttle
☐ Concurrent editing: Edit in 2 tabs simultaneously
☐ Network latency: DevTools > Network > 3G Slow
☐ Connection status: Check indicator changes
```

## Configuration Quick Reference

### Backend (application.yaml)
```yaml
# Database
spring.datasource.url: jdbc:mysql://localhost:3306/intelsense_db
spring.datasource.username: root
spring.datasource.password: root

# JPA
spring.jpa.hibernate.ddl-auto: validate
spring.jpa.show-sql: false

# Server
server.port: 8080
```

### Frontend (services)
```javascript
// API
const API_BASE_URL = 'http://localhost:8080/api';

// WebSocket
const socket = new SockJS('http://localhost:8080/ws/connect');

// In production: use https/wss
```

## Database Schema Quick Ref

### Core Tables
```sql
users (id, email, password, role_id, created_at)
roles (id, role_name)
reviews (id, user_id, product_name, rating, created_at)
predictions (id, review_id, sentiment, confidence)
```

### Real-time Tables
```sql
audit_logs (id, entity_type, action, user_id, timestamp)
active_sessions (id, user_id, session_start, is_active)
collaboration_sessions (id, review_id, user_id, is_active)
notifications (id, recipient_id, message, is_read)
event_stream (id, event_type, aggregate_id, payload)
```

## API Endpoints Reference

### REST API
```
POST   /api/auth/register          - Register user
POST   /api/auth/login             - Login user
POST   /api/reviews                - Create review
GET    /api/reviews                - Get all reviews
GET    /api/reviews/me             - Get my reviews
PUT    /api/reviews/{id}           - Update review
DELETE /api/reviews/{id}           - Delete review
```

### WebSocket Topics
```
/app/review/create      - Create review message
/app/prediction/create  - Create prediction message
/topic/reviews          - Subscribe to review updates
/topic/predictions      - Subscribe to prediction updates
/topic/activity         - Subscribe to activity feed
/app/ping              - Health check
```

## Performance Tips

```javascript
// 1. Debounce broadcasts
import { debounce } from 'lodash';
const broadcastDebounced = debounce(broadcast, 500);

// 2. Batch updates
const [pending, setPending] = useState({});
const flush = () => updateServer(pending);

// 3. Only subscribe needed topics
useReviewUpdates(callback); // Don't subscribe unused

// 4. Unsubscribe on unmount
useEffect(() => {
  const unsub = subscribe(callback);
  return unsub; // Cleanup
}, []);
```

## Debugging Tips

```javascript
// Enable WebSocket logging
stompClient.debug = (msg) => console.log('[WS]', msg);

// Check active sessions
import editingSessionService from './services/editingSessionService';
console.log(editingSessionService.activeSessions);

// Monitor pending changes
import conflictResolutionService from './services/conflictResolutionService';
console.log(conflictResolutionService.pendingChanges);

// DevTools WebSocket inspection
// DevTools > Network > WS tab > Click connection > Messages
```

## Useful Curl Commands

```bash
# Test backend is running
curl http://localhost:8080/api/reviews

# Get all reviews
curl -X GET http://localhost:8080/api/reviews \
  -H "Authorization: Bearer TOKEN"

# Create review
curl -X POST http://localhost:8080/api/reviews \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{"productName":"Phone","reviewText":"Great!","rating":5}'

# Update review
curl -X PUT http://localhost:8080/api/reviews/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{"productName":"Phone","reviewText":"Updated","rating":4}'

# Delete review
curl -X DELETE http://localhost:8080/api/reviews/1 \
  -H "Authorization: Bearer TOKEN"
```

## Documentation Reference

| Document | Purpose |
|----------|---------|
| [README.md](../README.md) | Project overview |
| [SETUP_GUIDE.md](../SETUP_GUIDE.md) | Installation guide |
| [REALTIME_FEATURES.md](../REALTIME_FEATURES.md) | Features guide |
| [FILE_CHECKLIST.md](../FILE_CHECKLIST.md) | File listing |
| [IMPLEMENTATION_SUMMARY.md](../IMPLEMENTATION_SUMMARY.md) | Changes summary |
| [database/migrations/README.md](../database/migrations/README.md) | Migration guide |

## Key Technologies

| Layer | Technology | Version |
|-------|-----------|---------|
| Backend | Spring Boot | 3.3.2 |
| Frontend | React | 18.3.1 |
| Database | MySQL | 8.0+ |
| WebSocket | STOMP | 2.0 |
| Build (Backend) | Maven | 3.8+ |
| Build (Frontend) | Vite | 5.4+ |
| Runtime (Backend) | Java | 21+ |
| Runtime (Frontend) | Node.js | 18+ |

## Quick Snippets

### Add to Review List
```jsx
import ReviewList from './components/ReviewList';
import ReviewForm from './components/ReviewForm';

export default function App() {
  return (
    <>
      <ReviewForm />
      <ReviewList />
    </>
  );
}
```

### Create Review with Real-time Sync
```jsx
import ReviewForm from './components/ReviewForm';

export default function CreatePage() {
  return (
    <ReviewForm onReviewCreated={(review) => {
      console.log('Review created and synced:', review);
    }} />
  );
}
```

### Monitor Real-time Updates
```jsx
import { useRealtimeReviews } from './hooks/useWebSocket';

export default function Dashboard() {
  const { reviews, isConnected } = useRealtimeReviews([]);
  
  return (
    <div>
      <p>Connection: {isConnected ? 'Online' : 'Offline'}</p>
      <p>Reviews: {reviews.length}</p>
    </div>
  );
}
```

## Support

- 📖 Read [SETUP_GUIDE.md](../SETUP_GUIDE.md) for detailed setup
- 🔧 Check [REALTIME_FEATURES.md](../REALTIME_FEATURES.md) for features
- 🐛 Debug using Chrome DevTools Network tab (WS)
- 💬 Check browser console for errors
- 📝 Review logs: `tail -f logs/*.log`

---

**Quick Ref Version**: 1.0
**Last Updated**: 2024-01-20
**Status**: ✅ Ready to Use
