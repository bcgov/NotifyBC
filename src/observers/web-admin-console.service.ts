// Copyright 2016-present Province of British Columbia
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import { Injectable, OnModuleInit } from '@nestjs/common';
import express, { NextFunction, Request, Response } from 'express';
import { readFile } from 'fs';
import { join } from 'path';
import { AppService } from '../app.service';
import { AppConfigService } from '../config/app-config.service';
import { renderWebConsole } from './render-web-console';
@Injectable()
export class WebAdminConsoleService implements OnModuleInit {
  readonly appConfig;
  constructor(private readonly appConfigService: AppConfigService) {
    this.appConfig = appConfigService.get();
  }
  onModuleInit() {
    const viewDir = join(__dirname, '../../client/dist');

    const indexRenderer = (
      _request: Request,
      response: Response,
      next: NextFunction,
    ) => {
      readFile(join(viewDir, 'index.html'), 'utf8', (error, html) => {
        if (error) return next(error);
        try {
          response.type('html').send(renderWebConsole(html, this.appConfig));
        } catch (renderError) {
          next(renderError);
        }
      });
    };
    AppService.app.use(/^\/(index\.html)?$/, indexRenderer);
    // Serve static files in the client folder
    AppService.app.use(express.static(viewDir));
    // fallback to index for all non restApiRoot requests
    AppService.app.use(
      new RegExp(`^(?!${this.appConfig.restApiRoot}\/)`),
      indexRenderer,
    );
  }
}
