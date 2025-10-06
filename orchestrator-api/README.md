# Merchant Transactions Orchestrator

API orquestadora de transacciones de comerciantes implementada con **Arquitectura Hexagonal** (Puertos y Adaptadores) en Node.js v20 con Express.

## 🏗️ Arquitectura Hexagonal

Este proyecto implementa una arquitectura hexagonal clara y escalable:

```
src/
├── domain/                         # 🔷 Capa de Dominio (núcleo del negocio)
│   ├── entities/                  # Entidades de dominio
│   │   ├── Transaction.js         # Entidad Transaction con validaciones
│   │   └── Receivable.js          # Entidad Receivable (a cobrar)
│   └── ports/                     # Interfaces/Puertos
│       ├── TransactionRepository.js
│       ├── NumeratorService.js    # Puerto para servicio de numerador
│       └── TransactionService.js  # Puerto para servicio de persistencia
│
├── application/                   # ⚙️ Capa de Aplicación (casos de uso)
│   └── use-cases/
│       └── CreateTransactionUseCase.js  # Orquestación completa
│
├── infrastructure/                # 🔌 Capa de Infraestructura (adaptadores)
│   ├── http/                     # Adaptador HTTP (Express)
│   │   ├── controllers/
│   │   │   └── TransactionController.js
│   │   ├── routes/
│   │   │   └── transactionRoutes.js
│   │   ├── middlewares/
│   │   │   └── errorHandler.js
│   │   └── app.js
│   ├── repositories/             # Adaptador de Persistencia
│   │   └── InMemoryTransactionRepository.js
│   └── services/                 # Adaptadores de servicios externos
│       ├── HttpNumeratorService.js     # Comunica con Numerator API
│       └── HttpTransactionService.js   # Comunica con Transaction API
│
└── index.js                      # Punto de entrada y DI
```

### Capas de la Arquitectura

1. **Domain (Dominio)**: Contiene la lógica de negocio pura
   - `Transaction.js`: Entidad con validaciones de negocio
   - `Receivable.js`: Entidad para registro de cobros
   - Puertos: Interfaces para servicios externos

2. **Application (Aplicación)**: Orquesta los casos de uso
   - `CreateTransactionUseCase.js`: Orquesta todo el flujo de creación

3. **Infrastructure (Infraestructura)**: Adaptadores externos
   - HTTP: Express, controladores, rutas
   - Servicios: Implementaciones de APIs externas

## 🔄 Flujo de Creación de Transacción

El proceso completo sigue estos pasos:

```
1. POST /api/transactions
   ↓
2. Bloquear numerador (POST /numerator/lock)
   ↓
3. Obtener numerador (GET /numerator)
   ↓
4. Generar ID transacción: trx-{merchantId}-{numeratorID}-{timestamp}
   ↓
5. Validar datos de transacción
   ↓
6. Guardar transacción (POST /transactions en API externa)
   ↓
7. Generar receivable con cálculos de descuento
   ↓
8. Guardar receivable (POST /receivables en API externa)
   ↓
9. Incrementar numerador (PUT /numerator)
   ↓
10. Desbloquear numerador (DELETE /numerator/lock)
    ↓
11. Retornar respuesta con transacción y receivable
```

## 🚀 Instalación

```bash
# Navegar al directorio
cd orchestrator

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env según necesidad
```

## ⚙️ Configuración

### Variables de Entorno (.env)

```bash
# Servidor
PORT=3030
NODE_ENV=development

# APIs Externas
NUMERATOR_API_URL=http://0.0.0.0:3000
TRANSACTION_API_URL=http://0.0.0.0:8080

# Descuentos
DISCOUNT_DEBIT_CARD=3      # Descuento para débito (%)
DISCOUNT_CREDIT_CARD=5     # Descuento para crédito (%)
```

### APIs Externas Requeridas

#### 1. Numerator API (puerto 3000)
- `POST /numerator/lock` - Bloquea el numerador
- `GET /numerator` - Obtiene el valor actual
- `PUT /numerator` - Actualiza el valor
- `DELETE /numerator/lock` - Desbloquea el numerador

#### 2. Transaction API (puerto 8080)
- `POST /transactions` - Guarda transacciones
- `POST /receivables` - Guarda receivables

## ▶️ Ejecución

```bash
# Modo desarrollo (con auto-reload)
npm run dev

# Modo producción
npm start
```

El servidor se iniciará en `http://localhost:3030` (configurable con PORT)

## 📡 API Endpoints

### Health Check
```bash
GET /health
```

**Respuesta:**
```json
{
  "status": "ok",
  "timestamp": "2025-10-06T...",
  "service": "merchant-transactions-orchestrator"
}
```

### Crear Transacción
```bash
POST /api/transactions
Content-Type: application/json
```

**Payload:**
```json
{
  "merchantId": "1234",
  "value": "100",
  "description": "T-Shirt Black/M",
  "method": "credit_card",
  "cardNumber": "3486",
  "cardHolderName": "Fonsi Julian",
  "cardExpirationDate": "04/28",
  "cardCvv": "290"
}
```

**Respuesta exitosa (201):**
```json
{
  "success": true,
  "message": "Transacción creada exitosamente",
  "data": {
    "transaction": {
      "id": "trx-1234-1-20251006143025123",
      "merchantId": "1234",
      "value": "100",
      "description": "T-Shirt Black/M",
      "method": "credit_card",
      "cardNumber": "****3486",
      "cardHolderName": "Fonsi Julian",
      "cardExpirationDate": "04/28",
      "cardCvv": "***",
      "createdAt": "2025-10-06T..."
    },
    "receivable": {
      "id": "recv-1234-1-20251006143025123",
      "status": "waiting_funds",
      "create_date": "05/11/2025",
      "subtotal": "100",
      "discount": "5",
      "total": "95.00",
      "transaction_id": "trx-1234-1-20251006143025123"
    }
  }
}
```

## 📋 Generación de IDs

### ID de Transacción
**Formato:** `trx-{merchantId}-{numeratorID}-{YYYYMMDDHHMMSSmmm}`

**Ejemplo:** `trx-1234-1-20251006143025123`
- `trx`: Prefijo de transacción
- `1234`: ID del comerciante
- `1`: Número del numerador
- `20251006143025123`: Timestamp (Año-Mes-Día-Hora-Minuto-Segundo-Milisegundos)

### ID de Receivable
**Formato:** `recv-{merchantId}-{numeratorID}-{YYYYMMDDHHMMSSmmm}`

**Ejemplo:** `recv-1234-1-20251006143025123`

## 💰 Cálculo de Receivables

### Status del Receivable
- `debit_card` → Status: `"paid"`
- `credit_card` → Status: `"waiting_funds"`

### Fecha de Creación (create_date)
- `debit_card` → Fecha actual (formato DD/MM/YYYY)
- `credit_card` → Fecha actual + 30 días (formato DD/MM/YYYY)

### Cálculo del Total
```
total = subtotal - (subtotal * discount / 100)
```

**Ejemplo con tarjeta de crédito:**
- Subtotal: 100
- Descuento: 5%
- Total: 100 - (100 * 5 / 100) = 95.00

## 🧪 Prueba con cURL

### Transacción con Tarjeta de Débito
```bash
curl -X POST http://localhost:3030/api/transactions \
  -H "Content-Type: application/json" \
  -d '{
    "merchantId": "1234",
    "value": "100",
    "description": "T-Shirt Black/M",
    "method": "debit_card",
    "cardNumber": "3486",
    "cardHolderName": "Fonsi Julian",
    "cardExpirationDate": "04/28",
    "cardCvv": "290"
  }'
```

### Transacción con Tarjeta de Crédito
```bash
curl -X POST http://localhost:3030/api/transactions \
  -H "Content-Type: application/json" \
  -d '{
    "merchantId": "1234",
    "value": "100",
    "description": "T-Shirt Black/M",
    "method": "credit_card",
    "cardNumber": "3486",
    "cardHolderName": "Fonsi Julian",
    "cardExpirationDate": "04/28",
    "cardCvv": "290"
  }'
```

## 📋 Validaciones Implementadas

La entidad `Transaction` implementa las siguientes validaciones:

- ✅ Campos requeridos: `merchantId`, `value`, `description`, `method`
- ✅ El `value` debe ser un número mayor a 0
- ✅ El `method` debe ser uno de: `credit_card`, `debit_card`, `cash`, `bank_transfer`
- ✅ Para pagos con tarjeta, son requeridos: `cardNumber`, `cardHolderName`, `cardExpirationDate`, `cardCvv`
- ✅ Formato de fecha de expiración: `MM/YY`
- ✅ Validación de tarjeta no vencida
- ✅ CVV debe tener 3 o 4 dígitos
- ✅ Enmascaramiento de datos sensibles en respuestas

## 🔒 Seguridad

- Los datos sensibles de la tarjeta (`cardNumber`, `cardCvv`) son enmascarados en las respuestas
- Solo se almacenan los últimos 4 dígitos del número de tarjeta en la API externa
- El CVV nunca se devuelve completo (siempre `***`)
- El numerador se bloquea durante todo el proceso para evitar condiciones de carrera

## 🛠️ Tecnologías

- **Node.js** v20
- **Express** v4.18
- **ES Modules** (import/export)
- **dotenv** para variables de entorno
- **CORS** habilitado
- **Fetch API** para comunicación con APIs externas

## 🎯 Arquitectura y Principios

### Inversión de Dependencias
El código del dominio y aplicación no depende de la infraestructura. Los servicios externos se comunican a través de puertos (interfaces).

### Separación de Responsabilidades
- **Dominio**: Reglas de negocio y validaciones
- **Aplicación**: Orquestación de casos de uso
- **Infraestructura**: Detalles técnicos (HTTP, APIs externas)

### Testabilidad
Gracias a la arquitectura hexagonal, cada capa puede ser testeada de forma independiente:
- Los casos de uso pueden testearse con mocks de los servicios
- Las entidades pueden testearse aisladamente
- Los servicios pueden testearse con APIs mockeadas

## 📝 Notas

- El numerador se bloquea al inicio del proceso y se desbloquea al final (o en caso de error)
- Si ocurre un error durante el proceso, se intenta desbloquear el numerador automáticamente
- La arquitectura permite reemplazar fácilmente los servicios HTTP por otros adaptadores (gRPC, mensajería, etc.)
- Solo los últimos 4 dígitos de la tarjeta se persisten en la API externa por seguridad

## 🔍 Debugging

Los logs muestran cada paso del proceso:
```
=== Iniciando creación de transacción ===
1. Bloqueando numerador...
✓ Numerador bloqueado exitosamente
2. Obteniendo valor del numerador...
✓ Numerador obtenido: 1
3. ID de transacción generado: trx-1234-1-20251006143025123
4. Guardando transacción en API externa...
✓ Transacción guardada: trx-1234-1-20251006143025123
5. Generando receivable...
6. Guardando receivable en API externa...
✓ Receivable guardado: recv-1234-1-20251006143025123
7. Actualizando numerador...
✓ Numerador actualizado a: 2
8. Desbloqueando numerador...
✓ Numerador desbloqueado exitosamente
=== Transacción creada exitosamente ===
```
