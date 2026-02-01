# Product Price Aggregator API

A NestJS-based service that aggregates pricing and availability data for digital products from multiple third-party providers.

## Overview

This service collects, normalizes, and serves pricing data for digital products (e-books, software licenses, digital courses) from multiple simulated external providers. It features real-time data aggregation, price history tracking, and efficient querying capabilities.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Product Price Aggregator                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐    │
│  │  Provider A  │     │  Provider B  │     │  Provider C  │    │
│  │  (E-books)   │     │  (Software)  │     │  (Courses)   │    │
│  └──────┬───────┘     └──────┬───────┘     └──────┬───────┘    │
│         │                    │                    │             │
│         └────────────────────┼────────────────────┘             │
│                              │                                   │
│                    ┌─────────▼─────────┐                        │
│                    │   Aggregation     │                        │
│                    │   Service         │                        │
│                    │   (Concurrent)    │                        │
│                    └─────────┬─────────┘                        │
│                              │                                   │
│                    ┌─────────▼─────────┐                        │
│                    │   Data            │                        │
│                    │   Normalization   │                        │
│                    └─────────┬─────────┘                        │
│                              │                                   │
│                    ┌─────────▼─────────┐                        │
│                    │   PostgreSQL      │                        │
│                    │   (via Prisma)    │                        │
│                    └─────────┬─────────┘                        │
│                              │                                   │
│                    ┌─────────▼─────────┐                        │
│                    │   REST API        │                        │
│                    │   + SSE Stream    │                        │
│                    └───────────────────┘                        │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Tech Stack

- **Framework**: NestJS (TypeScript)
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Documentation**: Swagger (OpenAPI)
- **Containerization**: Docker / Docker Compose

## Features

- **Multi-Provider Aggregation**: Fetches data from 3 simulated providers with different data formats
- **Concurrent Data Fetching**: Uses `Promise.allSettled` for efficient parallel requests
- **Data Normalization**: Transforms varied provider formats into a consistent schema
- **Price History Tracking**: Records all price and availability changes with timestamps
- **Stale Data Detection**: Marks products as stale if not updated within configurable threshold
- **RESTful API**: Full CRUD operations with filtering, pagination, and search
- **Real-time Updates**: SSE (Server-Sent Events) stream for live data visualization
- **Retry Logic**: Exponential backoff for failed provider requests
- **Swagger Documentation**: Interactive API documentation

## Prerequisites

- Node.js (v18+)
- Docker and Docker Compose
- npm

## Setup Instructions

### 1. Clone and Install Dependencies

```bash
cd muff-task
npm install
```

### 2. Environment Configuration

Copy the example environment file:

```bash
cp .env.example .env
```

Default configuration:
- Database URL: `postgresql://postgres:postgres@localhost:5432/product_aggregator`
- Port: `3000`
- Fetch Interval: `10000ms` (10 seconds)
- Stale Threshold: `60000ms` (60 seconds)

### 3. Start PostgreSQL

```bash
docker-compose up -d
```

### 4. Run Database Migrations

```bash
npx prisma migrate dev --name init
```

### 5. Generate Prisma Client

```bash
npx prisma generate
```

### 6. Start the Application

Development mode:
```bash
npm run start:dev
```

Production mode:
```bash
npm run build
npm run start:prod
```

## API Documentation

Access Swagger documentation at: **http://localhost:3000/api**

### Endpoints

#### Products

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/products` | List all products with pagination and filters |
| GET | `/products/:id` | Get product details with price history |
| GET | `/products/changes` | Get products with recent changes |
| GET | `/products/stream` | SSE stream for real-time updates |

#### Query Parameters for `/products`

| Parameter | Type | Description |
|-----------|------|-------------|
| `name` | string | Filter by product name (partial match) |
| `provider` | string | Filter by provider name |
| `minPrice` | number | Minimum price filter |
| `maxPrice` | number | Maximum price filter |
| `availability` | boolean | Filter by availability |
| `includeStale` | boolean | Include stale products (default: false) |
| `page` | number | Page number (default: 1) |
| `limit` | number | Items per page (default: 10) |

#### Query Parameters for `/products/changes`

| Parameter | Type | Description |
|-----------|------|-------------|
| `minutes` | number | Timeframe in minutes (default: 60) |
| `page` | number | Page number (default: 1) |
| `limit` | number | Items per page (default: 10) |

#### Simulated Providers

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/providers/provider-a` | E-books (standard format) |
| GET | `/providers/provider-b` | Software licenses (different field names) |
| GET | `/providers/provider-c` | Digital courses (nested structure) |

## Real-time Visualization

Access the live data view at: **http://localhost:3000/live**

This simple HTML page demonstrates the SSE stream functionality, showing product data updates in real-time.

## Running Tests

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## Design Decisions & Trade-offs

### 1. Simulated Providers as Internal Endpoints
- **Decision**: Providers are simulated as endpoints within the same NestJS application
- **Rationale**: Simplifies setup and testing while demonstrating the architecture
- **Trade-off**: In production, these would be external services

### 2. Periodic Polling vs WebSocket
- **Decision**: Used interval-based polling with configurable frequency
- **Rationale**: Simpler to implement and debug; external APIs typically don't support push notifications
- **Trade-off**: Slight delay in data freshness (configurable via `FETCH_INTERVAL_MS`)

### 3. SSE for Real-time Updates
- **Decision**: Server-Sent Events instead of WebSocket
- **Rationale**: Simpler protocol, HTTP-based, sufficient for one-way data flow
- **Trade-off**: No bidirectional communication

### 4. Separate Price History Table
- **Decision**: Dedicated `PriceHistory` table with foreign key to `Product`
- **Rationale**: Maintains full audit trail without bloating the main product table
- **Trade-off**: Additional storage and join operations

### 5. Stale Data Marking
- **Decision**: Boolean `isStale` flag rather than automatic deletion
- **Rationale**: Preserves data integrity; consumers can decide how to handle stale data
- **Trade-off**: Manual cleanup may be needed over time

### 6. Concurrent Fetching with `Promise.allSettled`
- **Decision**: Used `Promise.allSettled` instead of `Promise.all`
- **Rationale**: Allows partial success - one provider failure doesn't block others
- **Trade-off**: Need to handle mixed success/failure results

### 7. Database Indexing Strategy
- **Decision**: Indexes on frequently queried fields (name, price, availability, providerId, lastUpdated)
- **Rationale**: Optimizes common query patterns
- **Trade-off**: Slightly slower writes

## Project Structure

```
src/
├── aggregation/           # Data aggregation service
│   ├── aggregation.module.ts
│   └── aggregation.service.ts
├── common/
│   └── interfaces/        # Shared interfaces
├── prisma/                # Prisma service module
│   ├── prisma.module.ts
│   └── prisma.service.ts
├── products/              # Products API module
│   ├── dto/
│   ├── products.controller.ts
│   ├── products.module.ts
│   └── products.service.ts
├── providers/             # Simulated providers
│   ├── providers.controller.ts
│   ├── providers.module.ts
│   └── providers.service.ts
├── app.module.ts
└── main.ts
prisma/
└── schema.prisma          # Database schema
public/
└── index.html             # Real-time visualization page
```

## Configuration

Environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | - | PostgreSQL connection string |
| `PORT` | 3000 | Application port |
| `FETCH_INTERVAL_MS` | 10000 | Data fetch interval in ms |
| `STALE_THRESHOLD_MS` | 60000 | Time before data is marked stale |

## License

MIT
