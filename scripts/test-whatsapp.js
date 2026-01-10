#!/usr/bin/env node

/**
 * Script de Prueba - WhatsApp Business API
 *
 * Este script prueba la conexión con WhatsApp Business API
 * enviando un mensaje de prueba.
 */

require('dotenv').config({ path: require('path').join(__dirname, '../apps/backend/.env') });
const axios = require('axios');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function testWhatsApp() {
  console.log('\n' + '='.repeat(60));
  log('🔍 Probando WhatsApp Business API', 'cyan');
  console.log('='.repeat(60) + '\n');

  // Verificar variables de entorno
  const config = {
    enabled: process.env.WHATSAPP_ENABLED === 'true',
    apiUrl: process.env.WHATSAPP_API_URL,
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
  };

  log('1. Verificando configuración...', 'cyan');

  if (!config.enabled) {
    log('❌ WhatsApp está deshabilitado (WHATSAPP_ENABLED=false)', 'red');
    log('\nPara habilitar:', 'yellow');
    log('  1. Edita apps/backend/.env', 'yellow');
    log('  2. Cambia WHATSAPP_ENABLED="true"', 'yellow');
    log('  3. Configura las credenciales según la guía', 'yellow');
    return;
  }

  if (!config.accessToken) {
    log('❌ Falta WHATSAPP_ACCESS_TOKEN', 'red');
    log('\nConsulta: GUIA-ACTIVACION-SERVICIOS-PASO-A-PASO.md', 'yellow');
    return;
  }

  if (!config.phoneNumberId) {
    log('❌ Falta WHATSAPP_PHONE_NUMBER_ID', 'red');
    log('\nConsulta: GUIA-ACTIVACION-SERVICIOS-PASO-A-PASO.md', 'yellow');
    return;
  }

  log('✅ Configuración encontrada', 'green');
  log(`   API URL: ${config.apiUrl}`, 'cyan');
  log(`   Phone Number ID: ${config.phoneNumberId}`, 'cyan');
  log(`   Access Token: ${config.accessToken.substring(0, 20)}...`, 'cyan');

  // Solicitar número de destino
  const readline = require('readline').createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const phoneNumber = await new Promise(resolve => {
    readline.question('\n📱 Ingresa el número de destino (formato: +57XXXXXXXXXX): ', answer => {
      readline.close();
      resolve(answer.trim());
    });
  });

  if (!phoneNumber.startsWith('+')) {
    log('❌ El número debe incluir el código de país (ejemplo: +573001234567)', 'red');
    return;
  }

  log('\n2. Enviando mensaje de prueba...', 'cyan');

  const url = `${config.apiUrl}/${config.phoneNumberId}/messages`;
  const data = {
    messaging_product: 'whatsapp',
    to: phoneNumber,
    type: 'text',
    text: {
      preview_url: false,
      body: '🎉 ¡Prueba exitosa de ArmaRedes!\n\nEste es un mensaje de prueba del sistema de notificaciones WhatsApp.\n\nSi recibes esto, la configuración está correcta. ✅'
    }
  };

  try {
    const response = await axios.post(url, data, {
      headers: {
        'Authorization': `Bearer ${config.accessToken}`,
        'Content-Type': 'application/json'
      }
    });

    log('✅ Mensaje enviado exitosamente', 'green');
    log(`   Message ID: ${response.data.messages[0].id}`, 'cyan');
    log(`   Status: ${response.data.messages[0].message_status || 'sent'}`, 'cyan');

    log('\n✨ ¡WhatsApp Business API está funcionando correctamente!', 'green');
    log('\n💡 Nota: En modo prueba solo puedes enviar a 5 números verificados.', 'yellow');
    log('   Para producción, necesitas registrar tu propio número.', 'yellow');

  } catch (error) {
    log('❌ Error al enviar mensaje', 'red');

    if (error.response) {
      log(`   Status: ${error.response.status}`, 'red');
      log(`   Error: ${JSON.stringify(error.response.data, null, 2)}`, 'red');

      if (error.response.status === 401) {
        log('\n💡 El Access Token es inválido o expiró.', 'yellow');
        log('   Los tokens temporales expiran en 24 horas.', 'yellow');
        log('   Genera un nuevo token o crea un token permanente.', 'yellow');
      } else if (error.response.status === 400) {
        log('\n💡 Posibles causas:', 'yellow');
        log('   - El número no está verificado en tu cuenta de prueba', 'yellow');
        log('   - El formato del número es incorrecto', 'yellow');
        log('   - Has excedido el límite de mensajes', 'yellow');
      }
    } else {
      log(`   ${error.message}`, 'red');
    }

    log('\n📖 Consulta la guía completa:', 'cyan');
    log('   GUIA-ACTIVACION-SERVICIOS-PASO-A-PASO.md', 'cyan');
  }
}

testWhatsApp().catch(console.error);
