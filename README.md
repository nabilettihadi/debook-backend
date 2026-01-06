# Debook Backend

A performant, scalable social media backend built with NestJS, featuring post interactions and real-time notifications.

## 🚀 Features

- **Post Management**: Create and retrieve posts with engagement counters
- **Like System**: Users can like/unlike posts with duplicate prevention
- **Async Notifications**: Real-time notification processing using Bull queues
- **Efficient Counters**: Optimized database queries for likes/comments counting
- **TypeScript**: Full type safety and enhanced developer experience
- **PostgreSQL**: Robust relational database with TypeORM
- **Redis**: High-performance queue management
- **Docker**: Containerized deployment with development environment
- **Testing**: Comprehensive unit and e2e test coverage

## 📋 Requirements

- Node.js 18+
- PostgreSQL 15+
- Redis 7+
- Docker & Docker Compose (optional)

## 🛠️ Installation

### Local Development

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd debook-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Configure your `.env` file:
   ```env
   # Database Configuration
   DB_HOST=localhost
   DB_PORT=5432
   DB_USERNAME=debook
   DB_PASSWORD=debook_password
   DB_DATABASE=debook

   # Redis Configuration
   REDIS_HOST=localhost
   REDIS_PORT=6379

   # Application
   PORT=3000
   NODE_ENV=development
   ```

4. **Set up PostgreSQL database**
   ```bash
   # Create database and user
   createdb debook
   createuser debook
   psql -c "ALTER USER debook PASSWORD 'debook_password';"
   psql -c "GRANT ALL PRIVILEGES ON DATABASE debook TO debook;"
   ```

5. **Start Redis server**
   ```bash
   redis-server
   ```

### Docker Development

1. **Start all services**
   ```bash
   npm run docker:dev
   ```
   
   This will start PostgreSQL, Redis, and the application with hot reloading.

## 🏃‍♂️ Running the Application

### Development Mode
```bash
npm run start:dev
```

### Production Mode
```bash
npm run build
npm run start:prod
```

### Docker Production
```bash
npm run docker:build
npm run docker:run
```

## 📚 API Documentation

### Authentication

The API uses a simplified authentication system via the `x-user-id` header:

```http
x-user-id: <user-uuid>
```

### Endpoints

#### Create Post
```http
POST /v1/posts
Content-Type: application/json
x-user-id: user-uuid

{
  "content": "This is a post content"
}
```

#### Get Post with Counters
```http
GET /v1/posts/{postId}
x-user-id: user-uuid
```

Response:
```json
{
  "success": true,
  "data": {
    "id": "post-uuid",
    "content": "Post content",
    "author": {
      "id": "user-uuid",
      "username": "username",
      "displayName": "Display Name"
    },
    "likesCount": 5,
    "commentsCount": 2,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

#### Like Post
```http
POST /v1/posts/{postId}/like
x-user-id: user-uuid
```

#### Unlike Post
```http
DELETE /v1/posts/{postId}/like
x-user-id: user-uuid
```

## 🧪 Testing

### Unit Tests
```bash
# Run all unit tests
npm run test

# Run with coverage
npm run test:cov

# Watch mode
npm run test:watch
```

### E2E Tests
```bash
# Run all e2e tests
npm run test:e2e

# Run specific e2e test
npm run test:e2e -- --testPathPatterns=posts.e2e-spec.ts
```

### Test Coverage

The application includes comprehensive test coverage:

- **Unit Tests**: Service layer business logic
- **E2E Tests**: Complete API endpoint flows
- **Coverage Reports**: Detailed coverage statistics

## 🏗️ Architecture

### Database Schema

```mermaid
erDiagram
    User ||--o{ Post : creates
    User ||--o{ Like : makes
    User ||--o{ Notification : receives
    Post ||--o{ Like : has
    Post ||--o{ Notification : triggers
    
    User {
        uuid id PK
        string username UK
        string email UK
        string displayName
        timestamp createdAt
        timestamp updatedAt
    }
    
    Post {
        uuid id PK
        string content
        uuid authorId FK
        timestamp createdAt
        timestamp updatedAt
    }
    
    Like {
        uuid id PK
        uuid userId FK
        uuid postId FK
        timestamp createdAt
    }
    
    Notification {
        uuid id PK
        uuid recipientId FK
        uuid actorId FK
        uuid postId FK
        enum type
        boolean isRead
        timestamp createdAt
    }
```

### Notification Flow

```mermaid
sequenceDiagram
    participant User
    participant API
    participant Queue
    participant Processor
    participant DB

    User->>API: POST /v1/posts/:id/like
    API->>DB: Create like record
    API->>Queue: Add notification job
    API-->>User: 201 Created
    
    Queue->>Processor: Process job
    Processor->>DB: Create notification
    Processor-->>Queue: Job complete
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_HOST` | PostgreSQL host | localhost |
| `DB_PORT` | PostgreSQL port | 5432 |
| `DB_USERNAME` | Database username | debook |
| `DB_PASSWORD` | Database password | - |
| `DB_DATABASE` | Database name | debook |
| `REDIS_HOST` | Redis host | localhost |
| `REDIS_PORT` | Redis port | 6379 |
| `PORT` | Application port | 3000 |
| `NODE_ENV` | Environment | development |

### Database Configuration

The application uses TypeORM with the following features:

- **Automatic Migrations**: Schema synchronization in development
- **Connection Pooling**: Optimized database connections
- **Query Optimization**: Efficient counter queries
- **Indexing**: Proper indexes for performance

## 📊 Performance Considerations

### Database Optimization

- **Efficient Counters**: Uses `COUNT()` queries instead of loading relations
- **Unique Constraints**: Prevents duplicate likes at database level
- **Proper Indexing**: Optimized for common query patterns
- **Connection Pooling**: Manages database connections efficiently

### Queue Processing

- **Async Notifications**: Non-blocking notification creation
- **Retry Logic**: Automatic retry with exponential backoff
- **Job Prioritization**: Critical notifications processed first
- **Error Handling**: Comprehensive error logging and recovery

## 🚀 Deployment

### Docker Production

1. **Build and run**
   ```bash
   docker build -t debook-backend .
   docker run -p 3000:3000 --env-file .env debook-backend
   ```

2. **Using Docker Compose**
   ```bash
   docker-compose -f docker-compose.yml up -d
   ```

### Environment Setup

For production, ensure:

1. **Database**: PostgreSQL with proper indexes
2. **Redis**: Redis server for queue management
3. **Environment**: Production environment variables
4. **Monitoring**: Application and queue monitoring

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## 📝 Scripts

```bash
# Development
npm run start:dev          # Start with hot reloading
npm run start:debug        # Start with debugging

# Building
npm run build             # Build for production
npm run start:prod        # Start production build

# Testing
npm run test              # Run unit tests
npm run test:e2e          # Run e2e tests
npm run test:cov          # Run with coverage

# Docker
npm run docker:dev        # Start development environment
npm run docker:build      # Build Docker image
npm run docker:run        # Run Docker container
npm run docker:down       # Stop Docker services
npm run docker:clean      # Clean Docker resources

# Code Quality
npm run lint              # Run ESLint
npm run format            # Format code with Prettier
```

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection**: Ensure PostgreSQL is running and credentials are correct
2. **Redis Connection**: Verify Redis server is accessible
3. **Port Conflicts**: Check if ports 3000, 5432, 6379 are available
4. **Environment Variables**: Ensure all required variables are set

### Debug Mode

```bash
npm run start:debug
```

This starts the application with Node.js debugging enabled.

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- [NestJS](https://nestjs.com/) - The framework used
- [TypeORM](https://typeorm.io/) - Database ORM
- [Bull](https://github.com/OptimalBits/bull) - Queue management
- [PostgreSQL](https://www.postgresql.org/) - Database
- [Redis](https://redis.io/) - In-memory data structure store
