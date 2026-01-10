#!/usr/bin/env node

/**
 * Script de Verificación de Configuración de ArmaRedes
 *
 * Este script verifica que todas las variables de entorno necesarias
 * estén configuradas correctamente antes de desplegar a producción.
 *
 * Uso:
 *   node scripts/verify-config.js
 *   node scripts/verify-config.js --env=production
 */

const fs = require('fs');
const path = require('path');

// Colores para terminal
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
  console.log('\n' + '='.repeat(60));
  log(title, 'cyan');
  console.log('='.repeat(60));
}

function logSuccess(message) {
  log(`✅ ${message}`, 'green');
}

function logWarning(message) {
  log(`⚠️  ${message}`, 'yellow');
}

function logError(message) {
  log(`❌ ${message}`, 'red');
}

function logInfo(message) {
  log(`ℹ️  ${message}`, 'blue');
}

// Leer argumentos
const args = process.argv.slice(2);
const envArg = args.find(arg => arg.startsWith('--env='));
const environment = envArg ? envArg.split('=')[1] : 'development';

// Rutas de archivos .env
const envFiles = {
  root: path.join(process.cwd(), `.env.${environment}`),
  backend: path.join(process.cwd(), 'apps', 'backend', `.env.${environment}`),
  frontend: path.join(process.cwd(), 'apps', 'web', `.env.${environment}`),
};

// Variables críticas que DEBEN estar configuradas
const criticalVars = {
  backend: [
    'DATABASE_URL',
    'JWT_SECRET',
    'JWT_REFRESH_SECRET',
    'ENCRYPTION_KEY',
    'PORT',
    'NODE_ENV',
    'CORS_ORIGIN',
    'FRONTEND_URL',
  ],
  frontend: [
    'NEXT_PUBLIC_API_URL',
    'NEXT_PUBLIC_APP_NAME',
    'NEXT_PUBLIC_APP_URL',
  ],
};

// Variables que no deben tener valores por defecto en producción
const unsafeDefaults = [
  'CHANGE_THIS',
  'change-this',
  'password',
  'secret',
  'admin123',
  'test',
];

// Contadores
let totalChecks = 0;
let passedChecks = 0;
let failedChecks = 0;
let warnings = 0;

/**
 * Lee un archivo .env y retorna un objeto con las variables
 */
function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return null;
  }

  const content = fs.readFileSync(filePath, 'utf-8');
  const vars = {};

  content.split('\n').forEach(line => {
    // Ignorar comentarios y líneas vacías
    if (line.trim() === '' || line.trim().startsWith('#')) {
      return;
    }

    // Parsear variable
    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      let value = match[2].trim();

      // Remover comillas si existen
      if ((value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }

      vars[key] = value;
    }
  });

  return vars;
}

/**
 * Verifica que una variable esté definida
 */
function checkVarExists(vars, varName, context) {
  totalChecks++;

  if (!vars || !vars[varName] || vars[varName].trim() === '') {
    logError(`${context}: ${varName} no está definida o está vacía`);
    failedChecks++;
    return false;
  }

  passedChecks++;
  return true;
}

/**
 * Verifica que una variable no tenga valores inseguros
 */
function checkVarSecurity(vars, varName, context) {
  if (!vars || !vars[varName]) {
    return;
  }

  const value = vars[varName].toLowerCase();

  for (const unsafe of unsafeDefaults) {
    if (value.includes(unsafe.toLowerCase())) {
      logWarning(`${context}: ${varName} contiene un valor por defecto inseguro: "${unsafe}"`);
      warnings++;
      return false;
    }
  }

  return true;
}

/**
 * Verifica la longitud mínima de una variable
 */
function checkVarLength(vars, varName, minLength, context) {
  if (!vars || !vars[varName]) {
    return false;
  }

  if (vars[varName].length < minLength) {
    logWarning(`${context}: ${varName} debería tener al menos ${minLength} caracteres`);
    warnings++;
    return false;
  }

  return true;
}

/**
 * Verifica formato de URL
 */
function checkUrlFormat(vars, varName, context) {
  if (!vars || !vars[varName]) {
    return false;
  }

  try {
    new URL(vars[varName]);
    return true;
  } catch (e) {
    logWarning(`${context}: ${varName} no tiene un formato de URL válido`);
    warnings++;
    return false;
  }
}

/**
 * Verifica servicios externos opcionales
 */
function checkOptionalServices(vars, context) {
  const services = [
    { name: 'WhatsApp', enabledVar: 'WHATSAPP_ENABLED', requiredVars: ['WHATSAPP_ACCESS_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID'] },
    { name: 'Twilio SMS', enabledVar: 'SMS_ENABLED', requiredVars: ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_PHONE_NUMBER'] },
    { name: 'SendGrid Email', enabledVar: 'EMAIL_ENABLED', requiredVars: ['SENDGRID_API_KEY', 'SENDGRID_FROM_EMAIL'] },
    { name: 'Firebase Push', enabledVar: 'PUSH_ENABLED', requiredVars: ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY'] },
    { name: 'Mapbox', enabledVar: 'MAPBOX_ACCESS_TOKEN', requiredVars: ['MAPBOX_ACCESS_TOKEN'] },
  ];

  services.forEach(service => {
    const enabled = vars && vars[service.enabledVar] === 'true';

    if (enabled) {
      logInfo(`${context}: ${service.name} está habilitado`);

      service.requiredVars.forEach(varName => {
        if (!vars[varName] || vars[varName].trim() === '') {
          logWarning(`${context}: ${service.name} está habilitado pero falta ${varName}`);
          warnings++;
        }
      });
    } else {
      logInfo(`${context}: ${service.name} está deshabilitado (opcional)`);
    }
  });
}

/**
 * Verifica conexión a base de datos (formato)
 */
function checkDatabaseUrl(vars, context) {
  if (!vars || !vars.DATABASE_URL) {
    return false;
  }

  const dbUrl = vars.DATABASE_URL;

  // Verificar formato básico
  if (!dbUrl.startsWith('postgresql://') && !dbUrl.startsWith('postgres://')) {
    logError(`${context}: DATABASE_URL debe empezar con postgresql:// o postgres://`);
    failedChecks++;
    return false;
  }

  // Verificar que no use contraseña débil en producción
  if (environment === 'production') {
    if (dbUrl.includes(':password@') || dbUrl.includes(':admin@') || dbUrl.includes(':123@')) {
      logWarning(`${context}: DATABASE_URL parece tener una contraseña débil`);
      warnings++;
    }
  }

  return true;
}

/**
 * Main
 */
function main() {
  logSection(`🔍 Verificación de Configuración - Ambiente: ${environment}`);

  // Verificar archivos .env
  logSection('📁 Verificando archivos .env');

  Object.entries(envFiles).forEach(([key, filePath]) => {
    if (fs.existsSync(filePath)) {
      logSuccess(`${key}: ${filePath}`);
    } else {
      logWarning(`${key}: ${filePath} no encontrado`);
      warnings++;
    }
  });

  // Parsear archivos
  const rootVars = parseEnvFile(envFiles.root);
  const backendVars = parseEnvFile(envFiles.backend);
  const frontendVars = parseEnvFile(envFiles.frontend);

  // Verificar Backend
  logSection('🔧 Backend - Variables Críticas');

  if (backendVars) {
    criticalVars.backend.forEach(varName => {
      if (checkVarExists(backendVars, varName, 'Backend')) {
        logSuccess(`${varName}: Definida`);

        // Verificaciones adicionales
        if (varName.includes('SECRET') || varName.includes('KEY')) {
          checkVarSecurity(backendVars, varName, 'Backend');
          checkVarLength(backendVars, varName, 32, 'Backend');
        }

        if (varName.includes('URL')) {
          checkUrlFormat(backendVars, varName, 'Backend');
        }
      }
    });

    // Verificar DATABASE_URL
    logInfo('\nVerificando DATABASE_URL...');
    checkDatabaseUrl(backendVars, 'Backend');

    // Verificar servicios opcionales
    logSection('📡 Backend - Servicios Externos');
    checkOptionalServices(backendVars, 'Backend');
  } else {
    logError('No se pudo leer el archivo .env del backend');
    failedChecks += criticalVars.backend.length;
  }

  // Verificar Frontend
  logSection('🎨 Frontend - Variables Críticas');

  if (frontendVars) {
    criticalVars.frontend.forEach(varName => {
      if (checkVarExists(frontendVars, varName, 'Frontend')) {
        logSuccess(`${varName}: Definida`);

        if (varName.includes('URL')) {
          checkUrlFormat(frontendVars, varName, 'Frontend');
        }
      }
    });
  } else {
    logError('No se pudo leer el archivo .env del frontend');
    failedChecks += criticalVars.frontend.length;
  }

  // Verificar consistencia entre Backend y Frontend
  logSection('🔗 Verificando Consistencia');

  if (backendVars && frontendVars) {
    // FRONTEND_URL del backend debe coincidir con NEXT_PUBLIC_APP_URL del frontend
    if (backendVars.FRONTEND_URL && frontendVars.NEXT_PUBLIC_APP_URL) {
      if (backendVars.FRONTEND_URL === frontendVars.NEXT_PUBLIC_APP_URL) {
        logSuccess('FRONTEND_URL coincide entre backend y frontend');
      } else {
        logWarning(`FRONTEND_URL no coincide:\n  Backend: ${backendVars.FRONTEND_URL}\n  Frontend: ${frontendVars.NEXT_PUBLIC_APP_URL}`);
        warnings++;
      }
    }

    // CORS_ORIGIN debe incluir el frontend URL
    if (backendVars.CORS_ORIGIN && frontendVars.NEXT_PUBLIC_APP_URL) {
      if (backendVars.CORS_ORIGIN.includes(frontendVars.NEXT_PUBLIC_APP_URL) ||
          backendVars.CORS_ORIGIN === '*') {
        logSuccess('CORS_ORIGIN configurado correctamente');
      } else {
        logWarning('CORS_ORIGIN podría no incluir el frontend URL');
        warnings++;
      }
    }

    // Mapbox tokens deben coincidir (si están configurados)
    if (backendVars.MAPBOX_ACCESS_TOKEN && frontendVars.NEXT_PUBLIC_MAPBOX_TOKEN) {
      if (backendVars.MAPBOX_ACCESS_TOKEN === frontendVars.NEXT_PUBLIC_MAPBOX_TOKEN) {
        logSuccess('Mapbox tokens coinciden');
      } else {
        logInfo('Mapbox tokens son diferentes (esto es válido si usas tokens separados)');
      }
    }
  }

  // Verificaciones específicas de producción
  if (environment === 'production') {
    logSection('🚀 Verificaciones de Producción');

    if (backendVars) {
      // NODE_ENV debe ser production
      if (backendVars.NODE_ENV === 'production') {
        logSuccess('NODE_ENV: production');
      } else {
        logError(`NODE_ENV debería ser "production", es "${backendVars.NODE_ENV}"`);
        failedChecks++;
      }

      // CORS no debe ser *
      if (backendVars.CORS_ORIGIN === '*') {
        logWarning('CORS_ORIGIN es "*" (permite todos los orígenes). Esto es inseguro en producción.');
        warnings++;
      }

      // Rate limiting debe ser restrictivo
      if (backendVars.RATE_LIMIT_MAX && parseInt(backendVars.RATE_LIMIT_MAX) > 200) {
        logWarning(`RATE_LIMIT_MAX es ${backendVars.RATE_LIMIT_MAX}. Considera reducirlo en producción.`);
        warnings++;
      }

      // HTTPS
      if (backendVars.FRONTEND_URL && !backendVars.FRONTEND_URL.startsWith('https://')) {
        logWarning('FRONTEND_URL no usa HTTPS. Esto es requerido en producción.');
        warnings++;
      }
    }

    if (frontendVars) {
      // NEXT_PUBLIC_ENABLE_DEMO_MODE debe ser false
      if (frontendVars.NEXT_PUBLIC_ENABLE_DEMO_MODE === 'true') {
        logWarning('NEXT_PUBLIC_ENABLE_DEMO_MODE está habilitado. Deshabilitar en producción.');
        warnings++;
      }

      // URLs deben usar HTTPS
      if (frontendVars.NEXT_PUBLIC_API_URL && !frontendVars.NEXT_PUBLIC_API_URL.startsWith('https://')) {
        logWarning('NEXT_PUBLIC_API_URL no usa HTTPS');
        warnings++;
      }
    }
  }

  // Resumen final
  logSection('📊 Resumen');

  console.log(`Total de verificaciones: ${totalChecks}`);
  logSuccess(`Verificaciones exitosas: ${passedChecks}`);

  if (failedChecks > 0) {
    logError(`Verificaciones fallidas: ${failedChecks}`);
  }

  if (warnings > 0) {
    logWarning(`Advertencias: ${warnings}`);
  }

  // Recomendaciones
  if (warnings > 0 || failedChecks > 0) {
    logSection('💡 Recomendaciones');

    if (failedChecks > 0) {
      logInfo('1. Revisa las variables marcadas con ❌ y configúralas');
      logInfo('2. Consulta GUIA-CONFIGURACION-SERVICIOS.md para obtener las API keys');
    }

    if (warnings > 0) {
      logInfo('3. Revisa las advertencias ⚠️  y corrige las configuraciones inseguras');
      logInfo('4. Asegúrate de usar contraseñas y secretos fuertes en producción');
    }
  }

  // Código de salida
  console.log('\n');
  if (failedChecks === 0 && warnings === 0) {
    logSuccess('✨ ¡Configuración completa y lista para usar!');
    process.exit(0);
  } else if (failedChecks === 0) {
    logWarning('⚠️  Configuración funcional pero con advertencias. Revisa antes de producción.');
    process.exit(0);
  } else {
    logError('❌ Configuración incompleta. Corrige los errores antes de continuar.');
    process.exit(1);
  }
}

// Ejecutar
try {
  main();
} catch (error) {
  logError(`Error ejecutando verificación: ${error.message}`);
  console.error(error);
  process.exit(1);
}
