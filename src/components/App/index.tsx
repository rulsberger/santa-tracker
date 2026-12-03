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
import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { ErrorAlert } from '../ErrorAlert';
import { TrackerMap } from '../TrackerMap';
import { AppHeader } from '../AppHeader';
import { AppFooter } from '../AppFooter';
import { InfoSheet } from '../InfoSheet';
import { Stage } from '../Stage';
import { FindMyStreet } from '../FindMyStreet';
import { StatusCard, STATE_LABEL } from '../StatusCard';
import tracker from '../../stores/tracker';
import { createDemoSource, demoRoute, demoStops } from '../../demo/demo';

import '@esri/calcite-components/dist/components/calcite-shell';
import '@esri/calcite-components/main.css';

const App = observer(() => {
  useEffect(() => {
    const source = createDemoSource();
    tracker.start(demoRoute, source, () => source.virtualNow());
    return () => tracker.stop();
  }, []);

  const state = tracker.snapshot?.state;

  return (
    <>
      <calcite-shell>
        <AppHeader statusLabel={state ? STATE_LABEL[state] : undefined}></AppHeader>
        <Stage>
          <TrackerMap route={demoRoute} stops={demoStops}></TrackerMap>
          <InfoSheet heading='Where is Santa?'>
            <StatusCard stops={demoStops} routeLength={demoRoute.length}></StatusCard>
            <FindMyStreet stops={demoStops}></FindMyStreet>
          </InfoSheet>
        </Stage>
        <AppFooter></AppFooter>
        <ErrorAlert></ErrorAlert>
      </calcite-shell>
    </>
  );
});

export default App;
