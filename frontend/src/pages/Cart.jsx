
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { changeQuantity, clearCart } from "../redux/cartSlice";
import { FaPlus, FaMinus, FaTrash, FaArrowLeft } from "react-icons/fa";

function Cart() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const cart = useSelector(state => state.cart.items);

    const totalItems = cart.reduce(
        (total, item) => total + item.quantity,
        0
    );

    const totalPrice = cart.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );

    return (
        <div className="min-h-screen w-full bg-[#fff9f6] px-4 md:px-10 pt-28 pb-12">

            <div className="max-w-5xl mx-auto">

                {/* Heading */}
                <div className="flex items-center gap-4 mb-8">
                    <button
                        onClick={() => navigate("/")}
                        className="p-3 bg-white rounded-xl shadow-sm text-gray-700"
                    >
                        <FaArrowLeft />
                    </button>

                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">
                            Your Cart
                        </h1>
                        <p className="text-gray-500 mt-1">
                            {totalItems} {totalItems === 1 ? "item" : "items"} in your cart
                        </p>
                    </div>
                </div>

                {cart.length === 0 ? (
                    <div className="bg-white rounded-3xl p-12 text-center shadow-sm">
                        <div className="text-6xl mb-4">🛒</div>

                        <h2 className="text-2xl font-bold text-gray-800">
                            Your cart is empty
                        </h2>

                        <p className="text-gray-500 mt-2">
                            Add some delicious food to get started!
                        </p>

                        <button
                            onClick={() => navigate("/")}
                            className="mt-6 bg-[#ff4d2d] text-white px-7 py-3 rounded-xl font-semibold hover:bg-[#e64323]"
                        >
                            Explore Food
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">

                        {/* Cart Items */}
                        <div className="lg:col-span-2 space-y-4">

                            {cart.map(item => (
                                <div
                                    key={item._id}
                                    className="bg-white rounded-2xl p-4 flex flex-col sm:flex-row gap-4 shadow-sm border border-orange-50"
                                >
                                    <img
                                        src={item.image}
                                        alt={item.name}
                                        className="w-full sm:w-32 h-32 object-cover rounded-xl"
                                    />

                                    <div className="flex-1 flex flex-col justify-between">

                                        <div>
                                            <h3 className="text-lg font-bold text-gray-800">
                                                {item.name}
                                            </h3>

                                            <p className="text-sm text-gray-400 mt-1">
                                                {item.shopName}
                                            </p>

                                            <p className="text-[#ff4d2d] font-bold mt-2">
                                                ₹{item.price}
                                            </p>
                                        </div>

                                        <div className="flex justify-between items-center mt-4">

                                            {/* Quantity */}
                                            <div className="flex items-center gap-4">
                                                <button
                                                    onClick={() => dispatch(
                                                        changeQuantity({
                                                            itemId: item._id,
                                                            amount: -1
                                                        })
                                                    )}
                                                    className="w-8 h-8 rounded-lg bg-orange-50 text-[#ff4d2d] flex items-center justify-center"
                                                >
                                                    <FaMinus size={11} />
                                                </button>

                                                <span className="font-bold">
                                                    {item.quantity}
                                                </span>

                                                <button
                                                    onClick={() => dispatch(
                                                        changeQuantity({
                                                            itemId: item._id,
                                                            amount: 1
                                                        })
                                                    )}
                                                    className="w-8 h-8 rounded-lg bg-[#ff4d2d] text-white flex items-center justify-center"
                                                >
                                                    <FaPlus size={11} />
                                                </button>
                                            </div>

                                            <p className="font-bold text-gray-800">
                                                ₹{item.price * item.quantity}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}

                            <button
                                onClick={() => dispatch(clearCart())}
                                className="flex items-center gap-2 text-red-500 font-semibold text-sm mt-4"
                            >
                                <FaTrash />
                                Clear Cart
                            </button>
                        </div>

                        {/* Order Summary */}
                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-orange-50 h-fit">

                            <h2 className="text-xl font-bold text-gray-800 mb-6">
                                Order Summary
                            </h2>

                            <div className="flex justify-between text-gray-500 mb-4">
                                <span>Items ({totalItems})</span>
                                <span>₹{totalPrice}</span>
                            </div>

                            <div className="flex justify-between text-gray-500 mb-4">
                                <span>Delivery Fee</span>
                                <span>Calculated at checkout</span>
                            </div>

                            <div className="border-t border-gray-100 pt-5 mt-5 flex justify-between">
                                <span className="font-bold text-gray-800">
                                    Subtotal
                                </span>

                                <span className="text-xl font-bold text-[#ff4d2d]">
                                    ₹{totalPrice}
                                </span>
                            </div>

                            <button
                                onClick={() => navigate("/checkout")}
                                className="w-full mt-7 bg-[#ff4d2d] hover:bg-[#e64323] text-white py-3 rounded-xl font-bold transition"
                            >
                                Proceed to Checkout
                            </button>

                            <button
                                onClick={() => navigate("/")}
                                className="w-full mt-3 bg-orange-50 text-[#ff4d2d] py-3 rounded-xl font-semibold"
                            >
                                Continue Shopping
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Cart;
