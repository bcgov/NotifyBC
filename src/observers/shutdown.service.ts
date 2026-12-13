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

import { QueueEventsHost } from '@nestjs/bullmq';
import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';
import { FlowProducer, QueueBase } from 'bullmq';
import http from 'http';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Connection } from 'mongoose';
import RedisMemoryServer from 'redis-memory-server';

@Injectable()
export class ShutdownService implements OnApplicationShutdown {
  private httpServers: http.Server[] = [];
  private mongoDbServers: MongoMemoryServer[] = [];
  private redisServers: RedisMemoryServer[] = [];

  constructor(private readonly discoveryService: DiscoveryService) {}

  public addHttpServer(server: http.Server): void {
    this.httpServers.push(server);
  }

  public addMongoDBServer(server): void {
    this.mongoDbServers.push(server);
  }

  public addRedisServer(server): void {
    this.redisServers.push(server);
  }

  public async onApplicationShutdown(): Promise<void> {
    await Promise.all(
      this.httpServers.map(
        (server) =>
          new Promise((resolve, reject) => {
            server.close((error) => {
              if (error) {
                reject(error);
              } else {
                resolve(null);
              }
            });
          }),
      ),
    );
    if (this.mongoDbServers.length === 0 && this.redisServers.length === 0) {
      return;
    }
    // Nest doesn't order onApplicationShutdown hooks across modules, so close
    // the clients (all idempotent) before stopping the servers they talk to.
    await this.closeClients();
    await Promise.all([
      ...this.mongoDbServers.map((server) => server.stop()),
      ...this.redisServers.map((server) => server.stop()),
    ]);
  }

  private async closeClients(): Promise<void> {
    const instances = this.discoveryService
      .getProviders()
      .map((wrapper) => wrapper.instance)
      .filter((instance) => instance);
    const closeBullMQClient = (client: any) =>
      typeof client.onApplicationShutdown === 'function'
        ? client.onApplicationShutdown()
        : client.close();
    const bullMQResults = await Promise.allSettled(
      instances
        .filter(
          (instance) =>
            instance instanceof QueueEventsHost ||
            instance instanceof QueueBase ||
            instance instanceof FlowProducer,
        )
        .map(closeBullMQClient),
    );
    const mongooseResults = await Promise.allSettled(
      instances
        .filter((instance) => instance instanceof Connection)
        .map((connection: Connection) => connection.close()),
    );
    [...bullMQResults, ...mongooseResults]
      .filter((result) => result.status === 'rejected')
      .forEach((result: PromiseRejectedResult) =>
        Logger.error(result.reason, ShutdownService.name),
      );
  }
}
