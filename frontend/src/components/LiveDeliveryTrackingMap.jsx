
import { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import {
    MapContainer,
    TileLayer,
    Marker,
    Polyline,
    Popup,
    useMap
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

// Restaurant marker
const restaurantIcon = L.divIcon({
    className: "",
    html: `<div style="
        background:#16a34a;
        color:white;
        border:3px solid white;
        border-radius:50%;
        width:34px;
        height:34px;
        display:flex;
        align-items:center;
        justify-content:center;
        font-size:17px;
        box-shadow:0 2px 8px #0005;
    ">🍽️</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17]
});

// Deliveryman marker
const deliveryIcon = L.divIcon({
    className: "",
    html: `<div style="
        width:36px;
        height:36px;
        background:#ff4d2d;
        border:4px solid white;
        border-radius:50%;
        display:flex;
        align-items:center;
        justify-content:center;
        font-size:18px;
        box-shadow:0 2px 10px #0005;
    ">🛵</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18]
});

// Customer destination marker
const customerIcon = L.divIcon({
    className: "",
    html: `<div style="
        width:34px;
        height:34px;
        background:#dc2626;
        color:white;
        border:3px solid white;
        border-radius:50%;
        display:flex;
        align-items:center;
        justify-content:center;
        font-size:17px;
        box-shadow:0 2px 8px #0005;
    ">🏠</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17]
});

// Fit the map to the route
function MapUpdater({ route, shopPosition, customerPosition }) {
    const map = useMap();

    useEffect(() => {
        const points = route.length > 0
            ? route
            : [shopPosition, customerPosition].filter(Boolean);//It removes null and other falsy values.

        if (points.length > 0) {
            map.fitBounds(L.latLngBounds(points), {//L.latLngBounds(points) calculates the geographical boundaries.map.fitBounds() adjusts the map to those boundaries.
                padding: [40, 40],
                maxZoom: 15
            });
        }
    }, [map, route, shopPosition, customerPosition]);

    return null;
}

function LiveDeliveryTrackingMap({
    location,
    shopLocation,
    customerLocation
}) {
    const [route, setRoute] = useState([]);
    const [routeError, setRouteError] = useState("");

    const shopLat = Number(shopLocation?.latitude);
    const shopLng = Number(shopLocation?.longitude);

    const customerLat = Number(customerLocation?.latitude);
    const customerLng = Number(customerLocation?.longitude);

    const hasShopLocation =
        Number.isFinite(shopLat) &&
        Number.isFinite(shopLng) &&
        Math.abs(shopLat) <= 90 &&
        Math.abs(shopLng) <= 180;

    const hasCustomerLocation =
        Number.isFinite(customerLat) &&
        Number.isFinite(customerLng) &&
        Math.abs(customerLat) <= 90 &&
        Math.abs(customerLng) <= 180;

    const shopPosition = useMemo(
        () => hasShopLocation ? [shopLat, shopLng] : null,
        [hasShopLocation, shopLat, shopLng]
    );

    const customerPosition = useMemo(
        () => hasCustomerLocation ? [customerLat, customerLng] : null,
        [hasCustomerLocation, customerLat, customerLng]
    );

    const hasDeliveryLocation =
        location &&
        Number.isFinite(location.latitude) &&
        Number.isFinite(location.longitude);

    const deliveryPosition = hasDeliveryLocation
        ? [location.latitude, location.longitude]
        : null;

    const hasRouteCoordinates = hasShopLocation && hasCustomerLocation;
    const visibleRoute = hasRouteCoordinates ? route : [];
    const visibleRouteError = hasRouteCoordinates
        ? routeError
        : "Restaurant or customer coordinates are unavailable.";

    // Fetch road route from restaurant to customer
    useEffect(() => {
        if (!hasShopLocation || !hasCustomerLocation) {
            return;
        }

        const controller = new AbortController();

        const getRoute = async () => {
            try {
                setRouteError("");

                const url =
                    `https://router.project-osrm.org/route/v1/driving/` +
                    `${shopLng},${shopLat};${customerLng},${customerLat}` +
                    `?overview=full&geometries=geojson`;

                const response = await fetch(url, {
                    signal: controller.signal
                });

                if (!response.ok) {
                    throw new Error("Route service unavailable");
                }

                const data = await response.json();

                if (!data.routes?.length) {
                    throw new Error("No road route found");
                }

                const coordinates =
                    data.routes[0].geometry.coordinates.map(
                        ([longitude, latitude]) => [
                            latitude,
                            longitude
                        ]
                    );

                setRoute(coordinates);

            } catch (error) {
                if (error.name !== "AbortError") {
                    console.error("ROUTE ERROR:", error);
                    setRoute([]);
                    setRouteError("Unable to load the road route.");
                }
            }
        };

        getRoute();

        return () => controller.abort();

    }, [
        hasShopLocation,
        hasCustomerLocation,
        shopLat,
        shopLng,
        customerLat,
        customerLng
    ]);

    if (!hasDeliveryLocation) {
        return (
            <div className="rounded-xl bg-orange-50 p-6 text-center">
                <p className="font-semibold text-gray-700">
                    Waiting for deliveryman location...
                </p>
                <p className="mt-2 text-sm text-gray-500">
                    The live map will appear when location sharing starts.
                </p>
            </div>
        );
    }

    return (
        <div className="w-full space-y-3">

            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-gray-800">
                    Live Delivery Tracking
                </h3>

                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                    ● Live
                </span>
            </div>

            <div className="h-96 w-full overflow-hidden rounded-xl border border-orange-100">

                <MapContainer
                    center={deliveryPosition}
                    zoom={14}
                    scrollWheelZoom={true}
                    className="h-full w-full"
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    <MapUpdater
                        route={visibleRoute}
                        shopPosition={shopPosition}
                        customerPosition={customerPosition}
                    />

                    {/* Restaurant */}
                    {shopPosition && (
                        <Marker
                            position={shopPosition}
                            icon={restaurantIcon}
                        >
                            <Popup>Restaurant / Pickup</Popup>
                        </Marker>
                    )}

                    {/* Customer */}
                    {customerPosition && (
                        <Marker
                            position={customerPosition}
                            icon={customerIcon}
                        >
                            <Popup>Customer / Delivery Destination</Popup>
                        </Marker>
                    )}

                    {/* Road route */}
                    {visibleRoute.length > 0 && (
                        <Polyline
                            positions={visibleRoute}
                            pathOptions={{
                                color: "#ff4d2d",
                                weight: 5,
                                opacity: 0.8
                            }}
                        />
                    )}

                    {/* Live deliveryman */}
                    <Marker
                        position={deliveryPosition}
                        icon={deliveryIcon}
                    >
                        <Popup>Deliveryman — Current Location</Popup>
                    </Marker>

                </MapContainer>
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-gray-600">
                <span>🍽️ Restaurant</span>
                <span>🛵 Deliveryman</span>
                <span>🏠 Customer</span>
                <span className="text-[#ff4d2d]">━ Road Route</span>
            </div>

            {visibleRouteError && (
                <p className="text-sm text-orange-600">
                    {visibleRouteError}
                </p>
            )}

            <p className="text-xs text-gray-500">
                Last updated: {
                    location.updatedAt
                        ? new Date(location.updatedAt).toLocaleTimeString()
                        : "Waiting for update"
                }
            </p>

        </div>
    );
}

export default LiveDeliveryTrackingMap;
