import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Panel web (public/): http://localhost:3000/panel.html
  app.useStaticAssets(join(__dirname, '..', 'public'));

  app.setGlobalPrefix('api');
  app.enableCors();
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  const config = new DocumentBuilder()
    .setTitle('ChargeCo API')
    .setDescription('The operating system of electric charging in Latam')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  const doc = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, doc);

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`🔌 ChargeCo API running on http://localhost:${port}`);
  console.log(`🖥️  Panel dueños at http://localhost:${port}/panel.html`);
  console.log(`📚 Swagger docs at http://localhost:${port}/docs`);
  console.log(`⚡ OCPP WebSocket at ws://localhost:${port}/ocpp`);
}
bootstrap();
