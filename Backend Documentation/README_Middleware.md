# Middleware Directory

## Overview

The `middleware` directory contains custom middleware functions for the AAIE backend application. These middleware functions handle authentication, request processing, error handling, and other cross-cutting concerns.

## Table of Contents

- [Directory Structure](#directory-structure)
- [Authentication Middleware](#authentication-middleware)
- [Error Handling Middleware](#error-handling-middleware)
- [Request Processing Middleware](#request-processing-middleware)
- [Security Middleware](#security-middleware)
- [Middleware Architecture](#middleware-architecture)
- [Testing](#testing)

## Directory Structure

```
middleware/
├── auth.ts                    # Authentication middleware
└── (Additional middleware defined in server.ts)
```

## Authentication Middleware

### Purpose
Handles JWT token validation and user authentication for protected routes.

### Implementation
```typescript
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

export const authMiddleware = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'No token provided' });
      return;
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    if (!token) {
      res.status(401).json({ error: 'No token provided' });
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    
    // Add user information to request object
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role
    };

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ error: 'Invalid token' });
      return;
    }
    
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: 'Token expired' });
      return;
    }

    console.error('Auth middleware error:', error);
    res.status(500).json({ error: 'Authentication error' });
  }
};
```

### Key Features
- **JWT Validation**: Verifies JWT tokens from Authorization header
- **User Context**: Adds user information to request object
- **Error Handling**: Comprehensive error handling for different token errors
- **Security**: Secure token extraction and validation
- **Type Safety**: TypeScript interfaces for authenticated requests

### Usage Example
```typescript
import { authMiddleware } from '../middleware/auth';

// Protect routes with authentication
app.use('/api/assignments', authMiddleware);
app.use('/api/submissions', authMiddleware);
app.use('/api/profile', authMiddleware);

// Access user information in route handlers
app.get('/api/profile', authMiddleware, (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;
  const userRole = req.user?.role;
  // Handle request with user context
});
```

## Error Handling Middleware

### Purpose
Provides centralized error handling and consistent error responses across the application.

### Implementation
```typescript
import { Request, Response, NextFunction } from 'express';

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

export const errorHandler = (
  error: AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let statusCode = error.statusCode || 500;
  let message = error.message || 'Internal Server Error';

  // Log error for debugging
  console.error('Error:', {
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  // Handle specific error types
  if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation Error';
  }

  if (error.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid ID format';
  }

  if (error.name === 'MongoError' && error.code === 11000) {
    statusCode = 409;
    message = 'Duplicate field value';
  }

  // Send error response
  res.status(statusCode).json({
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
};
```

### Key Features
- **Centralized Handling**: Single point for all error handling
- **Status Code Mapping**: Automatic HTTP status code assignment
- **Error Logging**: Comprehensive error logging for debugging
- **Environment Awareness**: Different error details for development/production
- **Type Safety**: TypeScript interfaces for custom errors

## Request Processing Middleware

### Purpose
Handles request preprocessing, validation, and common request operations.

### CORS Middleware
```typescript
import cors from 'cors';

export const corsOptions = {
  origin: function (origin: string | undefined, callback: Function) {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:5173',
      'https://yourdomain.com'
    ];
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};
```

### Request Logging Middleware
```typescript
export const requestLogger = (req: Request, res: Response, next: NextFunction): void => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.url} - ${res.statusCode} - ${duration}ms`);
  });
  
  next();
};
```

### Body Parser Middleware
```typescript
import express from 'express';

export const bodyParserMiddleware = [
  express.json({ limit: '10mb' }),
  express.urlencoded({ extended: true, limit: '10mb' })
];
```

## Security Middleware

### Purpose
Implements security measures and protection against common attacks.

### Rate Limiting Middleware
```typescript
import rateLimit from 'express-rate-limit';

export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 requests per windowMs
  message: 'Too many authentication attempts, please try again later',
  standardHeaders: true,
  legacyHeaders: false
});

export const apiRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests, please try again later',
  standardHeaders: true,
  legacyHeaders: false
});
```

### Security Headers Middleware
```typescript
import helmet from 'helmet';

export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
});
```

### Input Sanitization Middleware
```typescript
import { body, validationResult } from 'express-validator';

export const sanitizeInput = (req: Request, res: Response, next: NextFunction): void => {
  // Remove potentially dangerous characters
  if (req.body) {
    Object.keys(req.body).forEach(key => {
      if (typeof req.body[key] === 'string') {
        req.body[key] = req.body[key].trim();
      }
    });
  }
  
  next();
};
```

## Middleware Architecture

### Design Patterns
- **Chain of Responsibility**: Middleware functions in sequence
- **Decorator Pattern**: Adding functionality to requests/responses
- **Factory Pattern**: Creating middleware instances
- **Singleton Pattern**: Shared middleware instances

### Middleware Execution Order
```typescript
// Middleware execution order
app.use(securityHeaders);        // Security headers first
app.use(cors(corsOptions));      // CORS configuration
app.use(requestLogger);          // Request logging
app.use(bodyParserMiddleware);   // Body parsing
app.use(sanitizeInput);          // Input sanitization
app.use(apiRateLimit);           // Rate limiting
app.use('/api/auth', authRateLimit); // Auth-specific rate limiting

// Route-specific middleware
app.use('/api/assignments', authMiddleware);
app.use('/api/submissions', authMiddleware);

// Error handling middleware (must be last)
app.use(errorHandler);
```

### Middleware Composition
```typescript
// Composing multiple middleware functions
const protectedRoute = [
  authMiddleware,
  validateRequest(assignmentSchema),
  rateLimitMiddleware
];

app.post('/api/assignments', protectedRoute, createAssignment);
```

## Testing

### Middleware Testing
```typescript
import request from 'supertest';
import { app } from '../server';

describe('Authentication Middleware', () => {
  it('should allow access with valid token', async () => {
    const token = generateTestToken();
    
    const response = await request(app)
      .get('/api/profile')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    
    expect(response.body).toBeDefined();
  });

  it('should reject access without token', async () => {
    const response = await request(app)
      .get('/api/profile')
      .expect(401);
    
    expect(response.body.error).toBe('No token provided');
  });

  it('should reject access with invalid token', async () => {
    const response = await request(app)
      .get('/api/profile')
      .set('Authorization', 'Bearer invalid-token')
      .expect(401);
    
    expect(response.body.error).toBe('Invalid token');
  });
});
```

### Error Handling Testing
```typescript
describe('Error Handling Middleware', () => {
  it('should handle validation errors', async () => {
    const response = await request(app)
      .post('/api/assignments')
      .send({}) // Invalid data
      .expect(400);
    
    expect(response.body.error).toBeDefined();
  });

  it('should handle not found errors', async () => {
    const response = await request(app)
      .get('/api/assignments/nonexistent-id')
      .expect(404);
    
    expect(response.body.error).toBeDefined();
  });
});
```

### Mocking Middleware
```typescript
// Mock authentication middleware for testing
jest.mock('../middleware/auth', () => ({
  authMiddleware: (req: any, res: any, next: any) => {
    req.user = { id: 'test-user', email: 'test@example.com', role: 'educator' };
    next();
  }
}));
```

## Performance Optimization

### Middleware Optimization
- **Early Returns**: Return early for invalid requests
- **Caching**: Cache middleware results when appropriate
- **Async Operations**: Use async/await for non-blocking operations
- **Memory Management**: Proper cleanup and garbage collection

### Error Handling Optimization
- **Error Caching**: Cache common error responses
- **Logging Optimization**: Efficient error logging
- **Response Compression**: Compress error responses
- **Timeout Handling**: Implement middleware timeouts
