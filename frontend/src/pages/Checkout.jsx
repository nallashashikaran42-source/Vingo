
import { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import { serverUrl } from "../config";
import { clearCart } from "../redux/cartSlice";
import DeliveryLocationMap from "../components/DeliveryLocationMap";

import { FaArrowLeft, FaMapMarkerAlt } from "react-icons/fa";

const loadRazorpayScript = () => new Promise(resolve => {
    if (window.Razorpay) {
        resolve(true);
        return;
    }

    const existingScript = document.querySelector(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );

    if (existingScript) {
        existingScript.addEventListener("load", () => resolve(true), { once: true });
        existingScript.addEventListener("error", () => resolve(false), { once: true });
        return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
});

function Checkout() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const cart = useSelector(state => state.cart.items);

    const { userData, city, state, address } = useSelector(
        state => state.user
    );

    const [formData, setFormData] = useState({
        name: userData?.name || "",
        mobile: userData?.mobile || "",
        address: address || "",
        city: city || "",
        state: state || "",
        pincode: "",
        latitude: null,
        longitude: null
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [paymentMethod, setPaymentMethod] = useState("cod");
    const [paymentStep, setPaymentStep] = useState("checkout");
    const [pendingOrder, setPendingOrder] = useState(null);

    const totalItems = cart.reduce(
        (total, item) => total + item.quantity,
        0
    );

    const totalPrice = cart.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );

    const shopIds = [...new Set(cart.map(item => item.shopId))];
    const hasOneShop = shopIds.length === 1;

    const handleChange = (e) => {
        setFormData(prev => ({
            ...prev,
            [e.target.name]: e.target.value
        }));
    };

    // RECEIVE SELECTED MAP COORDINATES
    const handleLocationChange = ({ latitude, longitude }) => {
        setFormData(prev => ({
            ...prev,
            latitude,
            longitude
        }));

        setError("");
    };

    // PLACE ORDER
    const handlePlaceOrder = async (e) => {
        e.preventDefault();
        setError("");

        if (cart.length === 0) {
            setError("Your cart is empty");
            return;
        }

        if (!hasOneShop) {
            setError("Please order from only one restaurant at a time.");
            return;
        }

        if (
            formData.latitude === null ||
            formData.longitude === null
        ) {
            setError("Please select your delivery location on the map.");
            return;
        }

        try {
            setLoading(true);

            const orderData = {
                shopId: shopIds[0],
                items: cart.map(item => ({
                    itemId: item._id,
                    quantity: item.quantity
                })),
                deliveryAddress: formData,
                paymentMethod
            };

            const result = await axios.post(
                `${serverUrl}/api/order/place-order`,
                orderData,
                { withCredentials: true }
            );

            const createdOrder = result.data.order;

            // COD: ORDER IS PLACED DIRECTLY
            if (paymentMethod === "cod") {
                dispatch(clearCart());

                navigate("/", {
                    state: {
                        orderSuccess: true,
                        orderId: createdOrder._id
                    }
                });

                return;
            }

            // ONLINE PAYMENT: KEEP ORDER PENDING UNTIL RAZORPAY VERIFIES IT
            setPendingOrder(createdOrder);
            setPaymentStep("payment");

        } catch (error) {
            console.log("PLACE ORDER ERROR:", error);

            setError(
                error.response?.data?.message ||
                "Unable to place order. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    // OPEN RAZORPAY CHECKOUT AND VERIFY ITS RESPONSE ON THE SERVER
    const handleRazorpayPayment = async () => {
        if (!pendingOrder?._id) return;

        try {
            setLoading(true);
            setError("");

            const scriptLoaded = await loadRazorpayScript();

            if (!scriptLoaded) {
                throw new Error("Unable to load Razorpay checkout. Please try again.");
            }

            const { data: checkoutOrder } = await axios.post(
                `${serverUrl}/api/order/razorpay/create-order/${pendingOrder._id}`,
                {},
                { withCredentials: true }
            );

            const checkout = new window.Razorpay({
                key: checkoutOrder.keyId,
                amount: checkoutOrder.amount,
                currency: checkoutOrder.currency,
                name: checkoutOrder.name,
                description: checkoutOrder.description,
                order_id: checkoutOrder.order_id,
                prefill: {
                    name: formData.name,
                    email: userData?.email || "",
                    contact: formData.mobile
                },
                theme: { color: "#ff4d2d" },
                modal: {
                    ondismiss: () => setLoading(false)
                },
                handler: async (paymentResponse) => {
                    try {
                        setLoading(true);

                        await axios.post(
                            `${serverUrl}/api/order/razorpay/verify-payment/${pendingOrder._id}`,
                            paymentResponse,
                            { withCredentials: true }
                        );

                        dispatch(clearCart());
                        navigate("/", {
                            state: {
                                orderSuccess: true,
                                orderId: pendingOrder._id,
                                paymentSuccess: true
                            }
                        });
                    } catch (verificationError) {
                        console.error("RAZORPAY VERIFICATION ERROR:", verificationError);
                        setError(
                            verificationError.response?.data?.message ||
                            "Payment was received but could not be verified. Please contact support."
                        );
                    } finally {
                        setLoading(false);
                    }
                }
            });

            checkout.on("payment.failed", (paymentError) => {
                setError(
                    paymentError.error?.description ||
                    "Payment failed. You can try again."
                );
                setLoading(false);
            });

            checkout.open();

        } catch (error) {
            console.error("RAZORPAY CHECKOUT ERROR:", error);

            setError(
                error.response?.data?.message ||
                error.message ||
                "Unable to start Razorpay checkout."
            );
        } finally {
            setLoading(false);
        }
    };

    // EMPTY CART SCREEN
    if (cart.length === 0 && !pendingOrder) {
        return (
            <div className="min-h-screen bg-[#fff9f6] flex flex-col items-center justify-center px-5">
                <h2 className="text-2xl font-bold text-gray-800">
                    Your cart is empty
                </h2>

                <button
                    onClick={() => navigate("/")}
                    className="mt-5 bg-[#ff4d2d] text-white px-6 py-3 rounded-xl"
                >
                    Explore Food
                </button>
            </div>
        );
    }

    // RAZORPAY PAYMENT SCREEN
    if (paymentStep === "payment" && pendingOrder) {
        return (
            <div className="min-h-screen bg-[#fff9f6] px-4 flex items-center justify-center pt-24 pb-12">
                <div className="max-w-md w-full bg-white rounded-3xl p-7 shadow-sm">

                    <button
                        onClick={() => navigate("/my-orders")}
                        className="flex items-center gap-2 text-gray-500 mb-7"
                    >
                        <FaArrowLeft />
                        Back to My Orders
                    </button>

                    <div className="text-center">
                        <div className="w-16 h-16 rounded-full bg-orange-100 text-[#ff4d2d] flex items-center justify-center text-3xl mx-auto">
                            ₹
                        </div>

                        <h1 className="text-2xl font-bold text-gray-800 mt-5">
                            Secure Online Payment
                        </h1>

                        <p className="text-sm text-gray-500 mt-2">
                            Pay with PhonePe, Google Pay, BHIM, Paytm, or another UPI app through Razorpay.
                        </p>
                    </div>

                    <div className="bg-orange-50 rounded-2xl p-5 mt-7">
                        <p className="text-sm text-gray-500">
                            Order ID
                        </p>

                        <p className="font-semibold text-gray-800 break-all">
                            {pendingOrder._id}
                        </p>

                        <div className="border-t border-orange-200 my-4" />

                        <div className="flex justify-between items-center">
                            <span className="text-gray-600">
                                Amount
                            </span>

                            <span className="text-2xl font-bold text-[#ff4d2d]">
                                ₹{pendingOrder.totalAmount}
                            </span>
                        </div>

                        <p className="text-xs text-orange-700 mt-3">
                            Payment status: {pendingOrder.paymentStatus}
                        </p>
                    </div>

                    <div className="mt-7 space-y-3">
                        <button
                            type="button"
                            disabled={loading}
                            onClick={handleRazorpayPayment}
                            className="w-full bg-[#ff4d2d] hover:bg-[#e64323] disabled:bg-gray-300 text-white py-3 rounded-xl font-bold"
                        >
                            {loading
                                ? "Opening Razorpay..."
                                : `Pay ₹${pendingOrder.totalAmount} with Razorpay`}
                        </button>
                    </div>

                    {error && (
                        <p className="text-red-500 text-sm mt-5 text-center">
                            {error}
                        </p>
                    )}

                    <p className="text-xs text-gray-400 text-center mt-6">
                        Your order is confirmed only after Razorpay payment verification.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen w-full bg-[#fff9f6] px-4 md:px-10 pt-28 pb-12">
            <div className="max-w-6xl mx-auto">

                <div className="flex items-center gap-4 mb-8">
                    <button
                        onClick={() => navigate("/cart")}
                        className="p-3 bg-white rounded-xl shadow-sm"
                    >
                        <FaArrowLeft />
                    </button>

                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">
                            Checkout
                        </h1>

                        <p className="text-gray-500">
                            Complete your delivery details
                        </p>
                    </div>
                </div>

                <form onSubmit={handlePlaceOrder}>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">

                        {/* DELIVERY ADDRESS */}
                        <div className="lg:col-span-2 bg-white rounded-3xl p-6 shadow-sm">

                            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-3 mb-6">
                                <FaMapMarkerAlt className="text-[#ff4d2d]" />
                                Delivery Address
                            </h2>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                {[
                                    ["name", "Full Name"],
                                    ["mobile", "Mobile Number"],
                                    ["address", "Full Address"],
                                    ["city", "City"],
                                    ["state", "State"],
                                    ["pincode", "Pincode"]
                                ].map(([name, label]) => (
                                    <div key={name}>
                                        <label className="text-sm font-semibold text-gray-600">
                                            {label}
                                        </label>

                                        <input
                                            type="text"
                                            name={name}
                                            value={formData[name]}
                                            onChange={handleChange}
                                            required
                                            className="w-full mt-2 px-4 py-3 border border-orange-100 rounded-xl outline-none focus:border-[#ff4d2d]"
                                            placeholder={`Enter ${label.toLowerCase()}`}
                                        />
                                    </div>
                                ))}
                            </div>

                            {/* INTERACTIVE DELIVERY MAP */}
                            <div className="mt-7">
                                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-3 mb-3">
                                    <FaMapMarkerAlt className="text-[#ff4d2d]" />
                                    Pin Your Delivery Location
                                </h2>

                                <p className="text-sm text-gray-500 mb-4">
                                    Select your exact delivery location. You can
                                    use your current location or move the marker
                                    manually.
                                </p>
                                <p className="text-red-500 font-bold">MAP TEST</p>
                                <DeliveryLocationMap
                                    initialPosition={
                                        formData.latitude !== null &&
                                            formData.longitude !== null
                                            ? {
                                                latitude: formData.latitude,
                                                longitude: formData.longitude
                                            }
                                            : null
                                    }
                                    onLocationChange={handleLocationChange}
                                />

                                {formData.latitude !== null &&
                                    formData.longitude !== null && (
                                        <p className="text-sm text-green-700 mt-3 font-medium">
                                            <FaMapMarkerAlt className="inline mr-1" />
                                            Delivery coordinates selected successfully.
                                        </p>
                                    )}
                            </div>

                            {/* PAYMENT METHOD */}
                            <div className="mt-8">
                                <h2 className="text-xl font-bold text-gray-800 mb-4">
                                    Payment Method
                                </h2>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                                    <label className={`border rounded-xl p-4 cursor-pointer ${paymentMethod === "cod"
                                            ? "border-[#ff4d2d] bg-orange-50"
                                            : "border-gray-200"
                                        }`}>
                                        <div className="flex items-center gap-3">
                                            <input
                                                type="radio"
                                                name="paymentMethod"
                                                value="cod"
                                                checked={paymentMethod === "cod"}
                                                onChange={() => setPaymentMethod("cod")}
                                            />

                                            <span className="font-semibold text-gray-700">
                                                Cash on Delivery
                                            </span>
                                        </div>

                                        <p className="text-sm text-gray-500 mt-2 ml-6">
                                            Pay when your order arrives.
                                        </p>
                                    </label>

                                    <label className={`border rounded-xl p-4 cursor-pointer ${paymentMethod === "razorpay"
                                            ? "border-[#ff4d2d] bg-orange-50"
                                            : "border-gray-200"
                                        }`}>
                                        <div className="flex items-center gap-3">
                                            <input
                                                type="radio"
                                                name="paymentMethod"
                                                value="razorpay"
                                                checked={paymentMethod === "razorpay"}
                                                onChange={() => setPaymentMethod("razorpay")}
                                            />

                                            <span className="font-semibold text-gray-700">
                                                Pay Online with Razorpay
                                            </span>
                                        </div>

                                        <p className="text-sm text-gray-500 mt-2 ml-6">
                                            PhonePe, Google Pay, and other UPI apps, plus cards and net banking.
                                        </p>
                                    </label>
                                </div>
                            </div>
                        </div>

                        {/* ORDER SUMMARY */}
                        <div className="bg-white rounded-3xl p-6 shadow-sm h-fit">

                            <h2 className="text-xl font-bold text-gray-800 mb-5">
                                Order Summary
                            </h2>

                            <p className="text-sm text-gray-500 mb-4">
                                {cart[0]?.shopName}
                            </p>

                            <div className="space-y-4">
                                {cart.map(item => (
                                    <div
                                        key={item._id}
                                        className="flex justify-between gap-3"
                                    >
                                        <div>
                                            <p className="font-semibold text-gray-700">
                                                {item.name}
                                            </p>

                                            <p className="text-sm text-gray-400">
                                                Qty: {item.quantity}
                                            </p>
                                        </div>

                                        <p className="font-semibold text-gray-800">
                                            ₹{item.price * item.quantity}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="border-t border-gray-100 mt-6 pt-5 space-y-3">

                                <div className="flex justify-between text-gray-500">
                                    <span>Total items</span>
                                    <span>{totalItems}</span>
                                </div>

                                <div className="flex justify-between text-gray-500">
                                    <span>Delivery fee</span>
                                    <span>₹0</span>
                                </div>

                                <div className="flex justify-between text-xl font-bold">
                                    <span>Total</span>
                                    <span className="text-[#ff4d2d]">
                                        ₹{totalPrice}
                                    </span>
                                </div>
                            </div>

                            {error && (
                                <p className="text-red-500 text-sm mt-5">
                                    {error}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={loading || !hasOneShop}
                                className="w-full mt-7 bg-[#ff4d2d] hover:bg-[#e64323] disabled:bg-gray-300 text-white py-3 rounded-xl font-bold"
                            >
                                {loading
                                    ? "Processing..."
                                    : paymentMethod === "razorpay"
                                        ? "Continue to Payment"
                                        : "Place Order"}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default Checkout;
