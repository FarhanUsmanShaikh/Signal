import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });

  // Allow the React dev server on port 5173 to call this API
  app.enableCors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] });

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`Backend running at http://localhost:${port}`);
  console.log(`  GET /api/services`);
  console.log(`  GET /api/usage?service=&from=&to=&search=`);
  console.log(`  GET /api/summary?service=&from=&to=&search=`);
}

bootstrap();
