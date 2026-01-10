/**
 * SQL Helpers - Secure query utilities for multi-tenant operations
 *
 * This module provides safe utilities for working with dynamic schema names
 * in multi-tenant PostgreSQL databases, preventing SQL injection vulnerabilities.
 */

import { Prisma } from '@prisma/client';

/**
 * Validates and sanitizes a PostgreSQL schema name
 * Schema names must be alphanumeric with underscores only
 *
 * @param schemaName - The schema name to validate
 * @returns The validated schema name
 * @throws Error if schema name is invalid
 */
export function validateSchemaName(schemaName: string): string {
  // PostgreSQL schema names: alphanumeric, underscores, must start with letter or underscore
  const schemaNamePattern = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

  if (!schemaNamePattern.test(schemaName)) {
    throw new Error(`Invalid schema name: ${schemaName}`);
  }

  // Prevent SQL keywords
  const sqlKeywords = ['public', 'information_schema', 'pg_catalog', 'pg_temp'];
  if (sqlKeywords.includes(schemaName.toLowerCase())) {
    throw new Error(`Reserved schema name: ${schemaName}`);
  }

  return schemaName;
}

/**
 * Creates a safe SQL identifier for a schema name
 * Uses Prisma.sql template for safe interpolation
 *
 * @param schemaName - The schema name to use
 * @returns Prisma.Sql object for safe query execution
 */
export function createSchemaIdentifier(schemaName: string): Prisma.Sql {
  const validatedSchema = validateSchemaName(schemaName);
  // Use raw Prisma.sql for identifier interpolation
  return Prisma.raw(`"${validatedSchema}"`);
}

/**
 * Creates a safe table reference with schema prefix
 *
 * @param schemaName - The schema name
 * @param tableName - The table name
 * @returns Prisma.Sql object for safe table reference
 */
export function createTableReference(
  schemaName: string,
  tableName: string,
): Prisma.Sql {
  const validatedSchema = validateSchemaName(schemaName);
  const validatedTable = validateTableName(tableName);
  return Prisma.raw(`"${validatedSchema}"."${validatedTable}"`);
}

/**
 * Validates a PostgreSQL table name
 *
 * @param tableName - The table name to validate
 * @returns The validated table name
 * @throws Error if table name is invalid
 */
export function validateTableName(tableName: string): string {
  // PostgreSQL table names: alphanumeric, underscores, must start with letter or underscore
  const tableNamePattern = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

  if (!tableNamePattern.test(tableName)) {
    throw new Error(`Invalid table name: ${tableName}`);
  }

  return tableName;
}

/**
 * Helper to build safe queries with schema context
 *
 * Example usage:
 * ```typescript
 * const query = Prisma.sql`
 *   SELECT * FROM ${createTableReference(schemaName, 'users')}
 *   WHERE "email" = ${email}
 * `;
 * const users = await prisma.$queryRaw<User[]>(query);
 * ```
 */

/**
 * Escapes single quotes for legacy SQL string interpolation
 * WARNING: This should only be used for data that is already validated
 * Prefer using parameterized queries with Prisma.sql
 *
 * @param value - The string value to escape
 * @returns The escaped string
 */
export function escapeSqlString(value: string): string {
  return value.replace(/'/g, "''");
}

/**
 * Creates a safe SET search_path command
 *
 * @param schemaName - The schema name to set
 * @returns Prisma.Sql object for safe execution
 */
export function createSetSearchPath(schemaName: string): Prisma.Sql {
  const validatedSchema = validateSchemaName(schemaName);
  return Prisma.raw(`SET search_path TO "${validatedSchema}"`);
}

/**
 * Creates a safe CREATE SCHEMA command
 *
 * @param schemaName - The schema name to create
 * @returns Prisma.Sql object for safe execution
 */
export function createCreateSchema(schemaName: string): Prisma.Sql {
  const validatedSchema = validateSchemaName(schemaName);
  return Prisma.raw(`CREATE SCHEMA IF NOT EXISTS "${validatedSchema}"`);
}

/**
 * Creates a safe DROP SCHEMA command
 *
 * @param schemaName - The schema name to drop
 * @returns Prisma.Sql object for safe execution
 */
export function createDropSchema(schemaName: string): Prisma.Sql {
  const validatedSchema = validateSchemaName(schemaName);
  return Prisma.raw(`DROP SCHEMA IF EXISTS "${validatedSchema}" CASCADE`);
}
