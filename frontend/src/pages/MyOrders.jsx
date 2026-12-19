
import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
    FaArrowLeft,
    FaBoxOpen,
    FaUtensils,
    FaShieldAlt
} from "react-icons/fa";
import { serverUrl } from "../config";
import socket from "../socket";
import LiveDeliveryTrackingMap from "../components/LiveDeliveryTrackingMap";

const trackingSteps = [
    "pending",
    "confirmed",
    "preparing",
    "out for delivery",
    "delivered"
];

function OrderTracker({ status }) {
    const currentIndex = trackingSteps.indexOf(
        status?.toLowerCase()
    );

    if (status?.toLowerCase() === "cancelled") {
        return (
            <div className="mt-5 rounded-xl bg-red-50 p-4 text-center">
                <p className="font-bold text-red-600">
                    Order Cancelled
                </p>
                <p className="mt-1 text-sm text-red-500">
                    This order has been cancelled.
                </p>
            </div>
        );
    }

    return (
        <div className="mt-6 rounded-xl bg-orange-50/60 p-4">
            <h3 className="mb-5 font-bold text-gray-800">
                Order Tracking
            </h3>

            <div className="flex items-start">
                {trackingSteps.map((step, index) => {
                    const completed = index <= currentIndex;

                    return (
                        <div
                            key={step}
                            className="relative flex flex-1 flex-col items-center"
                        >
                            {index !== trackingSteps.length - 1 && (
                                <div
                                    className={`absolute left-1/2 top-3 h-1 w-full ${index < currentIndex
                                            ? "bg-green-500"
                                            : "bg-gray-200"
                                        }`}
                                />
                            )}

                            <div
                                className={`z-10 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${completed
                                        ? "bg-green-500 text-white"
                                        : "bg-gray-200 text-gray-500"
                                    }`}
                            >
                                {completed ? "✓" : index + 1}
                            </div>

                            <p
                                className={`mt-2 text-center text-[10px] font-medium capitalize sm:text-xs ${completed
                                        ? "text-green-700"
                                        : "text-gray-400"
                                    }`}
                            >
                                {step}
                            </p>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function DeliveryOtp({ order }) {
    if (
        order.orderStatus?.toLowerCase() === "delivered" ||
        order.orderStatus?.toLowerCase() === "cancelled"
    ) {
        return null;
    }

    return (
        <div className="mx-5 mt-5 rounded-xl border border-orange-200 bg-orange-50 p-5">
            <div className="flex items-center gap-2">
                <FaShieldAlt className="text-xl text-[#ff4d2d]" />

                <h3 className="font-bold text-gray-800">
                    Delivery Verification OTP
                </h3>
            </div>

            {order.deliveryOtp ? (
                <>
                    <p className="mt-2 text-sm text-gray-600">
                        Share this OTP with your delivery partner when
                        your order arrives.
                    </p>

                    <div className="mt-4 flex justify-center">
                        <div className="rounded-xl border-2 border-dashed border-[#ff4d2d] bg-white px-8 py-3">
                            <p className="text-3xl font-extrabold tracking-[10px] text-[#ff4d2d]">
                                {order.deliveryOtp}
                            </p>
                        </div>
                    </div>

                    <p className="mt-3 text-center text-xs text-gray-500">
                        Keep this code private until your food is delivered.
                    </p>
                </>
            ) : (
                <p className="mt-2 text-sm text-gray-500">
                    OTP is unavailable for this order.
                </p>
            )}
        </div>
    );
}

function MyOrders() {
    const navigate = useNavigate();

    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [deliveryLocations, setDeliveryLocations] = useState({});
    const [reloadCount, setReloadCount] = useState(0);

    useEffect(() => {
        const loadMyOrders = async () => {
            try {
                const result = await axios.get(
                    `${serverUrl}/api/order/my-orders`,
                    { withCredentials: true }
                );

                const orderData = Array.isArray(result.data)
                    ? result.data
                    : result.data.orders || [];

                setError("");
                setOrders(orderData);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load your orders."
                );
            } finally {
                setLoading(false);
            }
        };

        loadMyOrders();
    }, [reloadCount]);


    // LIVE CUSTOMER DELIVERY TRACKING + ORDER STATUS UPDATES
    useEffect(() => {
        const activeOrders = orders.filter(
            order =>
                order.deliveryStatus === "picked up" &&
                order.orderStatus === "out for delivery"
        );

        const joinTrackingRooms = () => {
            activeOrders.forEach(order => {
                socket.emit("join-order-tracking", {
                    orderId: order._id
                });
            });
        };

        // Receive deliveryman's live location
        const handleDeliveryLocation = (location) => {
            setDeliveryLocations(prev => ({
                ...prev,
                [location.orderId]: location
            }));
        };

        // Receive real-time order status updates
        const handleOrderStatusUpdate = (data) => {
            console.log("ORDER STATUS UPDATED:", data);

            setOrders(prev =>
                prev.map(order =>
                    String(order._id) === String(data.orderId)
                        ? {
                            ...order,
                            orderStatus: data.orderStatus
                        }
                        : order
                )
            );
        };

        socket.on("connect", joinTrackingRooms);
        socket.on("delivery-location", handleDeliveryLocation);
        socket.on("order-status-updated", handleOrderStatusUpdate);

        socket.connect();

        if (socket.connected) {
            joinTrackingRooms();
        }

        return () => {
            socket.off("connect", joinTrackingRooms);
            socket.off("delivery-location", handleDeliveryLocation);
            socket.off("order-status-updated", handleOrderStatusUpdate);

            if (socket.connected) {
                socket.disconnect();
            }
        };
    }, [orders]);

    const getStatusStyle = (status) => {
        switch (status?.toLowerCase()) {
            case "delivered":
                return "bg-green-100 text-green-700";
            case "cancelled":
                return "bg-red-100 text-red-700";
            case "out for delivery":
                return "bg-blue-100 text-blue-700";
            case "preparing":
                return "bg-orange-100 text-orange-700";
            case "confirmed":
                return "bg-purple-100 text-purple-700";
            default:
                return "bg-yellow-100 text-yellow-700";
        }
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    return (
        <div className="min-h-screen w-full bg-[#fff9f6] px-4 py-8 md:px-10">
            <div className="mx-auto max-w-5xl">

                <button
                    onClick={() => navigate("/")}
                    className="mb-6 flex items-center gap-2 text-gray-600 hover:text-[#ff4d2d]"
                >
                    <FaArrowLeft />
                    Back to Home
                </button>

                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-800">
                        My Orders
                    </h1>
                    <p className="mt-2 text-gray-500">
                        Track and manage all your food orders.
                    </p>
                </div>

                {loading ? (
                    <div className="py-20 text-center text-gray-500">
                        Loading your orders...
                    </div>
                ) : error ? (
                    <div className="rounded-xl bg-red-50 p-5 text-center text-red-600">
                        {error}
                        <button
                            onClick={() => {
                                setLoading(true);
                                setReloadCount(count => count + 1);
                            }}
                            className="ml-3 font-semibold underline"
                        >
                            Retry
                        </button>
                    </div>
                ) : orders.length === 0 ? (
                    <div className="rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
                        <FaBoxOpen className="mx-auto mb-4 text-5xl text-gray-300" />

                        <h2 className="text-xl font-bold text-gray-700">
                            No orders yet!
                        </h2>

                        <p className="mt-2 text-gray-500">
                            Your delicious food orders will appear here.
                        </p>

                        <button
                            onClick={() => navigate("/")}
                            className="mt-6 rounded-lg bg-[#ff4d2d] px-6 py-3 font-semibold text-white hover:bg-[#e64323]"
                        >
                            Explore Restaurants
                        </button>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {orders.map((order) => (
                            <div
                                key={order._id}
                                className="overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 p-5">
                                    <div>
                                        <h2 className="text-lg font-bold text-gray-800">
                                            {order.shop?.name || "Restaurant"}
                                        </h2>

                                        <p className="mt-1 text-sm text-gray-500">
                                            Order #{order._id.slice(-8).toUpperCase()}
                                        </p>

                                        <p className="mt-1 text-xs text-gray-400">
                                            {formatDate(order.createdAt)}
                                        </p>
                                    </div>

                                    <span
                                        className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${getStatusStyle(order.orderStatus)}`}
                                    >
                                        {order.orderStatus}
                                    </span>
                                </div>

                                <div className="space-y-4 p-5">
                                    {order.items?.map((item, index) => (
                                        <div
                                            key={item.item || index}
                                            className="flex items-center gap-4"
                                        >
                                            <img
                                                src={item.image}
                                                alt={item.name}
                                                className="h-16 w-16 rounded-xl object-cover"
                                            />

                                            <div className="min-w-0 flex-1">
                                                <h3 className="font-semibold text-gray-800">
                                                    {item.name}
                                                </h3>

                                                <p className="text-sm text-gray-500">
                                                    Quantity: {item.quantity}
                                                </p>
                                            </div>

                                            <p className="font-semibold text-gray-700">
                                                ₹{item.price * item.quantity}
                                            </p>
                                        </div>
                                    ))}
                                </div>

                                <div className="px-5">
                                    <OrderTracker status={order.orderStatus} />
                                </div>
                                {/* LIVE DELIVERYMAN TRACKING */}
                                {order.deliveryStatus === "picked up" &&
                                    order.orderStatus === "out for delivery" && (
                                        <div className="mx-5 mt-5 rounded-2xl border border-orange-100 bg-white p-4">
                                        <LiveDeliveryTrackingMap
                                            location={deliveryLocations[order._id]}
                                            shopLocation={order.shop?.location}
                                            customerLocation={order.deliveryAddress}
                                        />
                                        </div>
                                    )}

                                <DeliveryOtp order={order} />

                                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 bg-orange-50/50 p-5">
                                    <div>
                                        <p className="text-sm text-gray-500">
                                            Payment: Cash on Delivery
                                        </p>
                                        <p className="mt-1 text-sm text-gray-500">
                                            Payment status: {order.paymentStatus}
                                        </p>
                                    </div>

                                    <div className="text-right">
                                        <p className="text-sm text-gray-500">
                                            Total Amount
                                        </p>
                                        <p className="text-xl font-bold text-[#ff4d2d]">
                                            ₹{order.totalAmount}
                                        </p>
                                    </div>
                                </div>

                                <div className="px-5 pb-5 pt-3">
                                    <div className="flex items-start gap-2 text-sm text-gray-500">
                                        <FaUtensils className="mt-1 shrink-0 text-[#ff4d2d]" />
                                        <p>
                                            Delivery to: {order.deliveryAddress?.address},
                                            {" "}{order.deliveryAddress?.city},
                                            {" "}{order.deliveryAddress?.state}
                                            {" - "}{order.deliveryAddress?.pincode}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default MyOrders;
