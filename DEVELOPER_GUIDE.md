# VivaMeal Backend - Developer Guide

## Table of Contents
1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Getting Started](#getting-started)
5. [Architecture & Design Decisions](#architecture--design-decisions)
6. [Authentication Flow](#authentication-flow)
7. [API Endpoints](#api-endpoints)
8. [Development Workflow](#development-workflow)
9. [Database Schema](#database-schema)
10. [Environment Variables](#environment-variables)
11. [Common Tasks](#common-tasks)

---

## Project Overview

**VivaMeal Backend** is a RESTful API built with NestJS for managing users and authentication. It serves as the backend for the VivaMeal application, providing secure user registration, login, and user management capabilities.

**Key Features:**
- JWT-based authentication
- Password hashing with bcrypt
- TypeORM with PostgreSQL
- Swagger API documentation
- Clean, modular architecture

---

## Tech Stack

### Core Framework
- **NestJS v11** - Progressive Node.js framework for building efficient backend applications
- **TypeScript v5** - Type-safe JavaScript superset

### Database & ORM
- **PostgreSQL** - Primary database
- **TypeORM v0.3** - TypeScript ORM for database operations

### Authentication
- **Passport.js** - Authentication middleware
- **JWT (jsonwebtoken)** - JSON Web Token implementation
- **bcrypt** - Password hashing library (10 salt rounds)

### API Documentation
- **Swagger/OpenAPI** - Interactive API documentation at `/api`

### Code Quality
- **ESLint** - Code linting
- **Prettier** - Code formatting
- **Jest** - Testing framework

---

## Project Structure

```
vivameal_backend/
├── src/
│   ├── auth/                          # Authentication module
│   │   ├── dto/
│   │   │   ├── login.dto.ts           # Login request validation
│   │   │   ├── register.dto.ts        # Registration request validation
│   │   │   └── login-response.dto.ts  # Login response schema
│   │   ├── guards/
│   │   │   ├── jwt-auth.guard.ts      # JWT authentication guard
│   │   │   └── local-auth.guard.ts    # Local authentication guard
│   │   ├── strategies/
│   │   │   ├── jwt.strategy.ts        # JWT validation strategy
│   │   │   └── local.strategy.ts      # Local login strategy
│   │   ├── types/
│   │   │   └── user.types.ts          # TypeScript interfaces
│   │   ├── auth.controller.ts         # Auth endpoints (login, register)
│   │   ├── auth.service.ts            # Auth business logic
│   │   └── auth.module.ts             # Auth module configuration
│   ├── users/                         # Users module
│   │   ├── dto/
│   │   │   ├── create-user.dto.ts     # User creation validation
│   │   │   └── update-user.dto.ts     # User update validation
│   │   ├── entities/
│   │   │   └── user.entity.ts         # User database entity
│   │   ├── users.controller.ts        # User endpoints (CRUD)
│   │   ├── users.service.ts           # User business logic
│   │   └── users.module.ts            # Users module configuration
│   ├── app.module.ts                  # Root application module
│   ├── app.controller.ts              # Root controller
│   ├── app.service.ts                 # Root service
│   └── main.ts                        # Application entry point
├── test/                               # Test files
├── .env                                # Environment variables (not in git)
├── .env.example                        # Environment variables template
├── .gitignore                          # Git ignore rules
├── package.json                        # Dependencies and scripts
├── tsconfig.json                       # TypeScript configuration
├── nest-cli.json                       # NestJS CLI configuration
└── README.md                           # Project readme
```

---

## Getting Started

### Prerequisites
- Node.js v18+ and npm/yarn
- PostgreSQL v12+ installed and running
- Git

### Installation Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd vivameal_backend
   ```

2. **Install dependencies**
   ```bash
   yarn install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials
   ```

4. **Create database**
   ```bash
   # Create PostgreSQL database
   createdb viva_meal
   ```

5. **Start the application**
   ```bash
   # Development mode with hot reload
   yarn start:dev

   # Production mode
   yarn build
   yarn start:prod
   ```

6. **Access API documentation**
   - Open browser: `http://localhost:3000/api`

---

## Architecture & Design Decisions

### Module-Based Architecture

The project follows NestJS's modular architecture pattern, separating concerns into distinct modules:

- **Auth Module**: Handles authentication (registration, login, token generation)
- **Users Module**: Manages user data and CRUD operations
- **Each module is self-contained** with its own controllers, services, DTOs, and guards

### Why This Architecture?

1. **Separation of Concerns**: Each module has a single responsibility
2. **Reusability**: Modules can be easily reused across different parts of the application
3. **Testability**: Smaller, focused modules are easier to test
4. **Scalability**: Easy to add new features as separate modules
5. **Maintainability**: Clear structure makes the codebase easier to understand and modify

### Authentication Strategy

**Why Passport.js with JWT?**

- **Passport.js**: Industry-standard authentication middleware with 500+ strategies
- **JWT (JSON Web Tokens)**: Stateless authentication, no session storage needed
- **Local Strategy**: Validates username/password on login
- **JWT Strategy**: Validates tokens on subsequent requests

**Flow:**
1. User logs in with email/password → LocalStrategy validates
2. On success, JWT token generated and returned
3. Client stores token and sends it in Authorization header
4. JwtStrategy validates token on protected routes

### Database Design

**Why TypeORM?**

- **TypeScript support** with decorators
- **Active Record pattern** - entities know how to persist themselves
- **Migration support** for database schema changes
- **Auto-sync in development** (disable in production!)

---

## Authentication Flow

### Registration Flow

```
Client                    AuthController              AuthService              UsersService
  |                            |                         |                        |
  |-- POST /auth/register --->|                         |                        |
  |  {email, name, password}   |                         |                        |
  |                            |                         |                        |
  |                            |-- register() --------->|                        |
  |                            |                         |                        |
  |                            |                         |-- hash password ----->|
  |                            |                         |                        |
  |                            |                         |-- create() ---------->|
  |                            |                         |  (save to DB)         |
  |                            |                         |<------ user ---------|
  |                            |                         |                        |
  |                            |<-- user (no password) --|                        |
  |                            |                         |                        |
  |<-- {id, email, name} -------|                         |                        |
```

### Login Flow

```
Client           LocalAuthGuard        LocalStrategy      AuthService           UsersService
  |                     |                    |                  |                     |
  |-- POST /auth/login (credentials) ---->|                  |                     |
  |                     |                    |                  |                     |
  |                     |--- validate() ---->|                  |                     |
  |                     |                    |                  |                     |
  |                     |                    |-- validateUser ->|                     |
  |                     |                    |                  |                     |
  |                     |                    |                  |-- findByEmail() --->|
  |                     |                    |                  |                     |
  |                     |                    |                  |<-- user ------------|
  |                     |                    |                  |                     |
  |                     |                    |                  |-- bcrypt.compare()--|
  |                     |                    |                  |                     |
  |                     |                    |<-- user or null --|                     |
  |                     |<-- user ----------|                  |                     |
  |<-- JWT token -------|                    |                  |                     |
```

### Protected Route Flow

```
Client           JwtAuthGuard         JwtStrategy        AuthService         UsersService
  |                    |                    |                  |                    |
  |-- GET /users (Authorization: Bearer token) -------->|                     |
  |                    |                    |                  |                    |
  |                    |--- validate() ---->|                  |                     |
  |                    |                    |                  |                     |
  |                    |                    |-- decode token ->|                     |
  |                    |                    |                  |                     |
  |                    |                    |-- findOne() ------------------------->|
  |                    |                    |                  |                     |
  |                    |                    |                  |<-- user ------------|
  |                    |                    |                  |                     |
  |                    |                    |<-- user (no pwd) --|                     |
  |                    |<-- user ----------|                  |                     |
  |<-- user data ------|                    |                  |                     |
```

---

## API Endpoints

### Public Endpoints (No Authentication Required)

#### 1. Register User
- **Endpoint:** `POST /auth/register`
- **Request Body:**
  ```json
  {
    "email": "user@example.com",
    "name": "John Doe",
    "password": "SecurePass123!"
  }
  ```
- **Response:** `201 Created`
  ```json
  {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "createdAt": "2024-01-06T10:00:00.000Z",
    "updatedAt": "2024-01-06T10:00:00.000Z"
  }
  ```

#### 2. Login
- **Endpoint:** `POST /auth/login`
- **Request Body:**
  ```json
  {
    "email": "user@example.com",
    "password": "SecurePass123!"
  }
  ```
- **Response:** `200 OK`
  ```json
  {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
  ```

### Protected Endpoints (JWT Required)

Click "Authorize" button in Swagger UI and enter your JWT token.


## Development Workflow

### Running the Application

```bash
# Development mode (with hot reload)
yarn start:dev

# Debug mode
yarn start:debug

# Production build
yarn build
yarn start:prod
```

### Code Quality

```bash
# Lint code
yarn lint

# Format code with Prettier
yarn format
```

### Database Synchronization

**Development:**
- TypeORM auto-syncs schema changes (controlled by `NODE_ENV=development`)
- Safe for development, **NEVER** use in production

**Production:**
- Disable synchronization: `synchronize: false` in app.module.ts
- Use migrations instead: https://typeorm.io/#/migrations

---

## Database Schema

### Users Table

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Entity Definition:** `src/users/entities/user.entity.ts`

---

## Environment Variables

Create a `.env` file in the project root:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=viva_meal
DB_PASSWORD=viva_meal_password
DB_DATABASE=viva_meal

# Application
PORT=3000
NODE_ENV=development

# JWT Configuration
JWT_SECRET=your-secret-key-change-this-in-production
JWT_EXPIRATION=1d
```

**Important:**
- Never commit `.env` to git (already in `.gitignore`)
- Use strong, unique `JWT_SECRET` in production
- Change `JWT_EXPIRATION` based on security requirements

---

## Common Tasks

### Adding a New Module

```bash
# Generate module with NestJS CLI
nest g module modules
nest g service modules
nest g controller modules

# Or manually create files and import in app.module.ts
```

### Adding a New Endpoint

1. Add DTO in `module/dto/`
2. Add method in controller with decorators:
   ```typescript
   @Post()
   @ApiOperation({ summary: 'Description' })
   @ApiBody({ type: CreateDto })
   @ApiResponse({ status: 201, type: ResponseDto })
   async create(@Body() dto: CreateDto) {
     return this.service.create(dto);
   }
   ```
3. Implement business logic in service
4. Add JWT guard if needed: `@UseGuards(JwtAuthGuard)`

---

## Troubleshooting

### Common Issues

**1. "Unable to connect to database"**
- Check PostgreSQL is running: `sudo systemctl status postgresql`
- Verify database credentials in `.env`
- Ensure database exists.

**2. "Invalid JWT"**
- Check `JWT_SECRET` in `.env` matches between server and client
- Ensure token hasn't expired (check `JWT_EXPIRATION`)

---

## Next Steps for Developers

1. **Explore the codebase** - Start with `src/main.ts`, then `auth/` and `users/` modules
2. **Test the API** - Use Swagger UI at `http://localhost:3000/api`
3. **Read NestJS docs** - https://docs.nestjs.com
4. **Add new features** - Follow the modular pattern established

---

## Questions?

- **NestJS Documentation:** https://docs.nestjs.com
- **TypeORM Documentation:** https://typeorm.io
- **Passport.js Documentation:** http://www.passportjs.org

---

*Last updated: January 6, 2026*
