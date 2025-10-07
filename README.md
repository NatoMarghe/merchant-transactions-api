# Merchant Transactions API

Orchestration API for merchant transactions implemented with **Hexagonal Architecture** (Ports and Adapters) in Node.js v20 with Express.

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Features](#features)
- [Setup](#setup)
- [API Documentation](#api-documentation)
- [Concurrency Handling](#concurrency-handling)
- [Security](#security)
- [Technologies](#technologies)

## 🎯 Overview

This API orchestrates the creation of payment transactions and receivables for merchants, ensuring data consistency and unique ID generation using a distributed numerator service.

### Key Features

- ✅ **Hexagonal Architecture** for clean separation of concerns
- ✅ **Atomic numerator increment** using test-and-set operations
- ✅ **High concurrency support** with exponential backoff (20 retries)
- ✅ **Automatic fee calculation** based on payment method
- ✅ **Sensitive data masking** (credit card numbers, CVV)
- ✅ **Comprehensive validation** with detailed error messages
- ✅ **Docker support** for easy deployment

## 🏗️ Architecture

### Hexagonal Architecture (Ports and Adapters)

```
orchestrator-api/
├── src/
│   ├── domain/                    # 🔷 Domain Layer (business core)
│   │   ├── entities/
│   │   │   ├── Transaction.js     # Transaction entity with validations
│   │   │   ├── Receivable.js      # Receivable entity
│   │   │   └── TestAndSet.js      # Test-and-set entity
│   │   └── ports/                 # Interfaces/Ports
│   │       ├── NumeratorService.js
│   │       └── TransactionService.js
│   │
│   ├── application/               # ⚙️ Application Layer (use cases)
│   │   └── use-cases/
│   │       └── CreateTransactionUseCase.js
│   │
│   ├── infrastructure/            # 🔌 Infrastructure Layer (adapters)
│   │   ├── http/
│   │   │   ├── controllers/
│   │   │   ├── routes/
│   │   │   ├── middlewares/
│   │   │   └── app.js
│   │   └── services/
│   │       ├── NumeratorServiceImpl.js
│   │       └── TransactionServiceImpl.js
│   │
│   └── index.js                   # Entry point & DI
```

### Architecture Layers

1. **Domain**: Pure business logic and validation rules
2. **Application**: Use case orchestration
3. **Infrastructure**: External adapters (HTTP, APIs, databases)

## ✨ Features

### Transaction Creation Flow

```
1. POST /api/transactions
   ↓
2. Validate transaction data (fail-fast)
   ↓
3. Get current numerator value
   ↓
4. Atomically increment numerator (test-and-set with retries)
   ↓
5. Generate unique IDs: trx-{merchantId}-{numeratorID}-{timestamp}
   ↓
6. Save transaction (last 4 card digits only)
   ↓
7. Calculate and save receivable with fees
   ↓
8. Return masked response
```

### Fee Calculation Rules

| Payment Method | Receivable Status | Payment Date        | Fee |
|---------------|-------------------|---------------------|-----|
| **debit_card** | `paid` | Creation date (D+0) | 2-3% |
| **credit_card** | `waiting_funds` | D+30 days | 4-5% |

**Example**: Transaction of $100.00 with credit_card (4% fee) → Merchant receives $96.00

### ID Generation

**Transaction ID Format**: `trx-{merchantId}-{numeratorID}-{timestamp}`
- Example: `trx-1234-105-20251007143025123`

**Receivable ID Format**: `recv-{merchantId}-{numeratorID}-{timestamp}`
- Example: `recv-1234-105-20251007143025123`

**Timestamp Format**: `YYYYMMDDHHMMSSmmm` (Year-Month-Day-Hour-Minute-Second-Milliseconds)

## 🚀 Setup

### Prerequisites

- Docker and Docker Compose
- Node.js v20+ (if running locally)

### Quick Start

1. **Clone the repository**
```bash
git clone <repository-url>
cd merchant-transactions-api-rmmpbx
```

2. **Start all services with Docker Compose**
```bash
docker-compose up -d
```

This will start:
- **orchestrator-api** on port `3030`
- **numerator-api** on port `3000`
- **json-server** (transactions DB) on port `8080`

3. **Verify services are running**
```bash
curl http://localhost:3030/health
curl http://localhost:3000/numerator
curl http://localhost:8080/db
```

### Environment Variables

Configure in `docker-compose.yml` or `.env`:

```bash
# Server
PORT=3030
NODE_ENV=development

# External APIs (using Docker service names)
NUMERATOR_API_URL=http://numerator-api:3000
TRANSACTION_API_URL=http://json-server:8080

# Fee Discounts (%)
DISCOUNT_DEBIT_CARD=2
DISCOUNT_CREDIT_CARD=4
```

## 📡 API Documentation

### Health Check

```bash
GET /health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-10-07T...",
  "service": "merchant-transactions-orchestrator"
}
```

### Create Transaction

```bash
POST /api/transactions
Content-Type: application/json
```

**Request Body:**
```json
{
  "merchantId": "5678",
  "value": "400",
  "description": "REMERA LISA",
  "method": "credit_card",
  "cardNumber": "8634",
  "cardHolderName": "Nato Test",
  "cardExpirationDate": "01/30",
  "cardCvv": "209"
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "Transaction created successfully",
  "data": {
    "transaction": {
      "id": "trx-5678-105-20251007143025123",
      "merchantId": "5678",
      "value": "400",
      "description": "REMERA LISA",
      "method": "credit_card",
      "cardNumber": "****8634",
      "cardHolderName": "Nato Test",
      "cardExpirationDate": "01/30",
      "cardCvv": "***",
      "createdAt": "2025-10-07T..."
    },
    "receivable": {
      "id": "recv-5678-105-20251007143025123",
      "status": "waiting_funds",
      "create_date": "06/11/2025",
      "subtotal": "400",
      "discount": "4",
      "total": "384.00",
      "transaction_id": "trx-5678-105-20251007143025123"
    }
  }
}
```

**Validation Error Response (400):**
```json
{
  "success": false,
  "message": "Validation error",
  "errors": [
    "merchantId is required",
    "cardNumber is required for card payments"
  ]
}
```

### Validation Rules

- ✅ Required fields: `merchantId`, `value`, `description`, `method`
- ✅ `value` must be a number greater than 0
- ✅ `method` must be one of: `credit_card`, `debit_card`, `cash`, `bank_transfer`
- ✅ For card payments, required: `cardNumber`, `cardHolderName`, `cardExpirationDate`, `cardCvv`
- ✅ Expiration date format: `MM/YY`
- ✅ Card must not be expired (valid until last day of expiration month)
- ✅ CVV must be 3 or 4 digits

## 🔄 Concurrency Handling

### Test-and-Set with Exponential Backoff

The API handles high concurrency using atomic test-and-set operations with intelligent retry logic:

```javascript
Max Retries: 20
Retry on: "Numerator does not match the expected old value."
Backoff: Exponential after 5 retries
```

#### Retry Schedule

| Retry | Wait Time | Notes |
|-------|-----------|-------|
| 1-5 | 0 ms | Fast retries for normal contention |
| 6 | 200 ms | Exponential backoff starts |
| 7 | 400 ms | |
| 8 | 800 ms | |
| 9-20 | 1000 ms | Capped at 1 second |

#### Concurrency Example

```
Request A, B, C arrive simultaneously (numerator = 100):

Request A: test-and-set(100→101) → ✓ Success! ID = 100
Request B: test-and-set(100→101) → ❌ Conflict!
           Retry: test-and-set(101→102) → ✓ Success! ID = 101
Request C: test-and-set(100→101) → ❌ Conflict!
           Retry: test-and-set(101→102) → ❌ Conflict!
           Retry: test-and-set(102→103) → ✓ Success! ID = 102
```

**Result**: Each request gets a unique numerator ID without gaps.

### Benefits

1. ✅ **No race conditions**: Atomic operations ensure consistency
2. ✅ **High throughput**: Handles concurrent requests efficiently
3. ✅ **No ID gaps**: Failed validations don't waste numerator IDs
4. ✅ **Resilient**: Automatic retries handle transient conflicts
5. ✅ **Scalable**: Backoff prevents thundering herd problem

## 🔒 Security

### Sensitive Data Protection

- **Credit Card Numbers**: Only last 4 digits stored and returned (`****8634`)
- **CVV**: Always masked in responses (`***`)
- **No full card data**: Never persisted or logged

### Example

**Input:**
```json
{
  "cardNumber": "1234567890128634",
  "cardCvv": "209"
}
```

**Stored:**
```json
{
  "cardNumber": "8634",
  "cardCvv": "209"
}
```

**Returned:**
```json
{
  "cardNumber": "****8634",
  "cardCvv": "***"
}
```

## 🛠️ Technologies

- **Node.js** v20
- **Express** v4.18
- **ES Modules** (import/export)
- **Docker** & Docker Compose
- **Fetch API** for HTTP communication
- **dotenv** for configuration

## 🧪 Testing

### Manual Testing

```bash
# Create a debit card transaction
curl -X POST http://localhost:3030/api/transactions \
  -H "Content-Type: application/json" \
  -d '{
    "merchantId": "1234",
    "value": "100",
    "description": "T-Shirt Black/M",
    "method": "debit_card",
    "cardNumber": "3486",
    "cardHolderName": "John Doe",
    "cardExpirationDate": "12/28",
    "cardCvv": "123"
  }'

# Create a credit card transaction
curl -X POST http://localhost:3030/api/transactions \
  -H "Content-Type: application/json" \
  -d '{
    "merchantId": "5678",
    "value": "400",
    "description": "REMERA LISA",
    "method": "credit_card",
    "cardNumber": "8634",
    "cardHolderName": "Nato Test",
    "cardExpirationDate": "01/30",
    "cardCvv": "209"
  }'
```

### Load Testing (Concurrency)

Test with 50 concurrent requests:

```bash
for i in {1..50}; do
  curl -X POST http://localhost:3030/api/transactions \
    -H "Content-Type: application/json" \
    -d '{
      "merchantId": "test",
      "value": "100",
      "description": "Test",
      "method": "credit_card",
      "cardNumber": "1234",
      "cardHolderName": "Test",
      "cardExpirationDate": "12/30",
      "cardCvv": "123"
    }' &
done
wait
```

**Expected**: All 50 transactions should succeed with unique IDs.

## 📊 Monitoring

### Logs

Watch for these patterns in the logs:

```
=== Starting transaction creation ===
1. Getting current numerator value...
2. Atomically incrementing numerator...
✓ Test-and-set succeeded after 2 retries
✓ Reserved numerator ID: 102
3. Transaction ID generated: trx-5678-102-20251007...
4. Saving transaction to external API...
✓ Transaction saved: trx-5678-102-20251007...
5. Generating receivable...
6. Saving receivable to external API...
✓ Receivable saved: recv-5678-102-20251007...
=== Transaction created successfully ===
```

### View Logs

```bash
# All services
docker-compose logs -f

# Only orchestrator
docker-compose logs -f orchestrator-api

# Last 100 lines
docker-compose logs --tail=100 orchestrator-api
```

## 🐛 Troubleshooting

### ECONNREFUSED Error

If you get connection refused errors, ensure Docker services are using service names:

```yaml
environment:
  - NUMERATOR_API_URL=http://numerator-api:3000  # ✓ Correct
  - NUMERATOR_API_URL=http://localhost:3000      # ✗ Wrong
```

### Restart Services

```bash
# Restart specific service
docker-compose restart orchestrator-api

# Restart all
docker-compose down
docker-compose up -d
```

### Check Service Health

```bash
# Orchestrator API
curl http://localhost:3030/health

# Numerator API
curl http://localhost:3000/numerator

# Transaction DB
curl http://localhost:8080/db
```

## 📚 Additional Documentation

- [Orchestrator API Detailed Docs](./orchestrator-api/README.md)
- [Español README](./README-es-ar.md)
- [Português README](./README-pt-br.md)

## 🎯 Design Decisions

### Why Hexagonal Architecture?

- **Testability**: Each layer can be tested independently
- **Flexibility**: Easy to swap implementations (HTTP → gRPC, etc.)
- **Maintainability**: Clear separation of concerns
- **Scalability**: Business logic independent of infrastructure

### Why Test-and-Set?

- **Atomic operations**: No race conditions
- **No distributed locks**: Simpler than lock/unlock pattern
- **Better performance**: No lock contention
- **Automatic conflict resolution**: Built-in retry logic

### Why Exponential Backoff?

- **Reduces server load**: Prevents thundering herd
- **Better success rate**: Gives time for conflicts to resolve
- **Graceful degradation**: Handles high concurrency smoothly

## 📝 License

[Your License Here]

## 👥 Contributing

[Your Contributing Guidelines Here]