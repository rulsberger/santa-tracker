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
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { ErrorAlert } from '../ErrorAlert';
import { TrackerMap } from '../TrackerMap';
import { AppHeader } from '../AppHeader';
import { AppFooter } from '../AppFooter';
import { InfoSheet } from '../InfoSheet';
import { Stage, StageLayer, StageLoading } from '../Stage';
import { FindMyStreet } from '../FindMyStreet';
import { StatusCard, STATE_LABEL } from '../StatusCard';
import tracker from '../../stores/tracker';
import state from '../../stores/state';
import { ScheduleSummary } from '../ScheduleSummary';
import { demoNights } from '../../demo/demo';
import { NightSwitcher } from '../NightSwitcher';
import { ViewToggle } from '../ViewToggle';
import { FollowToggle } from '../FollowToggle';
import { PauseToggle } from '../PauseToggle';
import { availableBasemaps, resolveBasemap } from '../TrackerScene/basemaps';
import { MapChips } from '../MapChips';
import { WeatherWidget } from '../WeatherWidget';
import { SnowOverlay } from '../SnowOverlay';
import effects from '../../stores/effects';
import type { ViewMode } from '../TrackerMap/layers';
import { FADE_MS, MAX_WAIT_MS, VIEW_REVEALED } from '../TrackerMap/reveal';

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

const App = observer(() => {
  const [nightId, setNightId] = useState<string>(demoNights[0].id);
  const [showAll, setShowAll] = useState(true);
  const [homeRequest, setHomeRequest] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>(readViewMode);
  // The view being replaced stays mounted underneath until the new one has faded in.
  const [leaving, setLeaving] = useState<ViewMode | null>(null);
  const canShow3d = useMemo(supportsWebGL2, []);

  useEffect(() => {
    if (!leaving) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const clear = () => setLeaving(null);
    const onRevealed = () => {
      clearTimeout(timer);
      timer = setTimeout(clear, FADE_MS);
    };
    // Backstop for a view that was already revealed (switching back mid-transition) or never reports in.
    timer = setTimeout(clear, MAX_WAIT_MS + FADE_MS + 500);
    document.addEventListener(VIEW_REVEALED, onRevealed);
    return () => {
      document.removeEventListener(VIEW_REVEALED, onRevealed);
      clearTimeout(timer);
    };
  }, [leaving]);

  // Fetch the 3D chunk in the background so switching views doesn't wait on the download.
  useEffect(() => {
    if (canShow3d) void import('../TrackerScene');
  }, [canShow3d]);
  const chooseView = (mode: ViewMode) => {
    if (mode === viewMode) return;
    setLeaving(viewMode);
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
    setShowAll(id === ALL);
    if (id !== ALL) setNightId(id);
    // Choosing Fircrest again acts as a home button and re-frames the view.
    else setHomeRequest((n) => n + 1);
  };

  useEffect(() => effects.startWeather(), []);

  const live = state.liveMode;
  // Follow only exists in live 3D, so it starts off whenever live begins and ends when the view leaves 3D.
  useEffect(() => {
    if (!live || viewMode !== '3d') state.setFollowSanta(false);
  }, [live, viewMode]);
  const nights = useMemo(
    () => demoNights.map((n) => ({ id: n.id, route: n.route, stops: n.stops, segments: n.segments })),
    []
  );
  const visibleNight = showAll ? undefined : night.id;

  useEffect(() => {
    if (!live) return;
    const source = night.createSource();
    tracker.start(night.route, source, () => source.virtualNow());
    return () => tracker.stop();
  }, [night, live]);

  const trackerState = live ? tracker.snapshot?.state : undefined;
  const basemapOptions = availableBasemaps();
  const basemap = resolveBasemap(state.sceneBasemap, basemapOptions);
  const chips = () => (
    <MapChips>
      <NightSwitcher nights={options} value={showAll ? ALL : night.id} onChange={choose} compact></NightSwitcher>
      {canShow3d && <ViewToggle value={viewMode} onChange={chooseView}></ViewToggle>}
    </MapChips>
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
  const layers = leaving && leaving !== viewMode ? [leaving, viewMode] : [viewMode];

  return (
    <>
      <calcite-shell>
        <AppHeader statusLabel={live ? (trackerState ? STATE_LABEL[trackerState] : 'LIVE') : undefined}>
          <WeatherWidget></WeatherWidget>
        </AppHeader>
        <Stage>
          {layers.map((mode) => (
            // The previous view stays underneath, inert, until the new one has faded in.
            <StageLayer key={mode} inert={mode !== viewMode}>
              {renderView(mode)}
            </StageLayer>
          ))}
          {leaving && leaving !== viewMode && <StageLoading label={`Loading ${viewMode.toUpperCase()} view…`} />}
          <InfoSheet heading='Where is Santa?' collapse={state.addressPopupOpen}>
            {live ? (
              <>
                {viewMode === '3d' && <FollowToggle></FollowToggle>}
                <PauseToggle></PauseToggle>
                <StatusCard stops={night.stops} routeLength={night.route.length}></StatusCard>
                <FindMyStreet stops={night.stops}></FindMyStreet>
              </>
            ) : (
              <ScheduleSummary></ScheduleSummary>
            )}
          </InfoSheet>
        </Stage>
        <AppFooter></AppFooter>
        <ErrorAlert></ErrorAlert>
      </calcite-shell>
    </>
  );
});

export default App;
