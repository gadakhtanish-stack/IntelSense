# IntelSense - Complete Setup Guide

This guide provides step-by-step instructions to set up and run the complete IntelSense project with all real-time features.

## Project Structure

```
IntelSense/
├── backend/                    # Spring Boot backend with WebSocket
├── frontend/                   # React frontend with real-time UI
├── database/
│   ├── schema.sql             # Core schema
│   ├── seed.sql               # Initial data
│   ├── migrations/            # Database migrations
│   └── README.md              # Migration guide
├── docker-compose.yml         # Docker setup
├── REALTIME_FEATURES.md       # Real-time features documentation
└── README.md                  # Project README
```

## Prerequisites

### Required Software
- Java 21 or higher
- Node.js 18+ and npm
- MySQL 8.0+
- Git
- Docker (optional, for containerized setup)

### Recommended Tools
- IntelliJ IDEA or VS Code
- MySQL Workbench or DBeaver
- Postman for API testing
- Chrome DevTools for WebSocket debugging

## Installation Steps

### 1. Database Setup

#### Option A: Local MySQL Installation

```bash
# Login to MySQL
mysql -u root -p

# Create database and run migrations
source database/schema.sql;
source database/seed.sql;
source database/migrations/V1__Initial_Schema.sql;
source database/migrations/V2__Add_Realtime_Support.sql;
source database/migrations/V3__Add_Notifications_and_Events.sql;
```

#### Option B: Docker MySQL

```bash
# Use docker-compose for MySQL
docker-compose -f docker-compose.yml up -d mysql

# Wait for MySQL to start
sleep 10

# Run migrations
mysql -h localhost -u root -p root intelsense_db < database/schema.sql
mysql -h localhost -u root -p root intelsense_db < database/seed.sql
mysql -h localhost -u root -p root intelsense_db < database/migrations/V1__Initial_Schema.sql
mysql -h localhost -u root -p root intelsense_db < database/migrations/V2__Add_Realtime_Support.sql
mysql -h localhost -u root -p root intelsense_db < database/migrations/V3__Add_Notifications_and_Events.sql
```

#### Option C: Using Migration Runner Script

```bash
cd database/migrations
chmod +x run-migrations.sh
./run-migrations.sh

# Select "yes" when prompted
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies and build
mvn clean install

# Run the application
mvn spring-boot:run

# Or run with Docker
docker build -f Dockerfile -t intelsense-backend .
docker run -p 8080:8080 --network host intelsense-backend
```

The backend will start on `http://localhost:8080`

**Key URLs:**
- REST API: `http://localhost:8080/api`
- WebSocket: `ws://localhost:8080/ws/connect`

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev

# Or build for production
npm run build
```

Frontend will be available at `http://localhost:5173`

### 4. AI Service Setup (Optional)

```bash
cd ai-service

# Install Python dependencies
pip install -r requirements.txt

# Run the service
python app.py
```

## Configuration

### Backend Configuration

Edit `backend/src/main/resources/application.yaml`:

```yaml
spring:
  application:
    name: IntelSense
  
  datasource:
    url: jdbc:mysql://localhost:3306/intelsense_db
    username: root
    password: root  # Change in production
  
  jpa:
    hibernate:
      ddl-auto: validate  # Use 'validate' after migrations
    show-sql: false  # Set to true for debugging
  
server:
  port: 8080
  
# Add production settings as needed
```

### Frontend Configuration

Edit `frontend/src/services/webSocketService.js`:

```javascript
// Change connection URL for production
const socket = new SockJS('http://localhost:8080/ws/connect');
// For production: 'https://your-domain.com/ws/connect'
```

Edit `frontend/src/services/api.js`:

```javascript
const API_BASE_URL = 'http://localhost:8080/api';
// For production: 'https://your-domain.com/api'
```

## Running the Complete Application

### Quick Start (All Services)

```bash
# Terminal 1: Start MySQL (if using Docker)
docker-compose up -d

# Terminal 2: Start Backend
cd backend
mvn spring-boot:run

# Terminal 3: Start Frontend
cd frontend
npm run dev

# Terminal 4 (Optional): Start AI Service
cd ai-service
python app.py
```

### Using Docker Compose

```bash
# Build all images
docker-compose build

# Run all services
docker-compose up

# Run in background
docker-compose up -d

# Stop services
docker-compose down
```

## Verification

### Backend Health Check

```bash
# Check if backend is running
curl http://localhost:8080/api/reviews

# Or open in browser
open http://localhost:8080/api/reviews
```

### Database Verification

```bash
# Check if migrations are applied
mysql -h localhost -u root -p intelsense_db

mysql> SELECT * FROM migration_history;
mysql> SHOW TABLES;
mysql> DESCRIBE reviews;
```

### Frontend Health Check

1. Open `http://localhost:5173` in browser
2. Check browser console for WebSocket connection messages
3. Open DevTools > Network > WS to monitor WebSocket
4. Try creating a review to test real-time updates

## User Credentials

Default users created by seed data:

| Email | Password | Role |
|-------|----------|------|
| admin@intelsense.com | password123 | ADMIN |
| customer@intelsense.com | password123 | USER |

(Note: These are hashed in the database)

## Testing Real-time Features

### 1. Manual Testing

```bash
# Terminal 1: Open in browser 1
open http://localhost:5173

# Terminal 2: Open in browser 2
open http://localhost:5173

# Test:
# 1. Create review in browser 1
# 2. See it appear instantly in browser 2
# 3. Edit review in browser 1
# 4. See update in browser 2
# 5. Try simultaneous editing
```

### 2. Load Testing

```bash
# Use Apache JMeter or k6 for load testing
# Example with k6:
npm install -g k6
k6 run tests/load-test.js
```

### 3. WebSocket Testing

Use Postman or similar tool:

1. Create WebSocket connection to `ws://localhost:8080/ws/connect`
2. Subscribe to `/topic/reviews`
3. Send message to `/app/review/create` with review data

## Troubleshooting

### Backend Issues

**Problem: Port 8080 already in use**
```bash
# Find and kill process using port 8080
lsof -i :8080
kill -9 <PID>

# Or change port in application.yaml
server:
  port: 8081
```

**Problem: Database connection error**
```bash
# Check MySQL is running
mysql -u root -p -e "SELECT 1"

# Check credentials in application.yaml
# Verify database exists
mysql -u root -p -e "SHOW DATABASES LIKE 'intelsense_db';"
```

**Problem: WebSocket connection fails**
```bash
# Check WebSocket endpoint is accessible
curl http://localhost:8080/ws/connect

# Check CORS settings in WebSocketConfig.java
# Verify browser is connecting to correct URL
```

### Frontend Issues

**Problem: npm install fails**
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and package-lock.json
rm -rf node_modules package-lock.json

# Reinstall
npm install
```

**Problem: WebSocket connection error**
```
Error: SockJS failed to connect
```

Solutions:
1. Check backend is running: `http://localhost:8080/api/reviews`
2. Check browser console for detailed error
3. Check CORS configuration
4. Try clearing browser cache and cookies
5. Check firewall isn't blocking port 8080

**Problem: Reviews not updating in real-time**
1. Open DevTools > Network > WS
2. Check WebSocket connection is active
3. Monitor message traffic when creating review
4. Check browser console for JavaScript errors

### Database Issues

**Problem: Migrations fail to run**
```bash
# Check migration file syntax
mysql -u root -p intelsense_db < database/migrations/V1__Initial_Schema.sql

# Check error output
# Fix any syntax errors
# Re-run migration
```

**Problem: Foreign key constraint errors**
```sql
-- Temporarily disable foreign key checks
SET FOREIGN_KEY_CHECKS=0;
-- Run migrations
SET FOREIGN_KEY_CHECKS=1;
```

## Performance Optimization

### Database
```sql
-- Add indexes for frequently queried fields
CREATE INDEX idx_reviews_user ON reviews(user_id);
CREATE INDEX idx_predictions_review ON predictions(review_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
```

### Backend
- Use connection pooling (HikariCP)
- Enable caching for review data
- Optimize N+1 queries
- Use pagination for large result sets

### Frontend
- Code splitting for lazy loading
- Image optimization
- Minification and bundling
- Service Workers for offline support

## Deployment

### Production Checklist

- [ ] Update database credentials
- [ ] Configure HTTPS/SSL certificates
- [ ] Set environment variables for secrets
- [ ] Configure CORS for production domain
- [ ] Enable authentication tokens
- [ ] Set up logging and monitoring
- [ ] Configure backup strategy
- [ ] Set up CI/CD pipeline
- [ ] Perform security audit
- [ ] Load testing

### Docker Deployment

```dockerfile
# Backend
docker build -f backend/Dockerfile -t intelsense-backend:latest .
docker push intelsense-backend:latest

# Frontend
docker build -f frontend/Dockerfile -t intelsense-frontend:latest .
docker push intelsense-frontend:latest

# Deploy with docker-compose or Kubernetes
docker-compose -f deployment/docker-compose.yml up -d
```

## Monitoring

### Logs

```bash
# Backend logs
tail -f /var/log/intelsense/backend.log

# Frontend logs (browser console)
# Check DevTools > Console

# Database logs
tail -f /var/log/mysql/error.log
```

### Metrics

- Request count and latency
- WebSocket connection count
- Database query performance
- Error rates and types

## Support and Documentation

- [Real-time Features Guide](REALTIME_FEATURES.md)
- [Database Migrations](database/migrations/README.md)
- [API Documentation](docs/api.md)
- [Spring Boot Documentation](https://spring.io/projects/spring-boot)
- [React Documentation](https://react.dev)

## FAQ

**Q: How do I reset the database?**
A: 
```bash
mysql -u root -p intelsense_db -e "DROP DATABASE intelsense_db;"
# Then re-run setup steps
```

**Q: How do I change the database password?**
A: Update both MySQL and application.yaml

**Q: Can I run on a different port?**
A: Yes, update port numbers in configuration files

**Q: How do I enable HTTPS?**
A: Add SSL certificates to backend and frontend configurations

**Q: How do I scale to multiple servers?**
A: Use a message broker (RabbitMQ, Kafka) instead of in-memory broker

## Next Steps

1. Read [REALTIME_FEATURES.md](REALTIME_FEATURES.md) for detailed real-time features
2. Explore [API documentation](docs/api.md)
3. Set up authentication tokens for security
4. Configure monitoring and alerting
5. Deploy to production environment

## Support

For issues or questions:
1. Check this guide's troubleshooting section
2. Review logs for error messages
3. Check GitHub issues
4. Contact development team

---

**Last Updated:** 2024-01-20
**Version:** 1.0.0 with Real-time Features
