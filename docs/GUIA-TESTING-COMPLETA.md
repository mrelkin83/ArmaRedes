# 🧪 Guía Completa de Testing - ArmaRedes

**Objetivo**: Llevar la cobertura de tests de 0% a 80%+

---

## 📋 Índice

1. [Estado Actual](#estado-actual)
2. [Estrategia de Testing](#estrategia-de-testing)
3. [Configuración](#configuración)
4. [Tests Unitarios](#tests-unitarios)
5. [Tests E2E](#tests-e2e)
6. [Ejecución](#ejecución)
7. [CI/CD Integration](#cicd-integration)

---

## 🎯 Estado Actual

### Archivos Existentes

```
✅ apps/backend/src/modules/auth/auth.service.spec.ts
✅ apps/backend/src/modules/genealogy/genealogy.service.spec.ts
✅ apps/backend/src/modules/invitations/invitations.service.spec.ts
✅ apps/backend/src/modules/rewards/rewards.service.spec.ts
✅ apps/backend/src/modules/scheduler/scheduler.service.spec.ts
```

**Problema**: Existen pero pueden tener errores o estar incompletos.

### Cobertura Objetivo

| Módulo | Tests Necesarios | Prioridad |
|--------|------------------|-----------|
| Auth | 20 tests | 🔴 CRÍTICA |
| Users | 25 tests | 🔴 CRÍTICA |
| Genealogy | 14 tests | 🔴 CRÍTICA |
| Invitations | 18 tests | 🔴 CRÍTICA |
| Activities | 20 tests | 🟡 ALTA |
| Gamification | 15 tests | 🟡 ALTA |
| Electoral | 20 tests | 🟡 ALTA |
| Territories | 12 tests | 🟢 MEDIA |
| Messaging | 18 tests | 🟢 MEDIA |
| **Total** | **162 tests** | |

---

## 📊 Estrategia de Testing

### Pirámide de Testing

```
        /\
       /  \      E2E Tests (10%)
      /____\     ~20 tests
     /      \
    /________\   Integration Tests (30%)
   /          \  ~50 tests
  /____________\
 /              \ Unit Tests (60%)
/______________\ ~100 tests
```

### Fases de Implementación

#### Fase 1: Tests Críticos (Semana 1)
**Objetivo**: 40% cobertura

- ✅ Auth service (20 tests) - 1 día
- ✅ Users service (25 tests) - 1 día
- ✅ Genealogy service (14 tests) - 0.5 día
- ✅ Invitations service (18 tests) - 0.5 día
- ✅ 3 tests E2E críticos - 2 días

**Total**: 77 tests, 5 días

#### Fase 2: Tests Principales (Semana 2)
**Objetivo**: 70% cobertura

- ✅ Activities service (20 tests) - 1 día
- ✅ Gamification service (15 tests) - 1 día
- ✅ Electoral service (20 tests) - 1 día
- ✅ 3 tests E2E adicionales - 2 días

**Total**: 55 tests adicionales, 5 días

#### Fase 3: Tests Complementarios (Semana 3)
**Objetivo**: 80%+ cobertura

- ✅ Resto de servicios (30 tests) - 2 días
- ✅ Tests E2E completos (14 tests) - 2 días
- ✅ Edge cases y error handling - 1 día

**Total**: 44 tests adicionales, 5 días

---

## ⚙️ Configuración

### 1. Verificar Dependencias

```bash
cd apps/backend

# Verificar que Jest esté instalado
npm list jest
npm list @nestjs/testing
```

### 2. Configurar Jest

El proyecto ya tiene configuración base, pero vamos a mejorarla:

**jest.config.js**:
```javascript
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  collectCoverageFrom: [
    '**/*.(t|j)s',
    '!**/*.module.ts',
    '!**/index.ts',
    '!**/*.interface.ts',
    '!**/*.dto.ts',
    '!**/main.ts',
  ],
  coverageDirectory: '../coverage',
  testEnvironment: 'node',
  coverageThresholds: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70,
    },
  },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
};
```

### 3. Scripts de Testing

Ya están configurados en `package.json`:

```bash
# Ejecutar todos los tests
npm test

# Ejecutar tests en watch mode
npm run test:watch

# Ejecutar tests con cobertura
npm run test:cov

# Ejecutar tests E2E
npm run test:e2e

# Ejecutar tests específicos
npm test -- auth.service.spec.ts
```

---

## 🔬 Tests Unitarios

### Estructura de Test

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { ServiceToTest } from './service-to-test.service';
import { Dependency1 } from './dependency1';
import { Dependency2 } from './dependency2';

describe('ServiceToTest', () => {
  let service: ServiceToTest;
  let dependency1: Dependency1;
  let dependency2: Dependency2;

  // Mock de dependencias
  const mockDependency1 = {
    method1: jest.fn(),
    method2: jest.fn(),
  };

  const mockDependency2 = {
    method1: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ServiceToTest,
        {
          provide: Dependency1,
          useValue: mockDependency1,
        },
        {
          provide: Dependency2,
          useValue: mockDependency2,
        },
      ],
    }).compile();

    service = module.get<ServiceToTest>(ServiceToTest);
    dependency1 = module.get<Dependency1>(Dependency1);
    dependency2 = module.get<Dependency2>(Dependency2);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('methodToTest', () => {
    it('should do something correctly', async () => {
      // Arrange
      const input = { /* test data */ };
      const expectedOutput = { /* expected result */ };
      mockDependency1.method1.mockResolvedValue(/* mock result */);

      // Act
      const result = await service.methodToTest(input);

      // Assert
      expect(result).toEqual(expectedOutput);
      expect(mockDependency1.method1).toHaveBeenCalledWith(/* expected args */);
    });

    it('should throw error when invalid input', async () => {
      // Arrange
      const invalidInput = { /* invalid data */ };

      // Act & Assert
      await expect(service.methodToTest(invalidInput)).rejects.toThrow();
    });
  });
});
```

### Patrón AAA (Arrange-Act-Assert)

**Siempre seguir este patrón**:

```typescript
it('should return user when valid credentials', async () => {
  // ✅ Arrange: Preparar datos y mocks
  const email = 'test@example.com';
  const password = 'password123';
  const mockUser = { id: '1', email, password: 'hashed' };
  mockUsersService.findByEmail.mockResolvedValue(mockUser);
  mockBcrypt.compare.mockResolvedValue(true);

  // ✅ Act: Ejecutar el método a testear
  const result = await authService.validateUser(email, password);

  // ✅ Assert: Verificar resultados
  expect(result).toBeDefined();
  expect(result.email).toBe(email);
  expect(mockUsersService.findByEmail).toHaveBeenCalledWith(email);
  expect(mockBcrypt.compare).toHaveBeenCalledWith(password, mockUser.password);
});
```

---

## 🧪 Tests E2E

### Estructura E2E

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';

describe('AuthController (e2e)', () => {
  let app: INestApplication;
  let authToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('/auth/register (POST)', () => {
    it('should register a new user', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'test@example.com',
          password: 'Password123!',
          fullName: 'Test User',
          phone: '+573001234567',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('accessToken');
          expect(res.body).toHaveProperty('user');
          expect(res.body.user.email).toBe('test@example.com');
        });
    });

    it('should fail with invalid email', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'invalid-email',
          password: 'Password123!',
        })
        .expect(400);
    });
  });

  describe('/auth/login (POST)', () => {
    it('should login and return tokens', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'test@example.com',
          password: 'Password123!',
        })
        .expect(200);

      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');

      authToken = response.body.accessToken;
    });
  });

  describe('Protected routes', () => {
    it('should access protected route with token', () => {
      return request(app.getHttpServer())
        .get('/users/me')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
    });

    it('should fail without token', () => {
      return request(app.getHttpServer())
        .get('/users/me')
        .expect(401);
    });
  });
});
```

---

## 📝 Tests Prioritarios

### 1. Auth Service (CRÍTICO)

**Archivo**: `src/modules/auth/auth.service.spec.ts`

**Tests necesarios** (20):
- ✅ Register user successfully
- ✅ Register fails with existing email
- ✅ Login with valid credentials
- ✅ Login fails with invalid credentials
- ✅ Login fails with wrong password
- ✅ Generate JWT tokens correctly
- ✅ Validate JWT token successfully
- ✅ Reject invalid JWT token
- ✅ Refresh token successfully
- ✅ Refresh fails with invalid token
- ✅ Hash password correctly
- ✅ Compare password correctly
- ✅ Register with invitation token
- ✅ Register sets recruitedBy correctly
- ✅ Forgot password generates token
- ✅ Reset password with valid token
- ✅ Reset password fails with expired token
- ✅ Logout invalidates refresh token
- ✅ Multiple logins create separate tokens
- ✅ Token expiration works correctly

### 2. Users Service (CRÍTICO)

**Archivo**: `src/modules/users/users.service.spec.ts`

**Tests necesarios** (25):
- ✅ Create user successfully
- ✅ Find user by ID
- ✅ Find user by email
- ✅ Update user successfully
- ✅ Update fails with non-existent user
- ✅ **CRÍTICO**: Cannot update recruitedBy once set (immutability)
- ✅ Delete user successfully
- ✅ Assign role to user
- ✅ Assign territory to user
- ✅ Get user's hierarchy
- ✅ Get user's descendants
- ✅ Import users from CSV
- ✅ Validate user permissions
- ✅ List users with pagination
- ✅ Filter users by role
- ✅ Filter users by territory
- ✅ Search users by name
- ✅ Bulk update users
- ✅ Activate/deactivate user
- ✅ Get user statistics
- ✅ Export users to CSV
- ✅ Validate unique email
- ✅ Validate unique phone
- ✅ Handle concurrent updates
- ✅ Soft delete user

### 3. Genealogy Service (CRÍTICO)

**Archivo**: `src/modules/genealogy/genealogy.service.spec.ts`

**Tests necesarios** (14):
- ✅ Get user's genealogy tree
- ✅ Tree respects maxDepth parameter
- ✅ Get genealogy statistics
- ✅ Count direct children
- ✅ Count all descendants (closure table)
- ✅ Calculate network points
- ✅ Get active members in last 30 days
- ✅ Calculate growth rate (daily, weekly, monthly)
- ✅ Get branch analysis
- ✅ Identify strongest branch
- ✅ Identify weakest branch
- ✅ Get path from root to user
- ✅ Search users in tree
- ✅ Build closure table correctly

---

## 🚀 Ejecución de Tests

### Comandos Básicos

```bash
cd apps/backend

# Ejecutar todos los tests
npm test

# Tests con cobertura
npm run test:cov

# Tests en watch mode (mientras desarrollas)
npm run test:watch

# Tests E2E
npm run test:e2e

# Test específico
npm test -- auth.service.spec.ts

# Tests con logs detallados
npm test -- --verbose

# Tests solo de un describe
npm test -- --testNamePattern="AuthService"
```

### Ver Cobertura

```bash
npm run test:cov

# Abrir reporte HTML
open coverage/lcov-report/index.html  # Mac/Linux
start coverage/lcov-report/index.html # Windows
```

### Ejecutar Tests en CI

```bash
# CI script (no watch, exitOnError)
npm test -- --ci --coverage --maxWorkers=2
```

---

## 🎯 Métricas de Cobertura

### Objetivo por Módulo

| Módulo | Cobertura Objetivo | Estado |
|--------|-------------------|--------|
| Auth | 90% | ⚠️ 0% |
| Users | 85% | ⚠️ 0% |
| Genealogy | 80% | ⚠️ 0% |
| Invitations | 80% | ⚠️ 0% |
| Activities | 75% | ⚠️ 0% |
| Gamification | 75% | ⚠️ 0% |
| Electoral | 75% | ⚠️ 0% |
| Otros | 60% | ⚠️ 0% |
| **Global** | **80%** | **⚠️ 0%** |

---

## 🔧 Mocking Best Practices

### Mock de Prisma

```typescript
const mockPrismaService = {
  user: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  // otros modelos...
};
```

### Mock de External Services

```typescript
// WhatsApp Mock
const mockWhatsAppService = {
  sendMessage: jest.fn().mockResolvedValue({ messageId: '123' }),
};

// SendGrid Mock
const mockEmailService = {
  send: jest.fn().mockResolvedValue({ success: true }),
};
```

### Mock de Redis

```typescript
const mockRedisService = {
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
  expire: jest.fn(),
};
```

---

## 🐛 Testing de Edge Cases

### Casos a Probar

1. **Null/Undefined**
   ```typescript
   it('should handle null input', async () => {
     await expect(service.method(null)).rejects.toThrow();
   });
   ```

2. **Empty Arrays/Objects**
   ```typescript
   it('should return empty array when no results', async () => {
     mockPrisma.user.findMany.mockResolvedValue([]);
     const result = await service.getUsers();
     expect(result).toEqual([]);
   });
   ```

3. **Large Numbers**
   ```typescript
   it('should handle pagination with large offset', async () => {
     const result = await service.getUsers({ page: 1000, limit: 100 });
     expect(result.length).toBeLessThanOrEqual(100);
   });
   ```

4. **Concurrent Operations**
   ```typescript
   it('should handle concurrent updates', async () => {
     const promises = Array(10).fill(null).map(() =>
       service.updateUser(userId, { points: 10 })
     );
     await Promise.all(promises);
     // Verify final state
   });
   ```

5. **Database Errors**
   ```typescript
   it('should handle database connection error', async () => {
     mockPrisma.user.findUnique.mockRejectedValue(new Error('Connection lost'));
     await expect(service.getUser('123')).rejects.toThrow();
   });
   ```

---

## 📊 Roadmap de Testing

### Semana 1: Fundamentos (40% cobertura)

**Lunes**:
- [ ] Configurar Jest correctamente
- [ ] Crear tests de Auth (20 tests)

**Martes**:
- [ ] Tests de Users (25 tests)
- [ ] Tests de inmutabilidad genealógica

**Miércoles**:
- [ ] Tests de Genealogy (14 tests)
- [ ] Tests de Invitations (18 tests)

**Jueves-Viernes**:
- [ ] 3 tests E2E críticos
- [ ] Documentar hallazgos

**Entregable**: 77 tests, 40% cobertura

### Semana 2: Expansión (70% cobertura)

**Lunes**:
- [ ] Tests de Activities (20 tests)

**Martes**:
- [ ] Tests de Gamification (15 tests)

**Miércoles**:
- [ ] Tests de Electoral (20 tests)

**Jueves-Viernes**:
- [ ] 3 tests E2E adicionales
- [ ] Fix de bugs encontrados

**Entregable**: 132 tests, 70% cobertura

### Semana 3: Completar (80%+ cobertura)

**Lunes-Martes**:
- [ ] Tests de servicios restantes (30 tests)

**Miércoles-Jueves**:
- [ ] Tests E2E completos (14 tests)

**Viernes**:
- [ ] Edge cases
- [ ] Documentación final
- [ ] CI/CD integration

**Entregable**: 176 tests, 80%+ cobertura

---

## 🎓 Recursos

### Documentación Oficial

- [NestJS Testing](https://docs.nestjs.com/fundamentals/testing)
- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Testing Best Practices](https://github.com/goldbergyoni/javascript-testing-best-practices)

### Comandos de Referencia Rápida

```bash
# Ejecutar tests
npm test                          # Todos
npm test -- --watch              # Watch mode
npm test -- auth.service         # Específico
npm test -- --coverage           # Con cobertura
npm test -- --verbose            # Detallado

# Tests E2E
npm run test:e2e                 # Todos
npm run test:e2e -- auth         # Específico

# Debugging
npm test -- --detectOpenHandles  # Detectar leaks
npm test -- --runInBand          # Secuencial (debugging)
```

---

## ✅ Checklist de Calidad

Antes de considerar un módulo "testeado":

- [ ] Cobertura >75%
- [ ] Todos los métodos públicos testeados
- [ ] Happy path testeado
- [ ] Error cases testeados
- [ ] Edge cases testeados
- [ ] Mocks correctamente configurados
- [ ] Tests pasan consistentemente
- [ ] No hay tests ignorados (skip/only)
- [ ] Nombres de tests descriptivos
- [ ] Sin llamadas reales a APIs externas
- [ ] Sin llamadas reales a BD (usar mocks)

---

## 🎯 Próximo Paso

**Empieza ahora**:

```bash
cd apps/backend

# 1. Ejecutar tests existentes (ver qué falla)
npm test

# 2. Ver cobertura actual
npm run test:cov

# 3. Empezar con Auth tests
code src/modules/auth/auth.service.spec.ts
```

Voy a crear los tests ahora. ¿Empezamos?

---

**Tiempo estimado total**: 3 semanas (120 horas)
**Resultado**: 80%+ cobertura de tests
**Impacto**: Sistema confiable y mantenible
