#!/usr/bin/env node

/**
 * Script de Prueba - SendGrid Email
 */

require('dotenv').config({ path: require('path').join(__dirname, '../apps/backend/.env') });
const sgMail = require('@sendgrid/mail');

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

async function testSendGrid() {
  console.log('\n' + '='.repeat(60));
  log('🔍 Probando SendGrid Email', 'cyan');
  console.log('='.repeat(60) + '\n');

  const config = {
    enabled: process.env.EMAIL_ENABLED === 'true',
    apiKey: process.env.SENDGRID_API_KEY,
    fromEmail: process.env.SENDGRID_FROM_EMAIL,
    fromName: process.env.SENDGRID_FROM_NAME,
  };

  log('1. Verificando configuración...', 'cyan');

  if (!config.enabled) {
    log('❌ SendGrid está deshabilitado (EMAIL_ENABLED=false)', 'red');
    log('\nPara habilitar, edita apps/backend/.env y cambia EMAIL_ENABLED="true"', 'yellow');
    return;
  }

  if (!config.apiKey) {
    log('❌ Falta SENDGRID_API_KEY', 'red');
    log('\nConsulta: GUIA-ACTIVACION-SERVICIOS-PASO-A-PASO.md', 'yellow');
    return;
  }

  if (!config.fromEmail) {
    log('❌ Falta SENDGRID_FROM_EMAIL', 'red');
    return;
  }

  log('✅ Configuración encontrada', 'green');
  log(`   API Key: ${config.apiKey.substring(0, 20)}...`, 'cyan');
  log(`   From: ${config.fromName} <${config.fromEmail}>`, 'cyan');

  const readline = require('readline').createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const toEmail = await new Promise(resolve => {
    readline.question('\n📧 Ingresa el email de destino: ', answer => {
      readline.close();
      resolve(answer.trim());
    });
  });

  log('\n2. Enviando email de prueba...', 'cyan');

  sgMail.setApiKey(config.apiKey);

  const msg = {
    to: toEmail,
    from: {
      email: config.fromEmail,
      name: config.fromName
    },
    subject: '🎉 Prueba de ArmaRedes - SendGrid',
    text: 'Este es un email de prueba del sistema ArmaRedes.\n\nSi recibes este mensaje, la configuración de SendGrid está correcta.',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #1e40af;">🎉 ¡Prueba Exitosa!</h1>
        <p>Este es un email de prueba del sistema <strong>ArmaRedes</strong>.</p>
        <p>Si recibes este mensaje, la configuración de SendGrid está correcta. ✅</p>
        <hr style="border: 1px solid #e5e7eb; margin: 20px 0;">
        <p style="color: #6b7280; font-size: 14px;">
          Este email fue enviado desde el script de prueba de ArmaRedes.
        </p>
      </div>
    `,
  };

  try {
    await sgMail.send(msg);

    log('✅ Email enviado exitosamente', 'green');
    log(`   Destinatario: ${toEmail}`, 'cyan');
    log(`   Asunto: ${msg.subject}`, 'cyan');

    log('\n✨ ¡SendGrid está funcionando correctamente!', 'green');
    log('\n💡 Revisa tu bandeja de entrada (y spam) en unos segundos.', 'yellow');

  } catch (error) {
    log('❌ Error al enviar email', 'red');

    if (error.response) {
      log(`   Status: ${error.response.statusCode}`, 'red');
      log(`   Error: ${error.response.body.errors[0].message}`, 'red');

      if (error.response.statusCode === 401) {
        log('\n💡 El API Key es inválido.', 'yellow');
        log('   Verifica que copiaste correctamente la key completa.', 'yellow');
      } else if (error.response.statusCode === 403) {
        log('\n💡 El email de origen no está verificado.', 'yellow');
        log('   Debes verificar el email o dominio en SendGrid.', 'yellow');
      }
    } else {
      log(`   ${error.message}`, 'red');
    }

    log('\n📖 Consulta la guía:', 'cyan');
    log('   GUIA-ACTIVACION-SERVICIOS-PASO-A-PASO.md', 'cyan');
  }
}

testSendGrid().catch(console.error);
