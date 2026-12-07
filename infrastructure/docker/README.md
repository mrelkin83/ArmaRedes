> **Producción:** el único camino soportado es `docker-compose.prod.yml` vía
> `scripts/deploy.sh` (ver `docs/DEPLOY.md`). El compose de staging obsoleto está
> en `infrastructure/legacy/`. Este README describe solo el entorno de desarrollo.

# Docker Infrastructure

This directory contains Docker configurations for the ArmaRedes platform.

## Available Environments

### Development (`docker-compose.yml`)
- Local development environment
- Hot-reload enabled for both backend and frontend
- Includes PostgreSQL and Redis

### Staging (`docker-compose.staging.yml`)
- Production-like environment for testing
- Includes Nginx reverse proxy
- SSL support (requires certificates)
- Environment variables via `.env.staging`

## Quick Start

### Development

```bash
# From project root
npm run docker:up

# View logs
npm run docker:logs

# Stop services
npm run docker:down
```

### Staging

```bash
# Copy and configure environment variables
cp .env.staging.example .env.staging
# Edit .env.staging with your values

# Start staging environment
docker-compose -f infrastructure/docker/docker-compose.staging.yml --env-file .env.staging up -d

# View logs
docker-compose -f infrastructure/docker/docker-compose.staging.yml logs -f

# Stop services
docker-compose -f infrastructure/docker/docker-compose.staging.yml down
```

## Services

### PostgreSQL
- **Image**: `postgres:16-alpine`
- **Port**: 5432
- **Default credentials** (dev):
  - User: `armaredes`
  - Password: `armaredes_dev_2024`
  - Database: `armaredes`

### Redis
- **Image**: `redis:7-alpine`
- **Port**: 6379
- **Persistence**: Enabled (AOF)

### Backend (NestJS)
- **Port**: 3000
- **Health check**: `/health`
- **API Docs**: `/docs`

### Frontend (Next.js)
- **Port**: 3001 (dev), 3000 (container)

### Nginx (Staging only)
- **HTTP Port**: 80
- **HTTPS Port**: 443
- **Configuration**: `nginx/nginx.conf`

## Database Migrations

```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Open Prisma Studio
npm run prisma:studio
```

## Health Checks

All services include health checks to ensure proper startup order:

- **PostgreSQL**: `pg_isready`
- **Redis**: `redis-cli ping`
- **Backend**: HTTP check on `/health`
- **Frontend**: HTTP check on root

## Volumes

### Development
- `postgres_data`: PostgreSQL database
- `redis_data`: Redis persistence

### Staging
- `postgres_staging_data`: PostgreSQL database
- `redis_staging_data`: Redis persistence

## Networking

All services communicate through a custom bridge network:
- **Development**: `armaredes-network`
- **Staging**: `armaredes-staging-network`

## SSL Certificates (Staging)

To enable HTTPS in staging:

1. Place your SSL certificates in `nginx/ssl/`:
   - `fullchain.pem` (certificate + intermediate)
   - `privkey.pem` (private key)

2. Update `nginx/nginx.conf` with your domain

3. Restart nginx:
   ```bash
   docker-compose -f infrastructure/docker/docker-compose.staging.yml restart nginx
   ```

## Troubleshooting

### Port already in use
```bash
# Check what's using the port
netstat -ano | findstr :5432  # Windows
lsof -i :5432                 # macOS/Linux

# Stop the conflicting service or change ports in .env
```

### Database connection issues
```bash
# Check if PostgreSQL is healthy
docker ps

# View PostgreSQL logs
docker logs armaredes-postgres

# Connect to database manually
docker exec -it armaredes-postgres psql -U armaredes -d armaredes
```

### Permission issues
```bash
# Reset volumes (WARNING: deletes all data)
docker-compose down -v
docker-compose up -d
```

## Production Deployment

For production deployment, consider:

1. Use managed database services (AWS RDS, etc.)
2. Use managed Redis (AWS ElastiCache, etc.)
3. Implement proper secrets management (AWS Secrets Manager, HashiCorp Vault)
4. Set up monitoring (Prometheus, Grafana)
5. Configure log aggregation (ELK stack, CloudWatch)
6. Use container orchestration (Kubernetes, ECS)
7. Implement auto-scaling
8. Set up CDN for static assets

## Security Checklist

- [ ] Change all default passwords
- [ ] Use strong JWT secrets (min 32 characters)
- [ ] Enable SSL/TLS
- [ ] Configure rate limiting
- [ ] Set up firewall rules
- [ ] Enable database encryption at rest
- [ ] Use environment variables for secrets
- [ ] Regular security updates
- [ ] Implement monitoring and alerts
- [ ] Configure backup strategy
