/** @jest-environment node */
import { NextRequest } from 'next/server'
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server'
import { config, middleware } from '../../../middleware'

describe('services désactivés dans la version centre', () => {
  it.each([
    '/admin/transport-live', '/driver/login', '/api/driver/auth/login', '/api/transport/trips/start',
    '/admin/canteen', '/api/canteen/reservations', '/api/admin/canteen/menu',
    '/parent/gallery', '/api/student/gallery/3', '/api/admin/gallery/3',
    '/dashboard/orientation/3', '/api/prof/orientation', '/api/parent/orientation/reunions',
    '/dashboard/objets-perdus', '/api/parent/lost-found', '/api/admin/lost-found',
    '/parent/association', '/admin/association-parents', '/api/admin/parent-association/members',
    '/admin/bulletin', '/api/admin/bulletin/pdf', '/api/student/bulletin/pdf', '/api/parent/bulletin/pdf',
    '/admin/kb', '/admin/archives', '/admin/base-donnees', '/admin/attestations',
    '/api/admin/attestations/1/download', '/api/attestations/1/download', '/api/admin/archive/class-rosters',
  ])('désactive %s avant le traitement de la requête', async path => {
    expect(unstable_doesMiddlewareMatch({ config, url: path })).toBe(true)
    const req = new NextRequest('https://centre.test' + path, { method: path.startsWith('/api/') ? 'POST' : 'GET' })
    expect((await middleware(req)).status).toBe(410)
  })

  it.each(['/api/auth/login', '/api/admin/auth/login', '/api/parent/auth/login', '/api/prof/auth/login'])(
    'laisse le formulaire envoyer son POST directement à %s', path => {
      expect(unstable_doesMiddlewareMatch({ config, url: path })).toBe(false)
    })

  it.each(['/dashboard', '/parent/dashboard', '/api/chat/suggestions', '/api/parent/centre',
    '/api/admin/centre-finance', '/api/student/schedule', '/api/admin/classes/1/schedule'])(
    'transmet %s à son gestionnaire', async path => {
      const response = await middleware(new NextRequest('https://centre.test' + path))
      expect(response.headers.get('x-middleware-next')).toBe('1')
    })
})
