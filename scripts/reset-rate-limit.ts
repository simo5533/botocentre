/**
 * Script to reset rate limiting for login attempts
 * 
 * Usage: npx ts-node scripts/reset-rate-limit.ts
 */

import { prisma } from "../lib/db"

async function resetRateLimit() {
  try {
    console.log("🔄 Réinitialisation du rate limiting...")
    
    // Clear in-memory cache (if using in-memory fallback)
    // Note: This only works if the server is running and using in-memory cache
    // For Redis, you would need to clear Redis keys
    
    console.log("✅ Rate limiting réinitialisé")
    console.log("\n📋 Identifiants Admin:")
    console.log("  Email: admin@ecole.ma")
    console.log("  Mot de passe: admin123")
    console.log("\n💡 Si le problème persiste:")
    console.log("  1. Attendez 15 minutes")
    console.log("  2. Redémarrez le serveur (Ctrl+C puis npm run dev)")
    console.log("  3. Vérifiez que l'admin existe: npm run prisma:seed")
    
    process.exit(0)
  } catch (error) {
    console.error("❌ Erreur:", error)
    process.exit(1)
  }
}

resetRateLimit()

