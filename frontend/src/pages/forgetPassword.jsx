import axios from 'axios';
import { useState } from 'react';
import { IoMdArrowRoundBack } from "react-icons/io";
import { useNavigate } from "react-router-dom";
import { serverUrl } from "../config.jsx";

function ForgetPassword() {
    const [step, setStep] = useState(1);
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [err, setErr] = useState("");
    const navigate = useNavigate();

    const handleSendOtp = async (e) => {
        e.preventDefault();
        try {
            const result = await axios.post(
                `${serverUrl}/api/auth/send-otp`,
                { email },
                { withCredentials: true }
            );
            console.log(result.data);
            setErr("");
            setStep(2);
        } catch (error) {
            console.log(error);
            setErr(error.response?.data?.message || "Failed to send OTP");
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        try {
            const result = await axios.post(
                `${serverUrl}/api/auth/verify-otp`,
                { email, otp },
                { withCredentials: true }
            );
            console.log(result.data);
            setErr("");
            setStep(3);
        } catch (error) {
            console.log(error);
            setErr(error.response?.data?.message || "OTP verification failed");
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();

        if (newPassword !== confirmPassword) {
            setErr("Passwords do not match");
            return;
        }

        try {
            const result = await axios.post(
                `${serverUrl}/api/auth/reset-password`,
                { email, newPassword },
                { withCredentials: true }
            );
            console.log(result.data);
            setErr("");
            navigate("/signin");
        } catch (error) {
            console.log(error);
            setErr(error.response?.data?.message || "Password reset failed");
        }
    };

    return (
        <div className='flex w-full items-center justify-center min-h-screen p-4 bg-[#fff9f6]'>
            <div className='bg-white rounded-xl shadow-lg w-full max-w-md p-8 border border-[#6f4e4e]'>

                <div className='flex items-center mb-4'>
                    <IoMdArrowRoundBack
                        size={30}
                        className='text-2xl text-[#ff4d2d] cursor-pointer'
                        onClick={() => navigate("/signin")}
                    />
                    <h1 className='text-2xl font-bold mb-2 ml-2 text-[#ff4d2d]'>
                        Forget Password
                    </h1>
                </div>

                {/* Step 1 - Email */}
                {step === 1 && (
                    <form onSubmit={handleSendOtp}>
                        <div className="mb-6">
                            <label
                                htmlFor="email"
                                className="block text-gray-700 font-medium mb-1"
                            >
                                Email
                            </label>

                            <input
                                id="email"
                                type="email"
                                className="w-full border border-gray-500 rounded-lg px-3 py-2 focus:outline-none"
                                placeholder="Enter your email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className="w-full font-semibold py-2 rounded-lg transition duration-200 bg-[#ff4d2d] text-white hover:bg-[#e64323] cursor-pointer"
                        >
                            Send OTP
                        </button>
                    </form>
                )}

                {/* Step 2 - OTP */}
                {step === 2 && (
                    <form onSubmit={handleVerifyOtp}>
                        <div className="mb-6">
                            <label
                                htmlFor="otp"
                                className="block text-gray-700 font-medium mb-1"
                            >
                                OTP
                            </label>

                            <input
                                id="otp"
                                type="text"
                                className="w-full border border-gray-500 rounded-lg px-3 py-2 focus:outline-none"
                                placeholder="Enter OTP"
                                value={otp}
                                onChange={(e) => setOtp(e.target.value)}
                                required
                                minLength={4}
                                maxLength={4}
                            />
                        </div>

                        <button
                            type="submit"
                            className="w-full font-semibold py-2 rounded-lg transition duration-200 bg-[#ff4d2d] text-white hover:bg-[#e64323] cursor-pointer"
                        >
                            Verify OTP
                        </button>
                    </form>
                )}

                {/* Step 3 - Reset Password */}
                {step === 3 && (
                    <form onSubmit={handleResetPassword}>
                        <div className="mb-6">
                            <label
                                htmlFor="newPassword"
                                className="block text-gray-700 font-medium mb-1"
                            >
                                New Password
                            </label>

                            <input
                                id="newPassword"
                                type="password"
                                className="w-full border border-gray-500 rounded-lg px-3 py-2 focus:outline-none"
                                placeholder="Enter new password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                required
                                minLength={6}
                            />
                        </div>

                        <div className="mb-6">
                            <label
                                htmlFor="confirmPassword"
                                className="block text-gray-700 font-medium mb-1"
                            >
                                Confirm Password
                            </label>

                            <input
                                id="confirmPassword"
                                type="password"
                                className="w-full border border-gray-500 rounded-lg px-3 py-2 focus:outline-none"
                                placeholder="Confirm new password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                                minLength={6}
                            />
                        </div>

                        <button
                            type="submit"
                            className="w-full font-semibold py-2 rounded-lg transition duration-200 bg-[#ff4d2d] text-white hover:bg-[#e64323] cursor-pointer"
                        >
                            Reset Password
                        </button>
                    </form>
                )}

                {/* Error Message */}
                {err && (
                    <p className="text-red-500 mt-3 text-sm">
                        *{err}
                    </p>
                )}

            </div>
        </div>
    );
}

export default ForgetPassword;
