-- El valor 'PENDIENTE' se añadió al enum en la migración anterior; PostgreSQL
-- no permite usar un valor nuevo de enum en la misma transacción que lo crea,
-- por eso el DEFAULT se aplica aquí.
ALTER TABLE "electoral_witnesses" ALTER COLUMN "status" SET DEFAULT 'PENDIENTE';
