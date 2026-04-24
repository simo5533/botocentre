# OpenAPI Documentation

## Overview

This application provides OpenAPI 3.0 specification for all API endpoints. The specification is automatically generated from Zod schemas and route metadata.

## Accessing Documentation

### Interactive Swagger UI

Visit `/api/docs` in your browser to access the interactive Swagger UI:

```
http://localhost:3000/api/docs
```

### OpenAPI JSON Specification

Get the raw OpenAPI JSON specification:

```
GET /api/openapi.json
```

## Generating OpenAPI Spec

### Manual Generation

To generate the OpenAPI specification file locally:

```bash
npm run openapi:generate
```

This creates `openapi.json` in the project root.

### CI Validation

The OpenAPI specification is validated in CI during the build process. If generation fails, the build will fail.

```bash
npm run openapi:validate
```

## Adding New Endpoints

To add a new endpoint to the OpenAPI documentation:

1. **Define the route configuration** in `lib/openapi/routes.ts`:

```typescript
{
  method: 'POST',
  path: '/api/example',
  summary: 'Example endpoint',
  description: 'Description of what this endpoint does',
  tags: ['Examples'],
  requestBody: {
    schema: exampleRequestSchema,
    required: true,
  },
  responses: {
    '200': {
      description: 'Success',
      schema: exampleResponseSchema,
    },
    '400': {
      description: 'Validation error',
      schema: errorResponseSchema,
    },
  },
  security: [{ cookieAuth: [] }], // Optional
}
```

2. **Add the route configuration** to the `openAPIRoutes` array in `lib/openapi/routes.ts`

3. **Run validation** to ensure it works:

```bash
npm run openapi:validate
```

## Schema Support

The OpenAPI generator supports the following Zod types:

- `z.string()`, `z.number()`, `z.boolean()`, `z.date()`
- `z.array()`, `z.object()`
- `z.optional()`, `z.nullable()`, `z.default()`
- `z.enum()`, `z.literal()`
- `z.record()`, `z.union()`

## Security Schemes

The API uses cookie-based authentication:

- **cookieAuth**: For student endpoints (cookie name: `auth-token`)
- **adminCookieAuth**: For admin endpoints (cookie name: `admin-token`)

These are defined in the OpenAPI spec as API key authentication in cookies.

## Limitations

1. **Complex Zod types**: Some advanced Zod features may not be fully supported. Extend `zodToOpenAPISchema()` in `lib/openapi/generator.ts` as needed.

2. **Manual route definitions**: Routes must be manually defined in `lib/openapi/routes.ts`. Automatic discovery from route files is not implemented.

3. **Response examples**: Examples are not automatically generated. Add them manually to route configurations if needed.

## Integration with API Clients

### Postman

Import the OpenAPI spec:
1. Open Postman
2. Import → Link
3. Enter: `http://localhost:3000/api/openapi.json`
4. Configure authentication (use cookies)

### cURL

Use the OpenAPI spec to generate cURL commands:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password"}' \
  -c cookies.txt
```

### TypeScript/JavaScript Clients

Generate TypeScript clients using tools like:
- [openapi-typescript](https://github.com/drwpow/openapi-typescript)
- [openapi-generator](https://openapi-generator.tech/)

## Best Practices

1. **Keep schemas in sync**: Update OpenAPI routes when Zod schemas change
2. **Document everything**: Include summaries and descriptions for all endpoints
3. **Use tags**: Group related endpoints with tags
4. **Validate in CI**: Ensure OpenAPI generation always succeeds
5. **Review changes**: Review OpenAPI spec changes in PRs

## Troubleshooting

### Generation fails

- Check that all Zod schemas are properly imported
- Verify route paths match actual API routes
- Ensure schemas are compatible with `zodToOpenAPISchema()`

### Missing endpoints

- Add route configuration to `lib/openapi/routes.ts`
- Run `npm run openapi:generate` to verify

### Authentication not working in Swagger UI

- Ensure cookies are enabled in your browser
- Check that the `requestInterceptor` in `app/api/docs/route.ts` includes credentials

## Resources

- [OpenAPI 3.0 Specification](https://swagger.io/specification/)
- [Swagger UI Documentation](https://swagger.io/tools/swagger-ui/)
- [Zod Documentation](https://zod.dev/)

