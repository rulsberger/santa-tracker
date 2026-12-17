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
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { startDwellEvents, trackEvent } from '../../analytics';
import { observer } from 'mobx-react-lite';
import { ErrorAlert } from '../ErrorAlert';
import { TrackerMap } from '../TrackerMap';
import { AppHeader } from '../AppHeader';
import { AppFooter } from '../AppFooter';
import { InfoSheet } from '../InfoSheet';
import { Stage, StageGate, StageLayer, SCENE_WAIT_MESSAGES } from '../Stage';
import { StatusCard, STATE_LABEL } from '../StatusCard';
import tracker from '../../stores/tracker';
import state, { isPauseControlRequested } from '../../stores/state';
import readiness, { SCENE_READY_TIMEOUT_MS } from '../../stores/readiness';
import { ScheduleSummary } from '../ScheduleSummary';
import { WhereIsSanta } from '../WhereIsSanta';
import { Countdown } from '../Countdown';
import { UpcomingStreets } from '../UpcomingStreets';
import { RouteKey } from '../RouteKey';
import { demoNights } from '../../demo/demo';
import { SCHEDULE } from '../../data/schedule';
import type { NightId } from '../../data/schedule';
import { now as clockNow, setClock } from '../../eta/clock';
import { ASSUMED_PACE_MPS } from '../../eta/constants';
import { currentPhase } from '../../eta/phase';
import { EstimatedSource } from '../../source/estimated';
import type { EstimateParams } from '../../source/estimated';
import { LiveJsonSource } from '../../source/goLive';
import { createTrackLayerSource, readTrackConfig } from '../../source/featureLayer';
import { NightSwitcher } from '../NightSwitcher';
import { ViewToggle } from '../ViewToggle';
import { FollowToggle } from '../FollowToggle';
import { PauseToggle } from '../PauseToggle';
import { availableBasemaps, resolveBasemap } from '../TrackerScene/basemaps';
import { MapChips } from '../MapChips';
import { HelpButton, HelpDialog } from '../HelpDialog';
import { WeatherWidget } from '../WeatherWidget';
import { SnowOverlay } from '../SnowOverlay';
import effects from '../../stores/effects';
import type { ViewMode } from '../TrackerMap/layers';
import { FADE_MS, SCENE_MAX_WAIT_MS, VIEW_REVEALED } from '../TrackerMap/reveal';

import '@esri/calcite-components/dist/components/calcite-shell';
import '@esri/calcite-components/main.css';

const ALL = 'all';
const VIEW_KEY = 'santa.viewMode';

// The 3D code is only downloaded the first time someone asks for it.
const TrackerScene = lazy(() => import('../TrackerScene'));

const supportsWebGL2 = () => {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
};

const readViewMode = (): ViewMode => {
  try {
    return localStorage.getItem(VIEW_KEY) === '3d' && supportsWebGL2() ? '3d' : '2d';
  } catch {
    return '2d';
  }
};

const estimateParams = (nightId: NightId): EstimateParams => {
  const flag = state.goLiveFlag;
  return {
    startedAt: flag.startedAt ?? SCHEDULE.nights[nightId].startMs,
    paceMph: flag.paceMph,
    paused: flag.paused,
    positionM: flag.positionM,
    positionAt: flag.positionM !== undefined ? clockNow() : undefined
  };
};

const trackConfig = readTrackConfig();

const App = observer(() => {
  const [nightId, setNightId] = useState<string>(demoNights[0].id);
  const [showAll, setShowAll] = useState(true);
  const [homeRequest, setHomeRequest] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>(readViewMode);
  // The view being replaced stays mounted underneath until the new one has faded in.
  const [leaving, setLeaving] = useState<ViewMode | null>(null);
  // Every 2D/3D switch re-mounts the loader so its bar starts from the beginning.
  const [switchCount, setSwitchCount] = useState(0);
  const [switchRevealed, setSwitchRevealed] = useState(false);
  const [switchStarted, setSwitchStarted] = useState(false);
  const canShow3d = useMemo(supportsWebGL2, []);

  useEffect(() => {
    if (!leaving) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const clear = () => setLeaving(null);
    const onRevealed = () => {
      setSwitchRevealed(true);
      clearTimeout(timer);
      timer = setTimeout(clear, FADE_MS);
    };
    // Backstop for a view that was already revealed (switching back mid-transition) or never reports in.
    timer = setTimeout(clear, SCENE_MAX_WAIT_MS + FADE_MS + 500);
    document.addEventListener(VIEW_REVEALED, onRevealed);
    return () => {
      document.removeEventListener(VIEW_REVEALED, onRevealed);
      clearTimeout(timer);
    };
  }, [leaving]);

  // Start the bar a tick after mounting so its CSS transition runs.
  useEffect(() => {
    setSwitchStarted(false);
    const id = setTimeout(() => setSwitchStarted(true), 50);
    return () => clearTimeout(id);
  }, [switchCount]);

  // Fetch the 3D chunk in the background so switching views doesn't wait on the download.
  useEffect(() => {
    if (canShow3d) void import('../TrackerScene');
  }, [canShow3d]);
  const chooseView = (mode: ViewMode) => {
    if (mode === viewMode) return;
    trackEvent(`view-${mode}`);
    setLeaving(viewMode);
    setSwitchCount((n) => n + 1);
    setSwitchRevealed(false);
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_KEY, mode);
    } catch {
      /* storage unavailable; the choice just won't be remembered */
    }
  };
  const night = demoNights.find((n) => n.id === nightId) ?? demoNights[0];
  const options = useMemo(() => [{ id: ALL, label: 'Fircrest' }, ...demoNights], []);
  const choose = (id: string) => {
    state.setFollowSanta(false);
    trackEvent(`night-${id}`);
    setShowAll(id === ALL);
    if (id !== ALL) setNightId(id);
    // Choosing Fircrest again acts as a home button and re-frames the view.
    else setHomeRequest((n) => n + 1);
  };

  useEffect(() => effects.startWeather(), []);
  useEffect(() => startDwellEvents(), []);
  useEffect(() => readiness.startTimeout(readViewMode() === '3d' ? SCENE_READY_TIMEOUT_MS : undefined), []);

  const live = state.liveMode;
  const demo = state.positionKind === 'demo';
  // The feed keeps running while the live view is hidden for lack of a signal, so it can bring the view back.
  const feedOn = demo || state.goLiveFlag.live;

  // Without the demo, the go-live flag decides when live mode starts.
  useEffect(() => {
    if (demo) return;
    const source = new LiveJsonSource();
    source.start((flag) => state.applyGoLiveFlag(flag));
    return () => source.stop();
  }, [demo]);

  // The night being tracked: the clock's active night when estimating, the viewed night in the demo replay.
  const trackedNight = useMemo(() => {
    if (demo || !feedOn) return night;
    const active = currentPhase(clockNow()).nightId;
    return demoNights.find((n) => n.id === active) ?? night;
  }, [demo, night, feedOn]);

  // Follow only exists in live 3D, so it starts off whenever live begins and ends when the view leaves 3D.
  useEffect(() => {
    if (!live || viewMode !== '3d') state.setFollowSanta(false);
  }, [live, viewMode]);
  const nights = useMemo(() => demoNights.map((n) => ({ id: n.id, route: n.route, segments: n.segments })), []);
  const visibleNight = showAll ? undefined : night.id;

  const estimatedRef = useRef<EstimatedSource | undefined>(undefined);
  const flagKey = JSON.stringify(state.goLiveFlag);

  useEffect(() => {
    if (!feedOn) return;
    if (demo) {
      const source = trackedNight.createSource();
      setClock(() => source.virtualNow());
      tracker.start(trackedNight.route, source, () => source.virtualNow());
      tracker.setNight(trackedNight.id, source.virtualNow());
      return () => {
        setClock();
        tracker.stop();
      };
    }
    if (trackConfig) {
      // Real fixes from the configured layer. The first fix may land anywhere on the route, so a visitor who
      // opens the page after Santa has left the start still sees him.
      const startedAt = estimateParams(trackedNight.id).startedAt;
      tracker.start(trackedNight.route, createTrackLayerSource(trackConfig), clockNow, {
        staleAfterMs: trackConfig.staleMs,
        startZone: Infinity,
        expectedM: (t) => Math.max(0, ((t - startedAt) / 1000) * ASSUMED_PACE_MPS)
      });
      tracker.setNight(trackedNight.id, startedAt);
      return () => {
        tracker.stop();
        state.setSignal(false);
      };
    }
    const source = new EstimatedSource(trackedNight.route, estimateParams(trackedNight.id));
    estimatedRef.current = source;
    tracker.start(trackedNight.route, source, clockNow);
    tracker.setNight(trackedNight.id, estimateParams(trackedNight.id).startedAt);
    return () => {
      estimatedRef.current = undefined;
      tracker.stop();
    };
  }, [trackedNight, feedOn, demo]);

  // A measured feed counts as a signal once a fresh fix has put Santa on the route.
  const measuredState = state.positionKind === 'measured' ? tracker.snapshot?.state : undefined;
  const hasSignal = measuredState !== undefined && measuredState !== 'not-started' && measuredState !== 'signal-lost';
  useEffect(() => state.setSignal(hasSignal), [hasSignal]);

  // A corrected start, pace or position applies to the running estimate without restarting it.
  useEffect(() => {
    estimatedRef.current?.update(estimateParams(trackedNight.id));
  }, [flagKey, trackedNight.id]);

  const trackerState = live ? tracker.snapshot?.state : undefined;
  const statusLabel = !live
    ? undefined
    : demo
      ? trackerState && trackerState !== 'live'
        ? `DEMO · ${STATE_LABEL[trackerState]}`
        : 'DEMO REPLAY'
      : state.positionKind === 'measured' && trackerState
        ? STATE_LABEL[trackerState]
        : undefined;
  const basemapOptions = availableBasemaps();
  const basemap = resolveBasemap(state.sceneBasemap, basemapOptions);
  const chips = () => (
    <MapChips>
      <NightSwitcher nights={options} value={showAll ? ALL : night.id} onChange={choose} compact></NightSwitcher>
      {canShow3d && <ViewToggle value={viewMode} onChange={chooseView}></ViewToggle>}
    </MapChips>
  );

  const pinnedBlock = (
    <>
      <WhereIsSanta></WhereIsSanta>
      <Countdown></Countdown>
      {live && (
        <>
          {viewMode === '3d' && <FollowToggle></FollowToggle>}
          {isPauseControlRequested(window.location.search) && <PauseToggle></PauseToggle>}
          <RouteKey></RouteKey>
          <StatusCard routeLength={night.route.length}></StatusCard>
        </>
      )}
    </>
  );

  const renderView = (mode: ViewMode) =>
    mode === '3d' ? (
      <Suspense fallback={null}>
        <TrackerScene
          nights={nights}
          nightId={night.id}
          route={night.route}
          live={live}
          showAll={showAll}
          visibleNight={visibleNight}
          viewToggle={chips()}
          homeRequest={homeRequest}
          basemap={basemap}
        />
      </Suspense>
    ) : (
      <>
        <TrackerMap
          nights={nights}
          nightId={night.id}
          route={night.route}
          live={live}
          showAll={showAll}
          visibleNight={visibleNight}
          viewToggle={chips()}
          homeRequest={homeRequest}
        ></TrackerMap>
        <SnowOverlay></SnowOverlay>
      </>
    );
  const switching = leaving !== null && leaving !== viewMode;
  const layers = switching ? [leaving, viewMode] : [viewMode];

  return (
    <>
      <calcite-shell>
        <AppHeader statusLabel={statusLabel}>
          <WeatherWidget></WeatherWidget>
          <HelpButton></HelpButton>
        </AppHeader>
        <Stage>
          {layers.map((mode) => (
            // The previous view stays underneath, inert, until the new one has faded in.
            <StageLayer key={mode} inert={mode !== viewMode}>
              {renderView(mode)}
            </StageLayer>
          ))}
          <StageGate
            key={switchCount}
            label={switching ? `The elves are switching to the ${viewMode.toUpperCase()} view…` : readiness.message}
            progress={switching ? (switchStarted ? 0.9 : 0.1) : readiness.progress}
            rotate={viewMode === '3d' ? SCENE_WAIT_MESSAGES : undefined}
            open={readiness.revealed && (!switching || switchRevealed)}
          ></StageGate>
          <InfoSheet heading='Where is Santa?' collapse={state.addressPopupOpen} pinned={pinnedBlock}>
            {live ? (
              <UpcomingStreets nightId={night.id} segments={night.segments}></UpcomingStreets>
            ) : (
              <ScheduleSummary></ScheduleSummary>
            )}
          </InfoSheet>
        </Stage>
        <AppFooter></AppFooter>
        <ErrorAlert></ErrorAlert>
        <HelpDialog></HelpDialog>
      </calcite-shell>
    </>
  );
});

export default App;
