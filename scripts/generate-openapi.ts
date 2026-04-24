/**
 * Script to generate OpenAPI specification
 * 
 * Usage: npx tsx scripts/generate-openapi.ts
 */

import { writeFileSync } from 'fs'
import { join } from 'path'
import { generateOpenAPISpec } from '../lib/openapi/generator'
import { openAPIRoutes } from '../lib/openapi/routes'

const outputPath = join(process.cwd(), 'openapi.json')

try {
  const spec = generateOpenAPISpec(openAPIRoutes)
  writeFileSync(outputPath, spec, 'utf-8')
  console.log(`✅ OpenAPI specification generated: ${outputPath}`)
  process.exit(0)
} catch (error) {
  console.error('❌ Failed to generate OpenAPI specification:', error)
  process.exit(1)
}

