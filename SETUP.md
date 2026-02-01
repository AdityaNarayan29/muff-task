# Setup Guide

Follow these steps to run the Product Price Aggregator.

## Prerequisites

- Node.js v18+
- Docker Desktop

## Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Start PostgreSQL

```bash
docker compose up -d postgres
```

Wait a few seconds for the database to be ready.

### 3. Run Database Migration

```bash
npx prisma migrate dev --name init
```

### 4. Generate Prisma Client

```bash
npx prisma generate
```

### 5. Start the Application

```bash
npm run start:dev
```

## Access Points

| URL | Description |
|-----|-------------|
| http://localhost:3000/api | Swagger API Documentation |
| http://localhost:3000/live | Real-time Data Visualization |
| http://localhost:3000/products | Products API |
| http://localhost:3000/products/changes | Recent Price Changes |

## Quick Test

```bash
# Get all products
curl http://localhost:3000/products

# Get provider data directly
curl http://localhost:3000/providers/provider-a
```

## Stop the Application

Press `Ctrl+C` in the terminal running the app.

To stop PostgreSQL:

```bash
docker compose down
```
