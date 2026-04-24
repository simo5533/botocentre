#!/usr/bin/env node

/**
 * Script de configuration automatique du projet
 * Installe les dépendances, génère Prisma, et vérifie la configuration
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 Configuration automatique du projet...\n');

function execCommand(command, description) {
  try {
    console.log(`📦 ${description}...`);
    execSync(command, { stdio: 'inherit', cwd: process.cwd() });
    console.log(`✅ ${description} terminé\n`);
    return true;
  } catch (error) {
    console.error(`❌ Erreur lors de ${description}:`, error.message);
    return false;
  }
}

// 1. Vérifier que node_modules existe
console.log('1️⃣  Vérification de node_modules...');
if (!fs.existsSync(path.join(process.cwd(), 'node_modules'))) {
  console.log('   ⚠️  node_modules n\'existe pas. Installation des dépendances...\n');
  if (!execCommand('npm install', 'Installation des dépendances')) {
    console.error('❌ Échec de l\'installation des dépendances');
    process.exit(1);
  }
} else {
  console.log('   ✅ node_modules existe\n');
}

// 2. Vérifier @types/node
console.log('2️⃣  Vérification de @types/node...');
const typesNodePath = path.join(process.cwd(), 'node_modules', '@types', 'node');
if (!fs.existsSync(typesNodePath)) {
  console.log('   ⚠️  @types/node manquant. Installation...\n');
  if (!execCommand('npm install --save-dev @types/node', 'Installation de @types/node')) {
    console.error('❌ Échec de l\'installation de @types/node');
    process.exit(1);
  }
} else {
  console.log('   ✅ @types/node installé\n');
}

// 3. Générer le client Prisma
console.log('3️⃣  Génération du client Prisma...');
const prismaClientPath = path.join(process.cwd(), 'node_modules', '.prisma', 'client');
if (!fs.existsSync(prismaClientPath)) {
  console.log('   ⚠️  Client Prisma non généré. Génération...\n');
} else {
  console.log('   ℹ️  Client Prisma existe déjà. Régénération...\n');
}

if (!execCommand('npm run prisma:generate', 'Génération du client Prisma')) {
  console.error('❌ Échec de la génération du client Prisma');
  console.error('💡 Essayez manuellement: npm run prisma:generate');
  process.exit(1);
}

// 4. Vérifier tsconfig.json
console.log('4️⃣  Vérification de tsconfig.json...');
const tsconfigPath = path.join(process.cwd(), 'tsconfig.json');
if (fs.existsSync(tsconfigPath)) {
  try {
    const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
    if (!tsconfig.compilerOptions?.types?.includes('node')) {
      console.log('   ⚠️  Ajout de "types": ["node"] dans tsconfig.json...');
      tsconfig.compilerOptions = tsconfig.compilerOptions || {};
      tsconfig.compilerOptions.types = tsconfig.compilerOptions.types || [];
      if (!tsconfig.compilerOptions.types.includes('node')) {
        tsconfig.compilerOptions.types.push('node');
        fs.writeFileSync(tsconfigPath, JSON.stringify(tsconfig, null, 2) + '\n');
        console.log('   ✅ tsconfig.json mis à jour\n');
      }
    } else {
      console.log('   ✅ tsconfig.json correctement configuré\n');
    }
  } catch (error) {
    console.log('   ⚠️  Impossible de vérifier tsconfig.json\n');
  }
}

// Résumé
console.log('='.repeat(50));
console.log('✅ Configuration terminée !\n');
console.log('📋 Prochaines étapes :');
console.log('   1. Redémarrez le serveur TypeScript dans VS Code :');
console.log('      Ctrl+Shift+P → "TypeScript: Restart TS Server"');
console.log('   2. Vérifiez avec: npm run typecheck');
console.log('   3. Démarrez les services: docker-compose up -d');
console.log('   4. Lancez le projet: npm run dev\n');

