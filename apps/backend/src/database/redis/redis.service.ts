import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private isConnected = false;

  constructor(private configService: ConfigService) {
    const redisConfig = {
      host: this.configService.get<string>('redis.host'),
      port: this.configService.get<number>('redis.port'),
      password: this.configService.get<string>('redis.password'),
      db: this.configService.get<number>('redis.db'),
      keyPrefix: this.configService.get<string>('redis.keyPrefix'),
      // Reintenta siempre, con espera creciente hasta 5 s. Antes se rendía tras
      // 3 intentos y un reinicio de Redis dejaba el backend sin Redis (health en
      // 503) hasta reiniciarlo a mano.
      retryStrategy: (times: number) => {
        if (times === 4 || times % 60 === 0) {
          this.logger.warn(
            `⚠️ Redis sigue sin conexión (intento ${times}); se seguirá reintentando.`
          );
        }
        return Math.min(times * 200, 5000);
      },
      lazyConnect: true,
    };

    this.client = new Redis(redisConfig);
  }

  async onModuleInit() {
    if (!this.client) return;

    this.client.on('connect', () => {
      this.isConnected = true;
      this.logger.log('✅ Redis connected successfully');
    });

    this.client.on('error', (_error) => {
      // Loguear solo en la transición conectado → caído para no inundar el log
      if (this.isConnected) {
        this.logger.warn('⚠️ Redis no disponible - reintentando conexión');
      }
      this.isConnected = false;
    });

    this.client.on('close', () => {
      this.isConnected = false;
    });

    // Try to connect, but don't fail if it doesn't work
    try {
      await this.client.connect();
    } catch (error) {
      this.logger.warn('⚠️ Could not connect to Redis - running without cache');
      this.isConnected = false;
    }
  }

  async onModuleDestroy() {
    if (!this.client) return;
    if (this.isConnected) {
      await this.client.quit().catch(() => this.client.disconnect());
      this.logger.log('Redis disconnected');
    } else {
      // Corta el bucle de reintentos para que el proceso pueda terminar
      this.client.disconnect();
    }
  }

  getClient(): Redis | null {
    return this.isConnected ? this.client : null;
  }

  // Convenience methods

  async get(key: string): Promise<string | null> {
    if (!this.isConnected || !this.client) return null;
    try {
      return await this.client.get(key);
    } catch (error) {
      this.logger.warn(`Redis get failed for key ${key}`);
      return null;
    }
  }

  async set(key: string, value: string, ttl?: number): Promise<string | null> {
    if (!this.isConnected || !this.client) return null;
    try {
      if (ttl) {
        return await this.client.setex(key, ttl, value);
      }
      return await this.client.set(key, value);
    } catch (error) {
      this.logger.warn(`Redis set failed for key ${key}`);
      return null;
    }
  }

  async del(key: string): Promise<number> {
    if (!this.isConnected || !this.client) return 0;
    try {
      return await this.client.del(key);
    } catch (error) {
      this.logger.warn(`Redis del failed for key ${key}`);
      return 0;
    }
  }

  async exists(key: string): Promise<number> {
    if (!this.isConnected || !this.client) return 0;
    try {
      return await this.client.exists(key);
    } catch (error) {
      this.logger.warn(`Redis exists failed for key ${key}`);
      return 0;
    }
  }

  async expire(key: string, seconds: number): Promise<number> {
    if (!this.isConnected || !this.client) return 0;
    try {
      return await this.client.expire(key, seconds);
    } catch (error) {
      this.logger.warn(`Redis expire failed for key ${key}`);
      return 0;
    }
  }

  async ttl(key: string): Promise<number> {
    if (!this.isConnected || !this.client) return -2;
    try {
      return await this.client.ttl(key);
    } catch (error) {
      this.logger.warn(`Redis ttl failed for key ${key}`);
      return -2;
    }
  }

  // Refresh token management
  async setRefreshToken(userId: string, token: string, ttl: number): Promise<void> {
    if (!this.isConnected) return;
    const key = `refresh_token:${userId}`;
    await this.set(key, token, ttl);
  }

  async getRefreshToken(userId: string): Promise<string | null> {
    if (!this.isConnected) return null;
    const key = `refresh_token:${userId}`;
    return this.get(key);
  }

  async deleteRefreshToken(userId: string): Promise<void> {
    if (!this.isConnected) return;
    const key = `refresh_token:${userId}`;
    await this.del(key);
  }

  // Session management
  async setSession(sessionId: string, data: any, ttl: number): Promise<void> {
    if (!this.isConnected) return;
    const key = `session:${sessionId}`;
    await this.set(key, JSON.stringify(data), ttl);
  }

  async getSession(sessionId: string): Promise<any> {
    if (!this.isConnected) return null;
    const key = `session:${sessionId}`;
    const data = await this.get(key);
    return data ? JSON.parse(data) : null;
  }

  async deleteSession(sessionId: string): Promise<void> {
    if (!this.isConnected) return;
    const key = `session:${sessionId}`;
    await this.del(key);
  }

  // Rate limiting
  async incrementRateLimit(identifier: string, ttl: number): Promise<number> {
    if (!this.isConnected || !this.client) return 0;
    try {
      const key = `rate_limit:${identifier}`;
      const count = await this.client.incr(key);
      if (count === 1) {
        await this.expire(key, ttl);
      }
      return count;
    } catch (error) {
      this.logger.warn(`Redis incrementRateLimit failed for ${identifier}`);
      return 0;
    }
  }

  // Cache management
  async setCache(key: string, data: any, ttl?: number): Promise<void> {
    if (!this.isConnected) return;
    const cacheKey = `cache:${key}`;
    await this.set(cacheKey, JSON.stringify(data), ttl);
  }

  async getCache<T>(key: string): Promise<T | null> {
    if (!this.isConnected) return null;
    const cacheKey = `cache:${key}`;
    const data = await this.get(cacheKey);
    return data ? JSON.parse(data) : null;
  }

  async deleteCache(key: string): Promise<void> {
    if (!this.isConnected) return;
    const cacheKey = `cache:${key}`;
    await this.del(cacheKey);
  }

  async deleteCachePattern(pattern: string): Promise<void> {
    if (!this.isConnected || !this.client) return;
    try {
      const keys = await this.client.keys(`cache:${pattern}`);
      if (keys.length > 0) {
        await this.client.del(...keys);
      }
    } catch (error) {
      this.logger.warn(`Redis deleteCachePattern failed for ${pattern}`);
    }
  }
}
