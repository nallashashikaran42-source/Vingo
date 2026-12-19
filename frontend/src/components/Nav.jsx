import { useState } from 'react'
import { FaLocationDot } from "react-icons/fa6";
import { IoIosSearch } from "react-icons/io";
import { FiShoppingCart } from "react-icons/fi";
import { RxCross2 } from "react-icons/rx";
import { FaPlus } from "react-icons/fa";
import { TbReceipt2 } from "react-icons/tb";
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { serverUrl } from '../config';
import { setUserData } from '../redux/userSlice';


function Nav() {
    const { userData, city } = useSelector(state => state.user)
    const { myShopData } = useSelector(state => state.owner)   // shop lives in the owner slice
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const [showInfo, setShowInfo] = useState(false)
    const [showSearch, setShowSearch] = useState(false)

    // Works for both fullName (normal sign-up) and name (Google sign-in)
    const displayName = userData?.fullName || userData?.name || ""

    // Normalise the role: "deliveryBoy", "delivery_boy" -> "deliveryboy"
    const role = userData?.role?.toString().toLowerCase().replace(/[^a-z]/g, "")
    const isOwner = role === "owner" || role === "admin";
    const isUser = role === "user";

    const cartItems = useSelector(state => state.cart.items);

    const cartCount = cartItems.reduce(
        (total, item) => total + item.quantity,
        0
    );

    const handleLogOut = async () => {
        try {
            await axios.get(`${serverUrl}/api/auth/signout`, { withCredentials: true })
            dispatch(setUserData(null))
            setShowInfo(false)
        } catch (error) {
            console.log("Logout error:", error)
        }
    }


    return (
        <div className='w-full h-20 flex items-center justify-between md:justify-center gap-8 px-5 fixed top-0 z-9999 bg-[#fff9f6] overflow-visible'>

            {/* Mobile search bar: user and delivery */}
            {isUser && showSearch && (
                <div className='w-[90%] h-18 bg-white shadow-xl rounded-lg items-center gap-5 flex fixed top-20 left-[5%] md:hidden'>
                    <div className='flex items-center w-[30%] overflow-hidden gap-2.5 px-2.5 border-r-2 border-gray-400'>
                        <FaLocationDot size={25} className='text-[#ff4d2d]' />
                        <div className='w-[80%] truncate text-gray-600'>{city || "Locating..."}</div>
                    </div>

                    <div className='w-[80%] flex items-center gap-2.5'>
                        <IoIosSearch size={25} className='text-[#ff4d2d]' />
                        <input
                            type='text'
                            placeholder='search delicious food...'
                            className='px-2.5 text-gray-700 outline-0 w-full'
                        />
                    </div>
                </div>
            )}

            <h1 className='text-3xl font-bold mb-2 text-[#ff4d2d]'>Vingo</h1>

            {/* Desktop search box: user and delivery */}
            {isUser && (
                <div className='hidden md:flex md:w-[60%] lg:w-[40%] h-18 bg-white shadow-xl rounded-lg items-center gap-5'>
                    <div className='flex items-center w-[30%] overflow-hidden gap-2.5 px-2.5 border-r-2 border-gray-400'>
                        <FaLocationDot size={25} className='text-[#ff4d2d]' />
                        <div className='w-[80%] truncate text-gray-600'>{city || "Locating..."}</div>
                    </div>

                    <div className='w-[80%] flex items-center gap-2.5'>
                        <IoIosSearch size={25} className='text-[#ff4d2d]' />
                        <input
                            type='text'
                            placeholder='search delicious food...'
                            className='px-2.5 text-gray-700 outline-0 w-full'
                        />
                    </div>
                </div>
            )}

            {/* Right side */}
            <div className='flex items-center gap-4'>
                {/* Mobile search icon / cross: user and delivery */}
                {isUser && (
                    showSearch ? (
                        <RxCross2
                            size={25}
                            className='text-[#ff4d2d] md:hidden cursor-pointer'
                            onClick={() => setShowSearch(false)}
                        />
                    ) : (
                        <IoIosSearch
                            size={25}
                            className='text-[#ff4d2d] md:hidden cursor-pointer'
                            onClick={() => setShowSearch(true)}
                        />
                    )
                )}

                {isOwner && (
                    <>
                        {/* Add Food Item: only when the owner has a shop */}
                        {myShopData && (
                            <>
                                {/* Desktop: icon + text */}
                                <button
                                    className='hidden md:flex items-center gap-1 p-2 cursor-pointer rounded-full bg-[#ff4d2d]/10 text-[#ff4d2d]'
                                    onClick={() => navigate("/add-food")}
                                >
                                    <FaPlus size={20} />
                                    <span>Add Food Item</span>
                                </button>

                                {/* Mobile: icon only */}
                                <button
                                    className='md:hidden flex items-center p-2 cursor-pointer rounded-full bg-[#ff4d2d]/10 text-[#ff4d2d]'
                                    onClick={() => navigate("/add-food")}
                                >
                                    <FaPlus size={20} />
                                </button>
                            </>
                        )}

                        {/* Pending Orders with count badge (desktop) */}
                        <div className='hidden md:flex items-center gap-2 cursor-pointer relative px-3 py-1 rounded-lg bg-[#ff4d2d]/10 text-[#ff4d2d] font-medium' onClick={() => navigate("/owner-orders")}>
                            <TbReceipt2 size={20} />
                            <span>Pending Orders</span>
                            <span className='absolute -right-2 -top-2 text-xs font-bold text-white bg-[#ff4d2d] rounded-full px-1.5 py-px'>0</span>
                        </div>
                    </>
                )}

                {/* Cart: user and delivery */}
                {isUser && (
                    <div
                        onClick={() => navigate("/cart")}
                        className="relative cursor-pointer"
                    >
                        <FiShoppingCart className="text-2xl text-gray-700" />

                        {cartCount > 0 && (
                            <span className="absolute -top-2 -right-3 bg-[#ff4d2d] text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                                {cartCount}
                            </span>
                        )}
                    </div>
                )}

                {/* My Orders: user and delivery */}
                {isUser && (
                    <button className='hidden md:block px-3 py-1 rounded-lg bg-[#ff4d2d]/10 text-[#ff4d2d] text-sm font-medium cursor-pointer'
                        onClick={() => navigate("/my-orders")}>
                        My Orders
                    </button>
                )}

                {/* Avatar: first letter of the name */}
                <div
                    className='w-10 h-10 rounded-full flex items-center justify-center bg-[#ff4d2d] text-white text-lg shadow-xl font-semibold cursor-pointer'
                    onClick={() => setShowInfo(prev => !prev)}
                >
                    {displayName.slice(0, 1).toUpperCase()}
                </div>

                {/* Profile dropdown */}
                {showInfo && (
                    <div className='fixed top-20 right-2.5 md:right-[10%] lg:right-[25%] w-44 bg-white shadow-2xl rounded-xl p-5 flex flex-col gap-2.5 z-9999'>
                        <div className='text-base font-semibold'>{displayName}</div>

                        {isUser && (
                            <div
                                className='md:hidden text-[#ff4d2d] font-semibold cursor-pointer'
                                onClick={() => {
                                    navigate("/my-orders");
                                    setShowInfo(false);
                                }}
                            >
                                My Orders
                            </div>
                        )}
                        {isOwner && (
                            <button
                                type="button"
                                className="md:hidden text-left text-[#ff4d2d] font-semibold cursor-pointer"
                                onClick={() => {
                                    console.log("Pending Orders clicked");
                                    setShowInfo(false);
                                    navigate("/owner-orders");
                                }}
                            >
                                Pending Orders
                            </button>
                        )}
                       

                        <div
                            className='text-[#ff4d2d] font-semibold cursor-pointer'
                            onClick={handleLogOut}
                        >
                            Log Out
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

export default Nav
