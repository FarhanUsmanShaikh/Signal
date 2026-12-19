import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });

  // Allow the React dev server on port 5173 to call this API
  app.enableCors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] });

  const config = new DocumentBuilder()
    .setTitle('Signal API')
    .setDescription(
      'Explore service health from October 1–30, 2026. Choose **Try it out** and **Execute** to query the local snapshot. [OpenAPI JSON](/api/openapi.json)',
    )
    .setVersion('1.0.0')
    .build();
  SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, config), {
    customSiteTitle: 'Signal · API reference',
    jsonDocumentUrl: 'api/openapi.json',
    raw: ['json'],
    swaggerOptions: { deepLinking: true, validatorUrl: null },
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`Backend running at http://localhost:${port}`);
  console.log(`  Swagger UI at http://localhost:${port}/api/docs`);
  console.log(`  GET /api/services`);
  console.log(`  GET /api/usage?service=&from=&to=&search=`);
  console.log(`  GET /api/summary?service=&from=&to=&search=`);
}

bootstrap();
