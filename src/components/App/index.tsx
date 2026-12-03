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
import { useEffect, useMemo, useState } from 'react';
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
import { demoNights } from '../../demo/demo';
import { NightSwitcher } from '../NightSwitcher';

import '@esri/calcite-components/dist/components/calcite-shell';
import '@esri/calcite-components/main.css';

const ALL = 'all';

const App = observer(() => {
  const [nightId, setNightId] = useState<string>(demoNights[0].id);
  const [showAll, setShowAll] = useState(true);
  const night = demoNights.find((n) => n.id === nightId) ?? demoNights[0];
  const options = useMemo(() => [{ id: ALL, label: 'Fircrest' }, ...demoNights], []);
  const choose = (id: string) => {
    setShowAll(id === ALL);
    if (id !== ALL) setNightId(id);
  };

  const others = useMemo(
    () =>
      demoNights
        .filter((n) => n.id !== night.id)
        .map((n) => ({ id: n.id, annotation: `${n.label} · ${n.date}`, route: n.route })),
    [night]
  );

  useEffect(() => {
    const source = night.createSource();
    tracker.start(night.route, source, () => source.virtualNow());
    return () => tracker.stop();
  }, [night]);

  const state = tracker.snapshot?.state;

  return (
    <>
      <calcite-shell>
        <AppHeader statusLabel={state ? STATE_LABEL[state] : undefined}></AppHeader>
        <Stage>
          <TrackerMap
            route={night.route}
            stops={night.stops}
            annotation={`${night.label} · ${night.date}`}
            others={others}
            showAll={showAll}
          ></TrackerMap>
          <InfoSheet heading='Where is Santa?'>
            <NightSwitcher nights={options} value={showAll ? ALL : night.id} onChange={choose}></NightSwitcher>
            <StatusCard stops={night.stops} routeLength={night.route.length}></StatusCard>
            <FindMyStreet stops={night.stops}></FindMyStreet>
          </InfoSheet>
        </Stage>
        <AppFooter></AppFooter>
        <ErrorAlert></ErrorAlert>
      </calcite-shell>
    </>
  );
});

export default App;
