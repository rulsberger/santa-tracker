/* Copyright 2025 Esri
 *
 * Licensed under the Apache License Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import type { AppConfig } from './types/AppConfig';

// Internal singleton — populated once AppConfigPromise resolves.
// Safe to call via getConfig() after main.tsx has awaited AppConfigPromise.
let _config: AppConfig | undefined;

export const AppConfigPromise: Promise<AppConfig> = (async () => {
  let mod: { appConfig: AppConfig };
  switch (import.meta.env.MODE) {
    case 'production':
      mod = await import('./config.prod');
      break;
    case 'development':
      console.log('Running in development mode, loading dev config');
      mod = await import('./config.dev');
      break;
    default:
      mod = await import('./config.test');
      break;
  }
  _config = mod.appConfig;
  return _config;
})();

/**
 * Synchronous config accessor for React components.
 * Only safe to call after AppConfigPromise has resolved (guaranteed when called
 * inside components rendered from main.tsx, which awaits AppConfigPromise).
 * In tests, mock this module with vi.mock to provide values synchronously.
 */
export function getConfig(): AppConfig {
  if (!_config) throw new Error('Config not loaded — await AppConfigPromise before rendering.');
  return _config;
}
