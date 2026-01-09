# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Running the Application
```bash
yarn start:dev     # Development mode with hot reload
yarn start:debug   # Debug mode
yarn build         # Build for production
yarn start:prod    # Run production build
```

### Testing
```bash
yarn test          # Run unit tests
yarn test:e2e      # Run end-to-end tests
yarn test:cov      # Run tests with coverage
yarn test:watch    # Watch mode for tests
```

### Code Quality
```bash
yarn lint          # Run ESLint with auto-fix
yarn format        # Format code with Prettier
```

### Database Operations
```bash
# Connect to PostgreSQL database directly
PGPASSWORD=viva_meal_password psql -h localhost -U viva_meal -d viva_meal

# Create database (first time setup)
createdb viva_meal

# Migration commands
yarn migration:generate <migration-name>  # Generate migration from entity changes
yarn migration:run                         # Run pending migrations
yarn migration:revert                      # Revert last migration
yarn migration:show                        # Show all migrations and their status
```

## Project Overview

**VivaMeal** is a company meal management system where employees can toggle their meal attendance (lunch and snacks) for each day of the month, and admins can view who's eating each day.

### Core Features
- **Employee Features**:
  - Toggle meal attendance (on/off) for each day
  - View food menu (lunch and snacks)
  - Update meal preferences daily

- **Admin Features**:
  - View all employees and their meal attendance
  - See who's eating each day
  - Manage menu items (lunch and snacks)

### Module Structure
The application follows NestJS's modular architecture. Currently implemented modules:

1. **Auth Module** (`src/auth/`)
   - Handles user registration and login
   - Manages JWT token generation and validation
   - Uses Passport.js with Local and JWT strategies
   - Registration includes email format validation, password strength checks (min 6 chars)
   - Custom error handling for duplicate emails (409 Conflict)

2. **Users Module** (`src/users/`)
   - Manages user CRUD operations
   - Handles database interactions through TypeORM
   - Custom exceptions for user existence errors
   - Passwords are hashed with bcrypt (10 salt rounds) before storage
   - **TODO**: Add role-based access control (employee vs admin)

### Modules to Be Implemented
3. **Meals Module** (TODO)
   - Daily meal attendance tracking
   - User can toggle lunch/snacks for each day
   - Entities: MealAttendance (userId, date, isLunch, isSnacks)

4. **Menus Module** (TODO)
   - Menu management for lunch and snacks
   - Admin can create/update menu items
   - Employees can view current menu
   - Entities: MenuItem (name, type: lunch/snacks, date, description)

### Database Configuration
- **ORM**: TypeORM with PostgreSQL
- **Entities**: Auto-discovered from `**/*.entity{.ts,.js}` pattern
- **Synchronization**: Enabled in `NODE_ENV=development` only
- **Connection**: Configured via environment variables using `@nestjs/config`

### Authentication Flow
1. **Registration**: `POST /auth/register` → Validates input → Hashes password → Creates user → Returns user data (no password)
2. **Login**: `POST /auth/login` → LocalStrategy validates credentials → JWT generated → Returns `{ access_token }`
3. **Protected Routes**: Use `@UseGuards(JwtAuthGuard)` decorator → Validates JWT in Authorization header

### Error Handling Pattern
Custom exceptions follow this pattern (as seen in recent register error handling):
```typescript
// Create custom exception in exceptions/ folder
export class CustomException extends HttpException {
  constructor(details) {
    super({
      statusCode: HttpStatus.XXX,
      message: 'Descriptive message',
      error: 'Error type',
    }, HttpStatus.XXX);
  }
}

// In service, catch database errors and transform
try {
  // database operation
} catch (error) {
  if (error instanceof QueryFailedError && error.driverError?.code === '23505') {
    throw new CustomException(details);
  }
  throw error;
}
```

### TypeORM Error Codes
- `23505`: Unique constraint violation (duplicate email)
- Check PostgreSQL error codes: https://www.postgresql.org/docs/current/errcodes-appendix.html

### API Documentation
- Swagger UI available at `http://localhost:3000/api`
- Decorators used: `@ApiTags()`, `@ApiOperation()`, `@ApiResponse()`, `@ApiBody()`
- All endpoints documented with success and error responses

## Environment Variables

Required in `.env` file (use `.env.example` as template):

```bash
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=viva_meal
DB_PASSWORD=viva_meal_password
DB_DATABASE=viva_meal

# Application
PORT=3000
NODE_ENV=development

# JWT
JWT_SECRET=your-secret-key-change-this-in-production
JWT_EXPIRATION=1d
```

## Code Style & Conventions

### DTOs and Validation
- Use `@nestjs/mapped-types` for DTO extension
- All DTOs are in `module/dto/` folders
- Manual validation in services (e.g., email regex, password length)

### Type Safety
- Always exclude password from responses: `const { password, ...result } = user;`
- Use TypeScript interfaces in `types/` folders for module-specific types
- Cast appropriately when returning DTOs

### Exception Handling
- Create custom exceptions in `exceptions/` folders within modules
- Catch `QueryFailedError` for database-level errors
- Always propagate exceptions to controllers for proper HTTP status codes
- Document error responses in Swagger with `@ApiResponse()` decorators

### Database Entities
- Use decorators: `@Entity()`, `@Column()`, `@PrimaryGeneratedColumn()`
- Unique constraints: `@Column({ unique: true })`
- Timestamps: `@CreateDateColumn()`, `@UpdateDateColumn()`

## Database Schema

### Existing Tables

**users**
```sql
id              UUID PRIMARY KEY
email           VARCHAR(255) UNIQUE NOT NULL
name            VARCHAR(255) NOT NULL
password        VARCHAR(255) NOT NULL
created_at      TIMESTAMP
updated_at      TIMESTAMP
```

### Planned Tables

**meal_attendances**
```sql
id              UUID PRIMARY KEY
user_id         UUID REFERENCES users(id)
date            DATE NOT NULL
is_lunch        BOOLEAN DEFAULT false
is_snacks       BOOLEAN DEFAULT false
created_at      TIMESTAMP
updated_at      TIMESTAMP
UNIQUE(user_id, date)
```

**menu_items**
```sql
id              UUID PRIMARY KEY
name            VARCHAR(255) NOT NULL
type            VARCHAR(50) NOT NULL  -- 'lunch' or 'snacks'
date            DATE NOT NULL
description     TEXT
created_by      UUID REFERENCES users(id)
created_at      TIMESTAMP
updated_at      TIMESTAMP
```

**user_roles** (for RBAC)
```sql
id              UUID PRIMARY KEY
user_id         UUID REFERENCES users(id)
role            VARCHAR(50) NOT NULL  -- 'employee' or 'admin'
created_at      TIMESTAMP
UNIQUE(user_id)
```

## Implementation Roadmap

### Phase 1: User Roles (Priority)
- Add `role` column to users table (enum: employee, admin)
- Update registration to include role (default: employee)
- Add role guard for protected admin routes
- Seed admin user

### Phase 2: Meal Attendance (Core Feature)
- Create meals module with CRUD operations
- Implement toggle endpoint: `PUT /meals/attendance/:date`
  - Body: `{ isLunch: boolean, isSnacks: boolean }`
- Query endpoints:
  - `GET /meals/attendance?month=2024-01` (employee view)
  - `GET /meals/attendance/:date` (admin view for specific date)

### Phase 3: Menu Management
- Create menus module
- Admin endpoints:
  - `POST /menus` (create menu item)
  - `PUT /menus/:id` (update menu item)
  - `DELETE /menus/:id` (delete menu item)
- Employee endpoints:
  - `GET /menus?date=2024-01-15&type=lunch`
  - `GET /menus/week?startDate=2024-01-15`

### Phase 4: Admin Dashboard
- `GET /admin/attendance/:date` returns list of employees eating
- `GET /admin/stats?month=2024-01` returns aggregate stats
- Export functionality for meal reports

## Important Notes

- **Never** enable `synchronize: true` in production
- **Always** hash passwords with bcrypt before database storage
- **Never** return passwords in API responses
- **Always** validate input data in services before database operations
- **Use** ESLint and Prettier before committing
- **Check** existing error handling patterns before implementing new ones
