# NEXUS - AI Superintelligence as a Service

## Overview

NEXUS is a full-stack AI-powered development assistance platform that provides "superintelligence as a service" to developers. The application combines a modern React frontend with an Express.js backend, offering AI-powered problem-solving capabilities through both OpenAI and Anthropic models.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **UI Framework**: Shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom NEXUS theme variables
- **State Management**: TanStack Query (React Query) for server state
- **Routing**: Wouter for lightweight client-side routing
- **Form Management**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ESM modules
- **Database**: PostgreSQL with Drizzle ORM
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **AI Integration**: Multi-model support (OpenAI GPT-4o, Anthropic Claude Sonnet 4)
- **Authentication**: API key-based authentication with bcrypt password hashing
- **Session Management**: Express sessions with PostgreSQL store

### Project Structure
```
├── client/          # React frontend application
├── server/          # Express.js backend application  
├── shared/          # Shared types and schemas
├── migrations/      # Database migration files
└── dist/           # Production build output
```

## Key Components

### Database Schema
The application uses three main database tables:
- **users**: Stores user credentials and API keys
- **api_requests**: Tracks all AI requests with context and solutions
- **rate_limits**: Implements rate limiting per user

### AI Service Integration
- **Multi-model Support**: Supports both OpenAI (GPT-4o) and Anthropic (Claude Sonnet 4) models
- **Contextual Processing**: Accepts problem descriptions with optional context (language, framework, codebase)
- **Structured Responses**: Returns solutions with approach, recommendations, and confidence scores
- **Performance Tracking**: Measures and stores processing times for analytics

### Authentication System
- **API Key Generation**: Creates unique API keys for each user account
- **Bearer Token Authentication**: Uses Authorization header for API access
- **Rate Limiting**: Implements sliding window rate limiting (1000 requests/hour default)
- **Password Security**: Uses bcrypt for secure password hashing

### Frontend Features
- **Interactive API Explorer**: Test API endpoints directly in the browser
- **Real-time Console**: Live system logs and request monitoring
- **Responsive Design**: Mobile-first design with Tailwind CSS
- **Component Library**: Comprehensive UI components from Shadcn/ui
- **Theme System**: Custom NEXUS branding with CSS variables

## Data Flow

1. **User Registration**: Users create accounts with username/password
2. **API Key Generation**: System generates unique API keys for authentication
3. **Request Processing**: 
   - Client sends problem description with optional context
   - Server validates API key and checks rate limits
   - AI service processes request using selected model
   - Response includes solution, confidence, and processing time
4. **Data Storage**: All requests and responses are logged for analytics
5. **Real-time Updates**: Console displays live system activity

## External Dependencies

### AI Services
- **OpenAI API**: GPT-4o model for code generation and problem solving
- **Anthropic API**: Claude Sonnet 4 for advanced reasoning capabilities

### Database
- **Neon Database**: Serverless PostgreSQL with connection pooling
- **Drizzle ORM**: Type-safe database access with schema validation

### Development Tools
- **Replit Integration**: Configured for seamless Replit development environment
- **Vite Plugins**: Runtime error handling and development enhancements
- **TypeScript**: Full type safety across frontend and backend

### UI Components
- **Radix UI**: Headless UI primitives for accessibility
- **Lucide React**: Icon library for consistent iconography
- **Tailwind CSS**: Utility-first CSS framework

## Deployment Strategy

### Production Build
- **Frontend**: Vite builds optimized static assets to `dist/public`
- **Backend**: ESBuild bundles server code to `dist/index.js`
- **Environment**: NODE_ENV controls development vs production behavior

### Replit Configuration
- **Modules**: Node.js 20, Web, PostgreSQL 16
- **Ports**: Application runs on port 5000, exposed as port 80
- **Auto-scaling**: Configured for Replit's autoscale deployment target

### Environment Variables
- `DATABASE_URL`: PostgreSQL connection string
- `OPENAI_API_KEY`: OpenAI API authentication
- `ANTHROPIC_API_KEY`: Anthropic API authentication
- `NODE_ENV`: Environment mode (development/production)

## Changelog

```
Changelog:
- June 25, 2025. Initial setup
```

## User Preferences

```
Preferred communication style: Simple, everyday language.
```