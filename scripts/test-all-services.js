#!/usr/bin/env node

/**
 * Script de Prueba - Todos los Servicios
 *
 * Ejecuta pruebas básicas de todos los servicios configurados
 */

require('dotenv').config({ path: require('path').join(__dirname, '../apps/backend/.env') });
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  blue: '\x1b[34m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

console.log('\n' + '='.repeat(70));
log('🔍 VERIFICACIÓN COMPLETA DE SERVICIOS EXTERNOS', 'cyan');
console.log('='.repeat(70) + '\n');

// Lista de servicios y sus variables
const services = [
  {
    name: 'WhatsApp Business API',
    enabled: process.env.WHATSAPP_ENABLED === 'true',
    requiredVars: ['WHATSAPP_ACCESS_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID'],
    script: 'test-whatsapp.js',
    icon: '📱'
  },
  {
    name: 'Twilio SMS',
    enabled: process.env.SMS_ENABLED === 'true',
    requiredVars: ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_PHONE_NUMBER'],
    script: 'test-twilio.js',
    icon: '💬'
  },
  {
    name: 'SendGrid Email',
    enabled: process.env.EMAIL_ENABLED === 'true',
    requiredVars: ['SENDGRID_API_KEY', 'SENDGRID_FROM_EMAIL'],
    script: 'test-sendgrid.js',
    icon: '📧'
  },
  {
    name: 'Firebase Push',
    enabled: process.env.PUSH_ENABLED === 'true',
    requiredVars: ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY'],
    script: 'test-firebase.js',
    icon: '🔔'
  },
  {
    name: 'Mapbox',
    enabled: !!process.env.MAPBOX_ACCESS_TOKEN,
    requiredVars: ['MAPBOX_ACCESS_TOKEN'],
    script: null, // No tiene script de prueba interactivo
    icon: '🗺️'
  },
  {
    name: 'Contabo Object Storage (S3)',
    enabled: !!(process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY),
    requiredVars: ['S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY', 'S3_BUCKET_NAME'],
    script: 'test-s3.js',
    icon: '☁️'
  }
];

// Resumen de estado
log('📊 RESUMEN DE SERVICIOS\n', 'cyan');

let enabledCount = 0;
let disabledCount = 0;
let partialCount = 0;

services.forEach(service => {
  const allVarsPresent = service.requiredVars.every(v => !!process.env[v]);

  let status;
  let color;

  if (service.enabled && allVarsPresent) {
    status = '✅ HABILITADO Y CONFIGURADO';
    color = 'green';
    enabledCount++;
  } else if (service.enabled && !allVarsPresent) {
    status = '⚠️  HABILITADO PERO FALTAN VARIABLES';
    color = 'yellow';
    partialCount++;
  } else {
    status = '❌ DESHABILITADO';
    color = 'red';
    disabledCount++;
  }

  log(`${service.icon} ${service.name.padEnd(30)} ${status}`, color);

  if (service.enabled && !allVarsPresent) {
    service.requiredVars.forEach(v => {
      if (!process.env[v]) {
        log(`   - Falta: ${v}`, 'yellow');
      }
    });
  }
});

console.log('\n' + '-'.repeat(70));
log(`\nTotal: ${services.length} servicios`, 'cyan');
log(`✅ Configurados: ${enabledCount}`, 'green');
log(`⚠️  Parciales: ${partialCount}`, 'yellow');
log(`❌ Deshabilitados: ${disabledCount}`, 'red');

// Verificar base de datos
log('\n📦 VERIFICANDO BASE DE DATOS\n', 'cyan');

const dbUrl = process.env.DATABASE_URL;
if (dbUrl) {
  log('✅ DATABASE_URL configurada', 'green');
  if (dbUrl.includes('neon.tech')) {
    log('   Tipo: Neon PostgreSQL (cloud)', 'cyan');
  } else if (dbUrl.includes('localhost')) {
    log('   Tipo: PostgreSQL local', 'cyan');
  }
} else {
  log('❌ DATABASE_URL no configurada', 'red');
}

// Verificar Redis
const redisHost = process.env.REDIS_HOST;
const redisPort = process.env.REDIS_PORT;
if (redisHost && redisPort) {
  log(`✅ Redis configurado: ${redisHost}:${redisPort}`, 'green');
} else {
  log('⚠️  Redis no configurado (opcional)', 'yellow');
}

// Verificar JWT
const jwtSecret = process.env.JWT_SECRET;
if (jwtSecret && jwtSecret.length >= 32) {
  log('✅ JWT_SECRET configurado', 'green');
} else if (jwtSecret) {
  log('⚠️  JWT_SECRET muy corto (min 32 caracteres)', 'yellow');
} else {
  log('❌ JWT_SECRET no configurado', 'red');
}

// Opciones de prueba
console.log('\n' + '='.repeat(70));
log('🧪 PRUEBAS DISPONIBLES\n', 'cyan');

log('Para probar servicios individuales:\n', 'blue');
services.forEach(service => {
  if (service.script && service.enabled) {
    log(`  node scripts/${service.script}`, 'cyan');
  }
});

log('\nPara configurar servicios:', 'blue');
log('  Ver: GUIA-ACTIVACION-SERVICIOS-PASO-A-PASO.md\n', 'cyan');

// Recomendaciones
if (disabledCount > 0) {
  log('💡 RECOMENDACIONES\n', 'yellow');

  const disabledServices = services.filter(s => !s.enabled);

  log('Servicios deshabilitados:', 'yellow');
  disabledServices.forEach(s => {
    log(`  ${s.icon} ${s.name}`, 'yellow');
  });

  log('\nMínimo recomendado para desarrollo:', 'cyan');
  log('  ✅ SendGrid (emails) - Gratis', 'cyan');
  log('  ✅ Mapbox (mapas) - Gratis', 'cyan');
  log('  ✅ Firebase (push) - Gratis', 'cyan');

  log('\nPara habilitar servicios:', 'cyan');
  log('  1. Edita apps/backend/.env', 'cyan');
  log('  2. Cambia [SERVICIO]_ENABLED="true"', 'cyan');
  log('  3. Agrega las credenciales requeridas', 'cyan');
  log('  4. Consulta la guía de activación', 'cyan');
}

// Verificación final
console.log('\n' + '='.repeat(70));

if (enabledCount >= 3) {
  log('✅ Sistema listo para uso completo', 'green');
} else if (enabledCount > 0) {
  log('⚠️  Sistema funcional con servicios limitados', 'yellow');
} else {
  log('❌ Configura al menos 1 servicio para funcionalidad completa', 'red');
}

console.log('='.repeat(70) + '\n');

// Guardar reporte
const report = {
  timestamp: new Date().toISOString(),
  services: services.map(s => ({
    name: s.name,
    enabled: s.enabled,
    configured: s.requiredVars.every(v => !!process.env[v])
  })),
  summary: {
    total: services.length,
    enabled: enabledCount,
    partial: partialCount,
    disabled: disabledCount
  }
};

const reportPath = path.join(__dirname, '../logs/services-check.json');
const reportDir = path.dirname(reportPath);

if (!fs.existsSync(reportDir)) {
  fs.mkdirSync(reportDir, { recursive: true });
}

fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
log(`📄 Reporte guardado en: logs/services-check.json`, 'blue');
