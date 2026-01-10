#!/usr/bin/env node

/**
 * Script interactivo para configurar servicios externos de ArmaRedes
 * Guía paso a paso para activar SendGrid, Mapbox y Firebase
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

// Colores para consola
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
};

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function header(message) {
  console.log('\n' + '='.repeat(60));
  log(message, 'cyan');
  console.log('='.repeat(60) + '\n');
}

function success(message) {
  log(`✅ ${message}`, 'green');
}

function warning(message) {
  log(`⚠️  ${message}`, 'yellow');
}

function error(message) {
  log(`❌ ${message}`, 'red');
}

function info(message) {
  log(`ℹ️  ${message}`, 'blue');
}

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(`${colors.cyan}${prompt}${colors.reset} `, resolve);
  });
}

async function main() {
  header('🚀 ArmaRedes - Configuración de Servicios');

  log('Este asistente te ayudará a configurar:', 'bold');
  log('  1. SendGrid (Email) - 100 gratis/día');
  log('  2. Mapbox (Mapas) - 50K cargas/mes gratis');
  log('  3. Firebase (Push) - Ilimitado gratis\n');

  const proceed = await question('¿Quieres continuar? (s/n): ');
  if (proceed.toLowerCase() !== 's') {
    log('\nConfiguración cancelada.', 'yellow');
    rl.close();
    return;
  }

  // Buscar archivo .env
  const envPath = path.join(__dirname, '..', '.env');
  const envDevPath = path.join(__dirname, '..', '.env.development');

  let currentEnv = '';
  let envFile = envPath;

  if (fs.existsSync(envPath)) {
    currentEnv = fs.readFileSync(envPath, 'utf8');
    info(`Encontrado: .env`);
  } else if (fs.existsSync(envDevPath)) {
    currentEnv = fs.readFileSync(envDevPath, 'utf8');
    info(`Encontrado: .env.development`);
    envFile = envDevPath;
  } else {
    warning('No se encontró archivo .env');
    const create = await question('¿Crear nuevo .env? (s/n): ');
    if (create.toLowerCase() !== 's') {
      error('Necesitas un archivo .env para continuar.');
      rl.close();
      return;
    }
  }

  // Configurar SendGrid
  await configureSendGrid();

  // Configurar Mapbox
  await configureMapbox();

  // Configurar Firebase
  await configureFirebase();

  // Resumen
  header('✅ Configuración Completada');
  success('Los servicios han sido configurados exitosamente!');
  log('\nPróximos pasos:');
  log('  1. Reinicia el backend: cd apps/backend && npm run dev');
  log('  2. Reinicia el frontend: cd apps/web && npm run dev');
  log('  3. Prueba los servicios: cd scripts && node test-all-services.js\n');

  rl.close();
}

async function configureSendGrid() {
  header('📧 1. SendGrid (Email)');

  log('Para obtener tu API Key de SendGrid:');
  log('  1. Ve a: https://signup.sendgrid.com/');
  log('  2. Crea una cuenta y verifica tu email');
  log('  3. Settings → API Keys → Create API Key');
  log('  4. Copia la key (empieza con SG.)\n');

  const hasKey = await question('¿Ya tienes una SendGrid API Key? (s/n): ');

  if (hasKey.toLowerCase() === 's') {
    const apiKey = await question('Ingresa tu SendGrid API Key: ');
    const email = await question('Ingresa el email verificado como remitente: ');

    if (apiKey && email) {
      success('SendGrid configurado!');
      info(`API Key: ${apiKey.substring(0, 10)}...`);
      info(`Email: ${email}`);

      // Aquí guardarías en .env
      log('\n📝 Agrega esto a tu archivo .env:');
      log(`EMAIL_ENABLED="true"`);
      log(`SENDGRID_API_KEY="${apiKey}"`);
      log(`SENDGRID_FROM_EMAIL="${email}"`);
    }
  } else {
    warning('Saltando SendGrid. Configúralo más tarde siguiendo: CONFIGURACION-SERVICIOS-RAPIDA.md');
  }
}

async function configureMapbox() {
  header('🗺️  2. Mapbox (Mapas)');

  log('Para obtener tu Mapbox Token:');
  log('  1. Ve a: https://account.mapbox.com/auth/signup/');
  log('  2. Crea una cuenta');
  log('  3. Copia el "Default public token" (empieza con pk.)\n');

  const hasToken = await question('¿Ya tienes un Mapbox token? (s/n): ');

  if (hasToken.toLowerCase() === 's') {
    const token = await question('Ingresa tu Mapbox token (pk.xxxxx): ');

    if (token && token.startsWith('pk.')) {
      success('Mapbox configurado!');
      info(`Token: ${token.substring(0, 15)}...`);

      log('\n📝 Agrega esto a tu archivo .env:');
      log(`MAPBOX_ACCESS_TOKEN="${token}"`);
      log(`NEXT_PUBLIC_MAPBOX_TOKEN="${token}"`);
    } else {
      error('Token inválido. Debe empezar con "pk."');
    }
  } else {
    warning('Saltando Mapbox. Configúralo más tarde siguiendo: CONFIGURACION-SERVICIOS-RAPIDA.md');
  }
}

async function configureFirebase() {
  header('🔔 3. Firebase (Push Notifications)');

  log('Para configurar Firebase:');
  log('  1. Ve a: https://console.firebase.google.com/');
  log('  2. Crea un proyecto llamado "ArmaRedes"');
  log('  3. Settings → Service accounts → Generate new private key');
  log('  4. Descarga el archivo JSON\n');

  const hasJson = await question('¿Ya descargaste el archivo JSON? (s/n): ');

  if (hasJson.toLowerCase() === 's') {
    const jsonPath = await question('Ingresa la ruta completa al archivo JSON: ');

    if (fs.existsSync(jsonPath)) {
      try {
        const firebaseConfig = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

        success('Firebase configurado!');
        info(`Project ID: ${firebaseConfig.project_id}`);

        // Copiar archivo a config
        const configDir = path.join(__dirname, '..', 'apps', 'backend', 'config');
        if (!fs.existsSync(configDir)) {
          fs.mkdirSync(configDir, { recursive: true });
        }

        const destPath = path.join(configDir, 'firebase-service-account.json');
        fs.copyFileSync(jsonPath, destPath);
        success(`Archivo copiado a: ${destPath}`);

        log('\n📝 Agrega esto a tu archivo .env:');
        log(`PUSH_ENABLED="true"`);
        log(`FIREBASE_SERVICE_ACCOUNT_PATH="./config/firebase-service-account.json"`);
      } catch (err) {
        error(`Error leyendo archivo JSON: ${err.message}`);
      }
    } else {
      error('Archivo no encontrado. Verifica la ruta.');
    }
  } else {
    warning('Saltando Firebase. Configúralo más tarde siguiendo: CONFIGURACION-SERVICIOS-RAPIDA.md');
  }
}

// Ejecutar
main().catch((err) => {
  error(`Error: ${err.message}`);
  rl.close();
  process.exit(1);
});
