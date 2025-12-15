import { useState } from 'react';
import { Layout } from './components/Layout';
import { FlightInput } from './components/FlightInput';
import { FlightGlobe } from './components/Globe/FlightGlobe';
import type { Airport } from './types';

function App() {
  const [route, setRoute] = useState<{ start: Airport; end: Airport; id: number } | null>(null);
  const [speed, setSpeed] = useState<number>(1);

  const handleRouteSelect = (start: Airport, end: Airport) => {
    setRoute({ start, end, id: Date.now() }); // Use timestamp to force restart
  };

  return (
    <Layout>
      <FlightInput onRouteSelect={handleRouteSelect} onSpeedChange={setSpeed} currentSpeed={speed} />
      <div className="absolute inset-0 z-0">
        <FlightGlobe start={route?.start} end={route?.end} speed={speed} flightId={route?.id} />
      </div>
    </Layout>
  );
}

export default App;
