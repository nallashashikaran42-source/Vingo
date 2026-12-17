
import { useEffect, useState } from "react";
import L from "leaflet";
import {
    MapContainer,
    TileLayer,
    Marker,
    useMap,
    useMapEvents
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

// Custom location marker
const locationIcon = L.divIcon({
    className: "",
    html: `
        <div style="
            width: 24px;
            height: 24px;
            background: #ff4d2d;
            border: 4px solid white;
            border-radius: 50%;
            box-shadow: 0 2px 8px rgba(0,0,0,0.35);
        "></div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
});

// Update map position when coordinates change
function MapUpdater({ position }) {
    const map = useMap();

    useEffect(() => {
        if (position) {
            map.setView(position, 16);
        }
    }, [position, map]);

    return null;
}

// Handle map clicks
function MapClickHandler({ onSelect }) {
    useMapEvents({
        click(event) {
            onSelect(event.latlng);
        }
    });

    return null;
}

function DeliveryLocationMap({
    initialPosition = null,
    onLocationChange
}) {
    const [position, setPosition] = useState(
        initialPosition
            ? [initialPosition.latitude, initialPosition.longitude]
            : null
    );

    const [locationError, setLocationError] = useState("");

    const updateLocation = (latitude, longitude) => {
        const newPosition = [latitude, longitude];

        setPosition(newPosition);
        setLocationError("");

        onLocationChange?.({
            latitude,
            longitude
        });
    };

    const locateMe = () => {
        if (!navigator.geolocation) {
            setLocationError("Geolocation is not supported by your browser.");
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (result) => {
                updateLocation(
                    result.coords.latitude,
                    result.coords.longitude
                );
            },
            () => {
                setLocationError(
                    "Unable to get your location. Please allow location access."
                );
            },
            {
                enableHighAccuracy: true,
                timeout: 10000
            }
        );
    };

    const handleMapClick = (latlng) => {
        updateLocation(latlng.lat, latlng.lng);
    };

    const handleMarkerDrag = (event) => {
        const marker = event.target;
        const coordinates = marker.getLatLng();

        updateLocation(coordinates.lat, coordinates.lng);
    };

    const defaultCenter = [20.5937, 78.9629];

    return (
        <div className="w-full space-y-3">

            <div className="flex items-center justify-between gap-3">
                <div>
                    <h3 className="font-semibold text-gray-800">
                        Select Delivery Location
                    </h3>

                    <p className="text-sm text-gray-500">
                        Drag the marker or tap the map.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={locateMe}
                    className="rounded-lg bg-[#fff0eb] px-3 py-2 text-sm font-semibold text-[#ff4d2d] hover:bg-[#ffe2d8]"
                >
                    Use My Location
                </button>
            </div>

            <div className="h-80 w-full overflow-hidden rounded-xl border border-gray-200">
                <MapContainer
                    center={position || defaultCenter}
                    zoom={position ? 16 : 5}
                    scrollWheelZoom={true}
                    className="h-full w-full"
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    <MapUpdater position={position} />

                    <MapClickHandler onSelect={handleMapClick} />

                    {position && (
                        <Marker
                            position={position}
                            icon={locationIcon}
                            draggable={true}
                            eventHandlers={{
                                dragend: handleMarkerDrag
                            }}
                        />
                    )}
                </MapContainer>
            </div>

            {locationError && (
                <p className="text-sm text-red-500">
                    {locationError}
                </p>
            )}

            {position ? (
                <div className="rounded-lg bg-[#fff9f6] p-3 text-sm">
                    <p className="font-semibold text-gray-800">
                        Selected Coordinates
                    </p>

                    <p className="mt-1 text-gray-600">
                        Latitude: {position[0].toFixed(6)}
                    </p>

                    <p className="text-gray-600">
                        Longitude: {position[1].toFixed(6)}
                    </p>
                </div>
            ) : (
                <p className="text-sm text-orange-600">
                    Select a location on the map or use your current location.
                </p>
            )}

        </div>
    );
}

export default DeliveryLocationMap;
