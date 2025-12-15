export interface Airport {
    code: string;
    name: string;
    city: string;
    country: string;
    lat: number;
    lng: number;
}

export interface Flight {
    flightNumber: string;
    airline: string;
    departure: Airport;
    arrival: Airport;
    duration: string; // e.g., "7h 30m"
}

export type FlightStatus = 'idle' | 'flying' | 'completed';
