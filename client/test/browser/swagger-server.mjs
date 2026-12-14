import 'reflect-metadata';
import { Controller, Get, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { AppService } from '../../../dist/app.service.js';
import { AppConfigService } from '../../../dist/config/app-config.service.js';
import { OidcDiscoveryService } from '../../../dist/config/oidc-discovery.service.js';
import { SwaggerService } from '../../../dist/observers/swagger.service.js';
import { WebAdminConsoleService } from '../../../dist/observers/web-admin-console.service.js';

class SampleController {
  list() {
    return [];
  }
}
Controller('sample')(SampleController);
Get()(SampleController.prototype, 'list', Object.getOwnPropertyDescriptor(SampleController.prototype, 'list'));

class TestModule {}
Module({
  controllers: [SampleController],
  providers: [
    { provide: AppConfigService, useValue: { get: () => ({ restApiRoot: '/api' }) } },
    { provide: OidcDiscoveryService, useValue: {} },
    WebAdminConsoleService,
    SwaggerService,
  ],
})(TestModule);

async function main() {
  const app = await NestFactory.create(TestModule);
  AppService.app = app;
  app.setGlobalPrefix('/api');
  app.use('/api', helmet());
  await app.listen(18773, '127.0.0.1');
}
main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
