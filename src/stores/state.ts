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
import type { SceneBasemap } from '../components/TrackerScene/basemaps';

export interface Error {
  name: string | null;
  message: string | null;
}

/** Live mode is switched on only by `?demo=live`; until a real feed exists it uses synthetic data. */
export const isDemoLive = (search: string) => new URLSearchParams(search).get('demo') === 'live';

class State {
  viewLoaded: boolean = false;
  error: Error = null;
  liveMode: boolean = typeof window !== 'undefined' && isDemoLive(window.location.search);
  /** Whether the address-result popup is open; the info sheet drops to its peek height meanwhile. */
  addressPopupOpen: boolean = false;
  /** Live 3D: the camera tracks the sleigh. Off by default; any viewer navigation or re-framing turns it off. */
  followSanta: boolean = false;
  /** Holds the sleigh (and Santa) where it is, for looking at him up close; the tracker keeps running underneath. */
  santaPaused: boolean = false;
  /** The viewer's 3D basemap pick; null means the best one this deployment offers. */
  sceneBasemap: SceneBasemap | null = null;

  constructor() {
    makeObservable(this, {
      viewLoaded: observable,
      setViewLoaded: action,
      error: observable,
      setError: action,
      addressPopupOpen: observable,
      setAddressPopupOpen: action,
      followSanta: observable,
      setFollowSanta: action,
      santaPaused: observable,
      setSantaPaused: action,
      sceneBasemap: observable,
      setSceneBasemap: action
    });
  }

  setFollowSanta(follow: boolean) {
    this.followSanta = follow;
  }

  setSantaPaused(paused: boolean) {
    this.santaPaused = paused;
  }

  setSceneBasemap(basemap: SceneBasemap | null) {
    this.sceneBasemap = basemap;
  }

  setAddressPopupOpen(open: boolean) {
    this.addressPopupOpen = open;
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
