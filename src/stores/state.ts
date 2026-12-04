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

import { action, makeObservable, observable } from 'mobx';

export interface Error {
  name: string | null;
  message: string | null;
}

/** Live mode is only selectable when the URL carries `?demo=live`; until a real feed exists it uses synthetic data. */
export const isDemoLive = (search: string) => new URLSearchParams(search).get('demo') === 'live';

class State {
  viewLoaded: boolean = false;
  error: Error = null;
  readonly liveEnabled: boolean = typeof window !== 'undefined' && isDemoLive(window.location.search);
  liveMode: boolean = false;
  /** Whether the address-result popup is open; the info sheet drops to its peek height meanwhile. */
  addressPopupOpen: boolean = false;
  /** Data attribution of the visible map, shown in the footer; the map's own attribution bar is hidden. */
  mapAttribution: string = '';

  constructor() {
    makeObservable(this, {
      viewLoaded: observable,
      setViewLoaded: action,
      error: observable,
      setError: action,
      liveMode: observable,
      setLiveMode: action,
      addressPopupOpen: observable,
      setAddressPopupOpen: action,
      mapAttribution: observable,
      setMapAttribution: action
    });
  }

  setMapAttribution(text: string) {
    this.mapAttribution = text;
  }

  setAddressPopupOpen(open: boolean) {
    this.addressPopupOpen = open;
  }

  setLiveMode(on: boolean) {
    this.liveMode = on && this.liveEnabled;
  }

  setViewLoaded() {
    this.viewLoaded = true;
  }

  setError({ name, message }: Error) {
    if (name && message) {
      this.error = {
        name,
        message
      };
    } else {
      this.error = null;
    }
  }
}

const state = new State();
export default state;
