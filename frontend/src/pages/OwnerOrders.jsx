
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
    FaArrowLeft,
    FaBoxOpen,
    FaPhone,
    FaLocationDot,
} from "react-icons/fa6";
import { serverUrl } from "../config";
import socket from "../socket";

function OwnerOrders() {
    const navigate = useNavigate();

    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedStatus, setSelectedStatus] = useState({});
    const [updatingId, setUpdatingId] = useState(null);
    const [newOrderNotification, setNewOrderNotification] = useState(null);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const playNotificationSound = useCallback(() => {
        if (!soundEnabled) return;

        const audioContext = new (
            window.AudioContext || window.webkitAudioContext
        )();

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(880, audioContext.currentTime);

        gain.gain.setValueAtTime(0.2, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + 0.5
        );

        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.5);

        oscillator.onended = () => audioContext.close();
    }, [soundEnabled]);
    const statuses = [
        "confirmed",
        "preparing",
        "out for delivery",
        "delivered",
        "cancelled"
    ];

    const getOrders = useCallback(async (silent = false) => {
        try {
            const result = await axios.get(
                `${serverUrl}/api/order/shop-orders`,
                { withCredentials: true }
            );

            const orderData = Array.isArray(result.data)
                ? result.data
                : result.data.orders || [];

            setError("");
            setOrders(orderData);

            const statusData = {};
            orderData.forEach(order => {
                statusData[order._id] = order.orderStatus;
            });

            setSelectedStatus(statusData);
        } catch (err) {
            setError(
                err.response?.data?.message || "Unable to load orders."
            );
        } finally {
            if (!silent) setLoading(false);
        }
    }, []);

    const handleRefresh = () => {
        setLoading(true);
        getOrders();
    };

    useEffect(() => {
        let isMounted = true;

        const loadInitialOrders = async () => {
            try {
                const result = await axios.get(
                    `${serverUrl}/api/order/shop-orders`,
                    { withCredentials: true }
                );

                if (!isMounted) return;

                const orderData = Array.isArray(result.data)
                    ? result.data
                    : result.data.orders || [];
                const statusData = {};

                orderData.forEach(order => {
                    statusData[order._id] = order.orderStatus;
                });

                setError("");
                setOrders(orderData);
                setSelectedStatus(statusData);
            } catch (err) {
                if (isMounted) {
                    setError(
                        err.response?.data?.message || "Unable to load orders."
                    );
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        loadInitialOrders();

        const handleNewOrder = (data) => {
            console.log("NEW ORDER RECEIVED:", data);

            setNewOrderNotification({
                orderId: data.orderId,
                message: data.message || "You received a new order!"
            });

            playNotificationSound();

            getOrders(true);
        };

        socket.on("new-order", handleNewOrder);

        if (!socket.connected) {
            socket.connect();
        }

        return () => {
            isMounted = false;
            socket.off("new-order", handleNewOrder);
        };
    }, [getOrders, playNotificationSound]);
    const updateStatus = async (orderId) => {
        const newStatus = selectedStatus[orderId];
      

        if (!newStatus) return;

        try {
            setUpdatingId(orderId);

            await axios.put(
                `${serverUrl}/api/order/update-status/${orderId}`,
                { orderStatus: newStatus },
                { withCredentials: true }
            );

            setOrders(prev =>
                prev.map(order =>
                    order._id === orderId
                        ? { ...order, orderStatus: newStatus }
                        : order
                )
            );

            alert("Order status updated successfully!");
        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to update order status."
            );

            getOrders();
        } finally {
            setUpdatingId(null);
        }
    };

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
            <div className="mx-auto max-w-6xl">
                {newOrderNotification && (
                    <div className="fixed right-5 top-5 z-1000 w-[calc(100%-40px)] max-w-sm animate-bounce rounded-2xl border border-orange-200 bg-white p-5 shadow-2xl">

                        <div className="flex items-start gap-3">

                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-orange-100 text-2xl">
                                🔔
                            </div>

                            <div className="min-w-0 flex-1">
                                <h3 className="font-bold text-gray-800">
                                    New Order Received!
                                </h3>

                                <p className="mt-1 text-sm text-gray-600">
                                    {newOrderNotification.message}
                                </p>

                                <p className="mt-2 text-xs font-semibold text-[#ff4d2d]">
                                    Order #{newOrderNotification.orderId.slice(-8).toUpperCase()}
                                </p>

                                <button
                                    onClick={() => {
                                        setNewOrderNotification(null);
                                    }}
                                    className="mt-3 rounded-lg bg-[#ff4d2d] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e64323]"
                                >
                                    Got it
                                </button>
                                <button
                                    onClick={() => setSoundEnabled(prev => !prev)}
                                    className="ml-2 text-xs font-semibold text-gray-600 underline"
                                >
                                    {soundEnabled ? "Mute Sound" : "Enable Sound"}
                                </button>
                            </div>

                            <button
                                onClick={() => setNewOrderNotification(null)}
                                className="text-gray-400 hover:text-gray-700"
                                aria-label="Close notification"
                            >
                                ✕
                            </button>

                        </div>
                    </div>
                )}

                <button
                    onClick={() => navigate("/")}
                    className="mb-6 flex items-center gap-2 text-gray-600 hover:text-[#ff4d2d]"
                >
                    <FaArrowLeft />
                    Back to Dashboard
                </button>

                <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">
                            Owner Orders
                        </h1>
                        <p className="mt-2 text-gray-500">
                            Manage customer orders from your restaurant.
                        </p>
                    </div>

                    <button
          onClick={handleRefresh}
                        className="rounded-lg bg-[#ff4d2d] px-5 py-2.5 font-semibold text-white hover:bg-[#e64323]"
                    >
                        Refresh Orders
                    </button>
                </div>

                {loading ? (
                    <div className="py-20 text-center text-gray-500">
                        Loading orders...
                    </div>
                ) : error ? (
                    <div className="rounded-xl bg-red-50 p-5 text-center text-red-600">
                        {error}
                        <button
                            onClick={getOrders}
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
                            New customer orders will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {orders.map(order => {
                            const isFinal =
                                order.orderStatus === "delivered" ||
                                order.orderStatus === "cancelled";

                            return (
                                <div
                                    key={order._id}
                                    className="overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 p-5">
                                        <div>
                                            <h2 className="text-lg font-bold text-gray-800">
                                                Order #{order._id.slice(-8).toUpperCase()}
                                            </h2>

                                            <p className="mt-1 text-sm text-gray-500">
                                                {formatDate(order.createdAt)}
                                            </p>
                                        </div>

                                        <span
                                            className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${getStatusStyle(order.orderStatus)}`}
                                        >
                                            {order.orderStatus}
                                        </span>
                                    </div>

                                    <div className="grid gap-6 p-5 md:grid-cols-2">
                                        <div>
                                            <h3 className="mb-3 font-bold text-gray-800">
                                                Customer Details
                                            </h3>

                                            <p className="font-semibold text-gray-700">
                                                {order.user?.name || "Customer"}
                                            </p>

                                            <p className="mt-2 flex items-center gap-2 text-sm text-gray-500">
                                                <FaPhone className="text-[#ff4d2d]" />
                                                {order.user?.mobile || "Not available"}
                                            </p>

                                            <p className="mt-2 flex items-start gap-2 text-sm text-gray-500">
                                                <FaLocationDot className="mt-1 shrink-0 text-[#ff4d2d]" />
                                                <span>
                                                    {order.deliveryAddress?.address},
                                                    {" "}{order.deliveryAddress?.city},
                                                    {" "}{order.deliveryAddress?.state}
                                                    {" - "}{order.deliveryAddress?.pincode}
                                                </span>
                                            </p>
                                        </div>

                                        <div>
                                            <h3 className="mb-3 font-bold text-gray-800">
                                                Ordered Items
                                            </h3>

                                            <div className="space-y-3">
                                                {order.items?.map((item, index) => (
                                                    <div
                                                        key={item.item || index}
                                                        className="flex items-center gap-3"
                                                    >
                                                        <img
                                                            src={item.image}
                                                            alt={item.name}
                                                            className="h-12 w-12 rounded-lg object-cover"
                                                        />

                                                        <div className="min-w-0 flex-1">
                                                            <p className="font-semibold text-gray-700">
                                                                {item.name}
                                                            </p>
                                                            <p className="text-xs text-gray-500">
                                                                Qty: {item.quantity}
                                                            </p>
                                                        </div>

                                                        <p className="font-semibold text-gray-700">
                                                            ₹{item.price * item.quantity}
                                                        </p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-100 bg-orange-50/50 p-5">
                                        <div>
                                            <p className="text-sm text-gray-500">
                                                Payment: Cash on Delivery
                                            </p>
                                            <p className="mt-1 text-xl font-bold text-[#ff4d2d]">
                                                Total: ₹{order.totalAmount}
                                            </p>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            {isFinal ? (
                                                <span className="text-sm font-semibold text-gray-500">
                                                    Order completed
                                                </span>
                                            ) : (
                                                <>
                                                        <select
                                                            value={selectedStatus[order._id] || order.orderStatus}
                                                            onChange={(e) => {
                                                

                                                                setSelectedStatus(prev => ({
                                                                    ...prev,
                                                                    [order._id]: e.target.value
                                                                }));
                                                            }}
                                                            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#ff4d2d]"
                                                        >
                                                            <option value="pending" disabled>
                                                                Pending
                                                            </option>

                                                            {statuses.map(status => (
                                                                <option key={status} value={status}>
                                                                    {status.charAt(0).toUpperCase() + status.slice(1)}
                                                                </option>
                                                            ))}
                                                        </select>

                                                        <button
                                                            onClick={() => updateStatus(order._id)}
                                                            disabled={updatingId === order._id}
                                                            className="rounded-lg bg-[#ff4d2d] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e64323] disabled:cursor-not-allowed disabled:opacity-50"
                                                        >
                                                            {updatingId === order._id ? "Updating..." : "Update Status"}
                                                        </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

export default OwnerOrders;
