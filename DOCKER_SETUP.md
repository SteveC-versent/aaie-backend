# Docker Setup Guide for AAIE Application

This guide provides comprehensive instructions for setting up and running the AAIE (Artificial Assessment Intelligence for Educators) Application using Docker.

## Current Status - Production Ready

**FULLY OPERATIONAL** - All services are working with real APIs:
- Real Google Gemini 1.5 Pro integration
- Persistent MongoDB database
- Modern responsive UI with hamburger navigation
- Real-time notifications with persistent storage
- Complete Docker containerization

## Architecture Overview

The application consists of three main services:

- **Frontend**: React + Vite (Port 5173)
- **Backend**: Node.js + Express + TypeScript (Port 4000)
- **LLM Pipeline**: Python + FastAPI (Port 8000)
- **Database**: MongoDB (Port 27017)
- **Reverse Proxy**: Nginx (Port 80)

## Prerequisites

- Docker Desktop (Windows/Mac) or Docker Engine (Linux)
- Docker Compose v2.0+
- Git

## Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd aaie_technical_updated
```

### 2. Production Deployment

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down
```

### 3. Development Mode

```bash
# Start development environment with hot reload
docker-compose -f docker-compose.dev.yml up -d

# View logs
docker-compose -f docker-compose.dev.yml logs -f

# Stop development services
docker-compose -f docker-compose.dev.yml down
```

## Service Details

### Frontend Service
- **Image**: Custom React + Vite
- **Port**: 5173
- **Features**: Hot reload in development mode
- **Environment Variables**:
  - `VITE_API_URL`: Backend API URL
  - `VITE_LLM_API_URL`: LLM Pipeline API URL

### Backend Service
- **Image**: Custom Node.js + Express
- **Port**: 4000
- **Features**: TypeScript compilation, file uploads
- **Environment Variables**:
  - `NODE_ENV`: Environment (production/development)
  - `PORT`: Server port
  - `MONGODB_URI`: MongoDB connection string
  - `AI_SERVICE_URL`: LLM Pipeline service URL
  - `USE_IN_MEMORY_DB`: Use in-memory database flag

### LLM Pipeline Service
- **Image**: Custom Python + FastAPI
- **Port**: 8000
- **Features**: AI evaluation endpoints, health checks
- **Environment Variables**:
  - `PYTHONPATH`: Python path configuration

### MongoDB Service
- **Image**: mongo:7.0
- **Port**: 27017
- **Features**: Persistent data storage
- **Volumes**: `mongodb-data` for data persistence

### Nginx Reverse Proxy
- **Image**: nginx:alpine
- **Port**: 80
- **Features**: Load balancing, SSL termination (optional)
- **Routes**:
  - `/` → Frontend
  - `/api/` → Backend
  - `/llm/` → LLM Pipeline

## Docker Commands

### Building Images

```bash
# Build all services
docker-compose build

# Build specific service
docker-compose build frontend
docker-compose build backend
docker-compose build llm-pipeline

# Build with no cache
docker-compose build --no-cache
```

### Managing Services

```bash
# Start specific service
docker-compose up frontend

# Start in background
docker-compose up -d

# Restart service
docker-compose restart frontend

# Stop specific service
docker-compose stop frontend

# Remove stopped containers
docker-compose rm

# View service status
docker-compose ps
```

### Logs and Debugging

```bash
# View all logs
docker-compose logs

# View specific service logs
docker-compose logs frontend
docker-compose logs backend
docker-compose logs llm-pipeline

# Follow logs in real-time
docker-compose logs -f

# View last 100 lines
docker-compose logs --tail=100
```

### Database Management

```bash
# Access MongoDB shell
docker-compose exec mongodb mongosh

# Backup database
docker-compose exec mongodb mongodump --out /data/backup

# Restore database
docker-compose exec mongodb mongorestore /data/backup
```

## Environment Configuration

### Production Environment

Create a `.env` file in the root directory:

```env
# Database
MONGODB_URI=mongodb://mongodb:27017/aaie_technical
USE_IN_MEMORY_DB=false

# API URLs
AI_SERVICE_URL=http://llm-pipeline:8000
VITE_API_URL=http://localhost:4000
VITE_LLM_API_URL=http://localhost:8000

# Security
JWT_SECRET=your-jwt-secret-here
NODE_ENV=production
```

### Development Environment

The development environment uses the same configuration but with hot reloading enabled.

## Volume Management

### Persistent Volumes

- `mongodb-data`: MongoDB data persistence
- `backend-uploads`: File upload storage
- `llm-data`: LLM pipeline data

### Volume Commands

```bash
# List volumes
docker volume ls

# Inspect volume
docker volume inspect aaie_technical_updated_mongodb-data

# Remove volume (WARNING: This will delete data)
docker volume rm aaie_technical_updated_mongodb-data
```

## Network Configuration

All services communicate through the `aaie-network` bridge network.

### Network Commands

```bash
# List networks
docker network ls

# Inspect network
docker network inspect aaie_technical_updated_aaie-network

# Create custom network
docker network create aaie-custom
```

## Health Checks

### Service Health

```bash
# Check service health
docker-compose ps

# Check specific service
curl http://localhost:4000/health
curl http://localhost:8000/docs
curl http://localhost:5173
```

### Application Health

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:4000/api
- **LLM Pipeline**: http://localhost:8000/docs
- **MongoDB**: mongodb://localhost:27017

## Troubleshooting

### Common Issues

1. **Port Conflicts**
   ```bash
   # Check port usage
   netstat -tulpn | grep :5173
   netstat -tulpn | grep :4000
   netstat -tulpn | grep :8000
   ```

2. **Permission Issues**
   ```bash
   # Fix file permissions
   sudo chown -R $USER:$USER .
   ```

3. **Container Won't Start**
   ```bash
   # Check container logs
   docker-compose logs service-name
   
   # Check container status
   docker-compose ps
   ```

4. **Database Connection Issues**
   ```bash
   # Check MongoDB logs
   docker-compose logs mongodb
   
   # Test connection
   docker-compose exec backend node -e "console.log('Testing DB connection...')"
   ```

### Cleanup Commands

```bash
# Stop and remove all containers
docker-compose down

# Remove all containers, networks, and volumes
docker-compose down -v

# Remove all images
docker-compose down --rmi all

# Complete cleanup (WARNING: This removes everything)
docker system prune -a
```

## Performance Optimization

### Resource Limits

Add resource limits to `docker-compose.yml`:

```yaml
services:
  frontend:
    deploy:
      resources:
        limits:
          memory: 512M
        reservations:
          memory: 256M
```

### Multi-stage Builds

The Dockerfiles use multi-stage builds for optimization:
- Smaller production images
- Better caching
- Security improvements

## Security Considerations

1. **Non-root Users**: All services run as non-root users
2. **Environment Variables**: Sensitive data stored in environment variables
3. **Network Isolation**: Services communicate through internal network
4. **Volume Security**: Proper file permissions on volumes

## Monitoring and Logging

### Log Management

```bash
# Configure log rotation
docker-compose logs --tail=1000 > application.log

# Monitor resource usage
docker stats
```

### Health Monitoring

```bash
# Set up health checks
curl -f http://localhost/health || exit 1
```

## Backup and Recovery

### Database Backup

```bash
# Create backup
docker-compose exec mongodb mongodump --out /data/backup

# Copy backup to host
docker cp $(docker-compose ps -q mongodb):/data/backup ./backup
```

### Application Backup

```bash
# Backup volumes
docker run --rm -v aaie_technical_updated_mongodb-data:/data -v $(pwd):/backup alpine tar czf /backup/mongodb-backup.tar.gz -C /data .
```

## Scaling

### Horizontal Scaling

```yaml
services:
  backend:
    deploy:
      replicas: 3
  frontend:
    deploy:
      replicas: 2
```

### Load Balancing

The Nginx configuration includes load balancing for multiple backend instances.

## Support

For issues and questions:
1. Check the logs: `docker-compose logs`
2. Verify service health: `docker-compose ps`
3. Check network connectivity: `docker network inspect`
4. Review this documentation

## Additional Resources

- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [MongoDB Docker Image](https://hub.docker.com/_/mongo)
- [Nginx Docker Image](https://hub.docker.com/_/nginx)
