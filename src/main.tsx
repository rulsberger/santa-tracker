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
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import esriConfig from '@arcgis/core/config';
import './main.css';
import App from './components/App';
import { AppConfigPromise } from './config';
import { startAnalytics } from './analytics';

// Optional ArcGIS API key (set VITE_ARCGIS_API_KEY in a .env file) for basemaps, layers and geocoding.
const apiKey = import.meta.env.VITE_ARCGIS_API_KEY;
if (apiKey) esriConfig.apiKey = apiKey;
startAnalytics();

// Resolve config before mounting so all components can call getConfig() synchronously.
AppConfigPromise.then(() => {
  const root = createRoot(document.getElementById('root') as HTMLElement);
  root.render(
    <StrictMode>
      <App></App>
    </StrictMode>
  );
}).catch((error: unknown) => {
  console.error('Failed to load application config. The app cannot start.', error);
  const root = document.getElementById('root');
  if (root)
    root.innerHTML =
      '<p style="color:red;padding:1rem">Failed to load application configuration. Please refresh or contact support.</p>';
});
