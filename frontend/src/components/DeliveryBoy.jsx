
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { serverUrl } from "../config";
import socket from "../socket";

function DeliveryBoy() {
  const [availableOrders, setAvailableOrders] = useState([]);
  const [myDeliveries, setMyDeliveries] = useState([]);

  const [earnings, setEarnings] = useState({
    todayDeliveries: 0,
    todayEarnings: 0,
    totalDeliveries: 0,
    totalEarnings: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState("");
  const [otpValues, setOtpValues] = useState({});
  const [otpErrors, setOtpErrors] = useState({});
  const [newOrderNotice, setNewOrderNotice] = useState("");

  const getAvailableOrders = useCallback(async () => {
    try {
      const result = await axios.get(
        `${serverUrl}/api/order/available-orders`,
        { withCredentials: true }
      );

      setAvailableOrders(result.data);
    } catch (error) {
      setError(error.response?.data?.message || "Unable to fetch available orders");
    }
  }, []);

  const getMyDeliveries = useCallback(async () => {
    try {
      const result = await axios.get(
        `${serverUrl}/api/order/my-deliveries`,
        { withCredentials: true }
      );

      setMyDeliveries(result.data);
    } catch (error) {
      setError(error.response?.data?.message || "Unable to fetch your deliveries");
    }
  }, []);

  const getEarnings = useCallback(async () => {
    try {
      const result = await axios.get(
        `${serverUrl}/api/order/deliveryman-earnings`,
        { withCredentials: true }
      );

      setEarnings(result.data);
    } catch (error) {
      setError(error.response?.data?.message || "Unable to fetch earnings");
    }
  }, []);

  const refreshDashboard = useCallback(async () => {
    try {
      await Promise.all([
        getAvailableOrders(),
        getMyDeliveries(),
        getEarnings()
      ]);
    } finally {
      setLoading(false);
    }
  }, [getAvailableOrders, getEarnings, getMyDeliveries]);

  // INITIAL DASHBOARD LOAD
  useEffect(() => {
    refreshDashboard();
  }, [refreshDashboard]);

  // REAL-TIME AVAILABLE ORDER NOTIFICATIONS
  useEffect(() => {
    const handleNewAvailableOrder = (data) => {
      console.log("NEW AVAILABLE ORDER:", data);

      setNewOrderNotice(
        data.message || "A new order is available for delivery!"
      );

      refreshDashboard();
    };

    socket.on("new-available-order", handleNewAvailableOrder);

    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.off("new-available-order", handleNewAvailableOrder);

      if (socket.connected) {
        socket.disconnect();
      }
    };
  }, [refreshDashboard]);

  // LIVE DELIVERYMAN LOCATION SHARING
  useEffect(() => {
    const activeOrders = myDeliveries.filter(
      order =>
        order.deliveryStatus === "picked up" &&
        order.orderStatus === "out for delivery"
    );

    if (activeOrders.length === 0) {
      return;
    }

    if (!navigator.geolocation) {
      return;
    }

    const latestLocations = {};
    const watchIds = [];

    const handleConnect = () => {
      Object.entries(latestLocations).forEach(([orderId, location]) => {
        socket.emit("delivery-location-update", {
          orderId,
          ...location
        });
      });
    };

    socket.on("connect", handleConnect);

    activeOrders.forEach(order => {
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          };

          latestLocations[order._id] = location;

          if (socket.connected) {
            socket.emit("delivery-location-update", {
              orderId: order._id,
              ...location
            });
          }
        },
        (error) => {
          console.error("DELIVERY GPS ERROR:", error.message);
          setError(
            "Location access is unavailable. Please enable location permission."
          );
        },
        {
          enableHighAccuracy: true,
          maximumAge: 3000,
          timeout: 15000
        }
      );

      watchIds.push(watchId);
    });

    return () => {
      watchIds.forEach(id => {
        navigator.geolocation.clearWatch(id);
      });

      socket.off("connect", handleConnect);
    };
  }, [myDeliveries]);

  const handleAcceptOrder = async (orderId) => {
    try {
      setProcessingId(orderId);
      setError("");

      const result = await axios.put(
        `${serverUrl}/api/order/accept-order/${orderId}`,
        {},
        { withCredentials: true }
      );

      alert(result.data.message);
      await refreshDashboard();

    } catch (error) {
      setError(error.response?.data?.message || "Unable to accept this order");
    } finally {
      setProcessingId("");
    }
  };

  const handleOtpChange = (orderId, value) => {
    const cleanedValue = value.replace(/\D/g, "").slice(0, 6);

    setOtpValues(prev => ({
      ...prev,
      [orderId]: cleanedValue
    }));

    setOtpErrors(prev => ({
      ...prev,
      [orderId]: ""
    }));
  };

  const handleDeliveryStatus = async (orderId, status) => {
    const otp = otpValues[orderId] || "";

    if (status === "delivered" && !/^\d{6}$/.test(otp)) {
      setOtpErrors(prev => ({
        ...prev,
        [orderId]: "Enter the customer's 6-digit delivery OTP."
      }));
      return;
    }

    try {
      setProcessingId(orderId);
      setError("");

      const result = await axios.put(
        `${serverUrl}/api/order/update-delivery-status/${orderId}`,
        {
          deliveryStatus: status,
          ...(status === "delivered" && { otp })
        },
        { withCredentials: true }
      );

      if (status === "delivered") {
        setOtpValues(prev => ({
          ...prev,
          [orderId]: ""
        }));

        setOtpErrors(prev => ({
          ...prev,
          [orderId]: ""
        }));

        alert(
          `${result.data.message}\n\n` +
          `Road Distance: ${result.data.distance} KM\n` +
          `Your Earnings: ₹${result.data.earning}`
        );
      } else {
        alert(result.data.message);
      }

      await refreshDashboard();

    } catch (error) {
      const responseData = error.response?.data;

      if (status === "delivered") {
        setOtpErrors(prev => ({
          ...prev,
          [orderId]: responseData?.remainingAttempts !== undefined
            ? `${responseData.message}. Remaining attempts: ${responseData.remainingAttempts}`
            : responseData?.message || "Unable to verify OTP"
        }));
      } else {
        setError(responseData?.message || "Unable to update delivery status");
      }
    } finally {
      setProcessingId("");
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  };

  const activeDeliveries = myDeliveries.filter(
    order => order.deliveryStatus !== "delivered"
  );

  const completedDeliveries = myDeliveries.filter(
    order => order.deliveryStatus === "delivered"
  );

  if (loading) {
    return (
      <div className="w-full min-h-[70vh] flex items-center justify-center">
        <p className="text-lg font-semibold text-[#ff4d2d]">
          Loading your dashboard...
        </p>
      </div>
    );
  }

  const hasActiveDelivery = myDeliveries.some(
    order =>
      order.deliveryStatus === "picked up" &&
      order.orderStatus === "out for delivery"
  );
  const locationError =
    hasActiveDelivery && !navigator.geolocation
      ? "Your browser does not support location sharing."
      : "";

  return (
    <div className="w-full max-w-7xl px-4 md:px-8 py-8">

      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">
            Delivery Dashboard
          </h1>
          <p className="text-gray-500 mt-2">
            Manage your deliveries with Vingo.
          </p>
        </div>

        <button
          onClick={refreshDashboard}
          className="bg-[#ff4d2d] text-white px-5 py-3 rounded-xl font-semibold hover:bg-[#e64323]"
        >
          Refresh Dashboard
        </button>
      </div>

      {(error || locationError) && (
        <div className="bg-red-100 text-red-600 p-4 rounded-xl mb-6">
          {error || locationError}
        </div>
      )}

      {/* NEW ORDER NOTIFICATION */}
      {newOrderNotice && (
        <div className="bg-orange-50 border border-orange-200 text-[#e64323] p-4 rounded-xl mb-6 flex justify-between items-center gap-3">
          <p className="font-semibold">
            🔔 {newOrderNotice}
          </p>

          <button
            onClick={() => setNewOrderNotice("")}
            className="font-bold text-gray-500 hover:text-gray-800"
          >
            ✕
          </button>
        </div>
      )}

      {/* EARNINGS STATISTICS */}
      <h2 className="text-2xl font-bold text-gray-800 mb-5">
        Earnings Overview
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-orange-100">
          <p className="text-gray-500">Today's Deliveries</p>
          <h2 className="text-3xl font-bold text-blue-600 mt-2">
            {earnings.todayDeliveries}
          </h2>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-orange-100">
          <p className="text-gray-500">Today's Earnings</p>
          <h2 className="text-3xl font-bold text-green-600 mt-2">
            ₹{earnings.todayEarnings}
          </h2>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-orange-100">
          <p className="text-gray-500">Total Deliveries</p>
          <h2 className="text-3xl font-bold text-[#ff4d2d] mt-2">
            {earnings.totalDeliveries}
          </h2>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-orange-100">
          <p className="text-gray-500">Total Earnings</p>
          <h2 className="text-3xl font-bold text-green-600 mt-2">
            ₹{earnings.totalEarnings}
          </h2>
        </div>

      </div>

      {/* ORDER STATISTICS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-10">

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-orange-100">
          <p className="text-gray-500">Available Orders</p>
          <h2 className="text-3xl font-bold text-[#ff4d2d] mt-2">
            {availableOrders.length}
          </h2>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-orange-100">
          <p className="text-gray-500">Active Deliveries</p>
          <h2 className="text-3xl font-bold text-blue-600 mt-2">
            {activeDeliveries.length}
          </h2>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-orange-100">
          <p className="text-gray-500">Completed Deliveries</p>
          <h2 className="text-3xl font-bold text-green-600 mt-2">
            {completedDeliveries.length}
          </h2>
        </div>

      </div>

      {/* AVAILABLE ORDERS */}
      <section className="mb-12">
        <h2 className="text-2xl font-bold text-gray-800 mb-5">
          Available Orders
        </h2>

        {availableOrders.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center shadow-sm">
            <h3 className="text-lg font-semibold text-gray-700">
              No available orders
            </h3>
            <p className="text-gray-500 mt-2">
              New delivery orders will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {availableOrders.map(order => (
              <div
                key={order._id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5"
              >
                <div className="flex justify-between items-start gap-3 mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-800">
                      {order.shop?.name || "Restaurant"}
                    </h3>
                    <p className="text-sm text-gray-500">
                      Order #{order._id.slice(-8)}
                    </p>
                  </div>

                  <span className="bg-orange-100 text-orange-600 px-3 py-1 rounded-full text-xs font-semibold">
                    Available
                  </span>
                </div>

                <div className="space-y-2 text-sm text-gray-600">
                  <p><strong>Customer:</strong> {order.deliveryAddress?.name}</p>
                  <p><strong>Mobile:</strong> {order.deliveryAddress?.mobile}</p>
                  <p><strong>Restaurant:</strong> {order.shop?.address || "Not available"}</p>
                  <p>
                    <strong>Delivery Address:</strong>{" "}
                    {order.deliveryAddress?.address}, {order.deliveryAddress?.city},{" "}
                    {order.deliveryAddress?.state} - {order.deliveryAddress?.pincode}
                  </p>
                  <p><strong>Placed:</strong> {formatDate(order.createdAt)}</p>
                </div>

                <div className="border-t my-4 pt-4">
                  <h4 className="font-semibold text-gray-800 mb-3">
                    Order Items
                  </h4>

                  {order.items?.map((item, index) => (
                    <div key={index} className="flex justify-between text-sm text-gray-600 mb-2">
                      <span>{item.name} × {item.quantity}</span>
                      <span>₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between items-center mb-4">
                  <span className="font-semibold text-gray-700">Order Total</span>
                  <span className="text-xl font-bold text-[#ff4d2d]">
                    ₹{order.totalAmount}
                  </span>
                </div>

                <button
                  disabled={processingId === order._id}
                  onClick={() => handleAcceptOrder(order._id)}
                  className="w-full bg-[#ff4d2d] text-white py-3 rounded-xl font-semibold hover:bg-[#e64323] disabled:opacity-50"
                >
                  {processingId === order._id ? "Accepting..." : "Accept Order"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MY ACTIVE DELIVERIES */}
      <section className="mb-12">
        <h2 className="text-2xl font-bold text-gray-800 mb-5">
          My Active Deliveries
        </h2>

        {activeDeliveries.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center shadow-sm">
            <p className="text-gray-500">
              You don't have any active deliveries.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {activeDeliveries.map(order => (
              <div
                key={order._id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5"
              >
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-lg text-gray-800">
                    {order.shop?.name}
                  </h3>
                  <span className="bg-blue-100 text-blue-600 px-3 py-1 rounded-full text-xs font-semibold capitalize">
                    {order.deliveryStatus}
                  </span>
                </div>

                <div className="space-y-2 text-sm text-gray-600">
                  <p><strong>Customer:</strong> {order.deliveryAddress?.name}</p>
                  <p><strong>Mobile:</strong> {order.deliveryAddress?.mobile}</p>
                  <p>
                    <strong>Address:</strong> {order.deliveryAddress?.address},{" "}
                    {order.deliveryAddress?.city}, {order.deliveryAddress?.state} -{" "}
                    {order.deliveryAddress?.pincode}
                  </p>
                  <p><strong>Order ID:</strong> {order._id.slice(-8)}</p>
                </div>

                <div className="border-t my-4 pt-4">
                  <h4 className="font-semibold mb-3">Items</h4>
                  {order.items?.map((item, index) => (
                    <p key={index} className="text-sm text-gray-600 mb-2">
                      {item.name} × {item.quantity}
                    </p>
                  ))}
                </div>

                <p className="font-bold text-[#ff4d2d] mb-4">
                  Total: ₹{order.totalAmount}
                </p>

                {order.deliveryStatus === "accepted" && (
                  <button
                    disabled={processingId === order._id}
                    onClick={() => handleDeliveryStatus(order._id, "picked up")}
                    className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-50"
                  >
                    {processingId === order._id ? "Updating..." : "Mark as Picked Up"}
                  </button>
                )}

                {order.deliveryStatus === "picked up" && (
                  <div className="space-y-3">
                    <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
                      <h4 className="font-semibold text-gray-800">
                        Verify Customer Delivery OTP
                      </h4>

                      <p className="text-sm text-gray-600 mt-1">
                        Ask the customer for their six-digit OTP before completing delivery.
                      </p>

                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        placeholder="Enter 6-digit OTP"
                        value={otpValues[order._id] || ""}
                        onChange={(e) =>
                          handleOtpChange(order._id, e.target.value)
                        }
                        className="w-full mt-3 px-4 py-3 border border-gray-300 rounded-xl outline-none focus:border-[#ff4d2d] text-center text-xl tracking-[0.4em] font-bold"
                      />

                      {otpErrors[order._id] && (
                        <p className="text-sm text-red-600 mt-2">
                          {otpErrors[order._id]}
                        </p>
                      )}
                    </div>

                    <button
                      disabled={
                        processingId === order._id ||
                        (otpValues[order._id] || "").length !== 6
                      }
                      onClick={() =>
                        handleDeliveryStatus(order._id, "delivered")
                      }
                      className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 disabled:opacity-50"
                    >
                      {processingId === order._id
                        ? "Verifying OTP..."
                        : "Verify OTP & Complete Delivery"}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* COMPLETED DELIVERIES */}
      <section className="mb-10">
        <h2 className="text-2xl font-bold text-gray-800 mb-5">
          Completed Deliveries
        </h2>

        {completedDeliveries.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center shadow-sm">
            <p className="text-gray-500">No completed deliveries yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {completedDeliveries.map(order => (
              <div
                key={order._id}
                className="bg-white rounded-2xl shadow-sm border border-green-100 p-5"
              >
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-bold text-gray-800">
                    {order.shop?.name}
                  </h3>
                  <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-semibold">
                    Delivered
                  </span>
                </div>

                <p className="text-sm text-gray-600">
                  Customer: {order.deliveryAddress?.name}
                </p>

                <p className="text-sm text-gray-600 mt-2">
                  Order ID: {order._id.slice(-8)}
                </p>

                <p className="text-sm text-gray-600 mt-2">
                  Delivered: {order.deliveredAt ? formatDate(order.deliveredAt) : "Not available"}
                </p>

                <div className="bg-green-50 rounded-xl p-4 mt-4 space-y-2">
                  <p className="text-sm text-gray-700">
                    <strong>Road Distance:</strong>{" "}
                    {order.deliveryDistanceKm ?? "Not recorded"} KM
                  </p>

                  <p className="text-lg font-bold text-green-700">
                    Earnings: ₹{order.deliveryEarning ?? 0}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
}

export default DeliveryBoy;
