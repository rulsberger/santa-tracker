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
import { NOT_LIVE } from '../source/goLive';
import type { GoLiveFlag } from '../source/goLive';
import type { NightId } from '../data/schedule';
import { mphToMps } from '../eta/constants';
import { readTrackConfig } from '../source/featureLayer';

export interface PinnedAddress {
  nightId: NightId;
  /** Chainage along that night's route, in metres. */
  m: number;
  label: string;
}

/** A request to zoom the map to one street run; 	oken makes repeat taps on the same street fire again. */
export interface FocusRun {
  nightId: NightId;
  startM: number;
  endM: number;
  token: number;
}

export interface Error {
  name: string | null;
  message: string | null;
}

/** Live mode is switched on by `?demo=live` (a synthetic replay for review) or by the go-live flag. */
export const isDemoLive = (search: string) => new URLSearchParams(search).get('demo') === 'live';

/** Where the sleigh position comes from: a synthetic replay, the clock estimate, or real fixes. */
export type PositionKind = 'demo' | 'estimated' | 'measured';

/** ?pause shows the debug pause control. */
export const isPauseControlRequested = (search: string) => new URLSearchParams(search).has('pause');

const demoAtLoad = typeof window !== 'undefined' && isDemoLive(window.location.search);

class State {
  viewLoaded: boolean = false;
  error: Error = null;
  liveMode: boolean = demoAtLoad;
  positionKind: PositionKind = demoAtLoad ? 'demo' : readTrackConfig() ? 'measured' : 'estimated';
  /** Whether a fresh real fix is arriving; the measured source shows the live view only while it is. */
  signal: boolean = false;
  /** The latest go-live flag; the estimate's start time and pace corrections come from here. */
  goLiveFlag: GoLiveFlag = NOT_LIVE;
  /** A searched address that stays pinned in the upcoming-streets list: the night and its chainage on the route. */
  pinnedAddress: PinnedAddress | null = null;
  /** The street the viewer asked to zoom to from the list. */
  focusRun: FocusRun | null = null;
  /** Whether the address-result popup is open; the info sheet drops to its peek height meanwhile. */
  addressPopupOpen: boolean = false;
  /** Live 3D: the camera tracks the sleigh. Off by default; any viewer navigation or re-framing turns it off. */
  followSanta: boolean = false;
  /** Holds the sleigh (and Santa) where it is, for looking at him up close; the tracker keeps running underneath. */
  santaPaused: boolean = false;
  /** The viewer's 3D basemap pick; null means the best one this deployment offers. */
  sceneBasemap: SceneBasemap | null = null;
  /** Whether the instructions dialog is open. */
  helpOpen: boolean = false;
  /** The active map view's data attribution, shown in the footer. */
  attribution: string = '';

  constructor() {
    makeObservable(this, {
      helpOpen: observable,
      setHelpOpen: action,
      attribution: observable,
      setAttribution: action,
      viewLoaded: observable,
      setViewLoaded: action,
      liveMode: observable,
      positionKind: observable,
      goLiveFlag: observable,
      applyGoLiveFlag: action,
      setPositionKind: action,
      signal: observable,
      setSignal: action,
      error: observable,
      setError: action,
      pinnedAddress: observable,
      setPinnedAddress: action,
      focusRun: observable,
      focusStreet: action,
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

  /** Pace to assume when there is nothing better, with any correction from the go-live flag (m/s). */
  get assumedPaceMps(): number | undefined {
    return this.goLiveFlag.paceMph ? mphToMps(this.goLiveFlag.paceMph) : undefined;
  }

  focusStreet(nightId: NightId, startM: number, endM: number) {
    this.focusRun = { nightId, startM, endM, token: (this.focusRun?.token ?? 0) + 1 };
  }

  setPinnedAddress(pinned: PinnedAddress | null) {
    this.pinnedAddress = pinned;
  }

  /** The demo replay stays on while the flag is off; otherwise the flag decides live mode. */
  applyGoLiveFlag(flag: GoLiveFlag) {
    this.goLiveFlag = flag;
    this.syncLive();
  }

  /** With real fixes, no fresh signal means the schedule view rather than a stale Santa. */
  setSignal(signal: boolean) {
    this.signal = signal;
    this.syncLive();
  }

  setPositionKind(kind: PositionKind) {
    this.positionKind = kind;
    this.syncLive();
  }

  private syncLive() {
    if (this.positionKind === 'demo') return;
    this.liveMode = this.goLiveFlag.live && (this.positionKind !== 'measured' || this.signal);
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

  setHelpOpen(open: boolean) {
    this.helpOpen = open;
  }

  setAttribution(text: string) {
    this.attribution = text;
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
