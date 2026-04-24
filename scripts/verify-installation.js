#!/usr/bin/env node

/**
 * Script de vérification de l'installation
 * Vérifie que toutes les dépendances et configurations sont correctes
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔍 Vérification de l\'installation...\n');

let errors = [];
let warnings = [];

// 1. Vérifier que node_modules existe
console.log('1️⃣  Vérification de node_modules...');
if (!fs.existsSync(path.join(process.cwd(), 'node_modules'))) {
  errors.push('node_modules n\'existe pas. Exécutez: npm install');
} else {
  console.log('   ✅ node_modules existe');
}

// 2. Vérifier que @types/node est installé
console.log('\n2️⃣  Vérification de @types/node...');
try {
  const typesNodePath = path.join(process.cwd(), 'node_modules', '@types', 'node');
  if (!fs.existsSync(typesNodePath)) {
    warnings.push('@types/node n\'est pas installé. Exécutez: npm install --save-dev @types/node');
  } else {
    console.log('   ✅ @types/node installé');
  }
} catch (err) {
  warnings.push('Impossible de vérifier @types/node');
}

// 3. Vérifier que Prisma Client est généré
console.log('\n3️⃣  Vérification du client Prisma...');
try {
  const prismaClientPath = path.join(process.cwd(), 'node_modules', '.prisma', 'client');
  if (!fs.existsSync(prismaClientPath)) {
    errors.push('Client Prisma non généré. Exécutez: npm run prisma:generate');
  } else {
    console.log('   ✅ Client Prisma généré');
  }
} catch (err) {
  errors.push('Impossible de vérifier le client Prisma');
}

// 4. Vérifier tsconfig.json
console.log('\n4️⃣  Vérification de tsconfig.json...');
try {
  const tsconfigPath = path.join(process.cwd(), 'tsconfig.json');
  if (fs.existsSync(tsconfigPath)) {
    const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
    if (!tsconfig.compilerOptions?.types?.includes('node')) {
      warnings.push('tsconfig.json devrait inclure "types": ["node"] dans compilerOptions');
    } else {
      console.log('   ✅ tsconfig.json configuré correctement');
    }
  }
} catch (err) {
  warnings.push('Impossible de vérifier tsconfig.json');
}

// 5. Vérifier que .env existe
console.log('\n5️⃣  Vérification de .env...');
const envPath = path.join(process.cwd(), '.env');
if (!fs.existsSync(envPath)) {
  warnings.push('.env n\'existe pas. Créez-le à partir de .env.example');
} else {
  console.log('   ✅ .env existe');
}

// Résumé
console.log('\n' + '='.repeat(50));
console.log('📊 Résumé de la vérification\n');

if (errors.length === 0 && warnings.length === 0) {
  console.log('✅ Toutes les vérifications sont passées !');
  console.log('\n💡 Prochaines étapes :');
  console.log('   1. Redémarrez le serveur TypeScript dans VS Code');
  console.log('      (Ctrl+Shift+P → "TypeScript: Restart TS Server")');
  console.log('   2. Vérifiez avec: npm run typecheck');
  process.exit(0);
} else {
  if (errors.length > 0) {
    console.log('❌ Erreurs (à corriger) :');
    errors.forEach((err, i) => console.log(`   ${i + 1}. ${err}`));
  }
  
  if (warnings.length > 0) {
    console.log('\n⚠️  Avertissements :');
    warnings.forEach((warn, i) => console.log(`   ${i + 1}. ${warn}`));
  }
  
  console.log('\n💡 Commandes à exécuter :');
  console.log('   npm install');
  console.log('   npm run prisma:generate');
  console.log('   (Dans VS Code: Ctrl+Shift+P → "TypeScript: Restart TS Server")');
  
  process.exit(errors.length > 0 ? 1 : 0);
}

