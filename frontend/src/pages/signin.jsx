import { useState } from "react";
import { FaRegEye, FaEyeSlash } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { serverUrl } from "../config.jsx";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth } from "../../firebase.js";
import { useDispatch } from "react-redux";

// Import Redux action
import { setUserData } from "../redux/userSlice";

function SignIn() {
  const primaryColor = "#ff4d2d";
  const bgColor = "#fff9f6";
  const borderColor = "#ddd";

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");

  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Normal Sign In
  const handleSignIn = async (e) => {
    e.preventDefault();

    try {
      const result = await axios.post(
        `${serverUrl}/api/auth/signin`,
        {
          email,
          password
        },
        {
          withCredentials: true
        }
      );

      // CHANGED: dispatch only the user object
      dispatch(setUserData(result.data.user));

      setErr("");

      console.log("USER SIGNED IN:", result.data);

    } catch (error) {
      console.error("Error signing in:", error);

      // CHANGED: also reads "msg" in case the backend uses that key
      setErr(
        error.response?.data?.message ||
        error.response?.data?.msg ||
        "Sign in failed"
      );
    }
  };

  // Google Sign In
  const handleGoogleAuth = async () => {
    try {
      const provider = new GoogleAuthProvider();

      const result = await signInWithPopup(auth, provider);

      const { data } = await axios.post(
        `${serverUrl}/api/auth/google-auth`,
        {
          name: result.user.displayName,
          email: result.user.email,
          authProvider: "google"
        },
        {
          withCredentials: true
        }
      );

      // CHANGED: dispatch only the user object
      dispatch(setUserData(data.user));

      setErr("");

      console.log("GOOGLE USER SIGNED IN:", data);

    } catch (error) {
      console.error("Error signing in with Google:", error);

      // CHANGED: also reads "msg"
      setErr(
        error.response?.data?.message ||
        error.response?.data?.msg ||
        "Google sign in failed"
      );
    }
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-4"
      style={{ backgroundColor: bgColor }}
    >
      <div
        className="bg-white rounded-xl shadow-lg w-full max-w-md p-8 border"
        style={{ border: `1px solid ${borderColor}` }}
      >
        <h1
          className="text-3xl font-bold mb-2"
          style={{ color: primaryColor }}
        >
          Vingo
        </h1>

        <p className="text-gray-600 mb-8">
          Sign in to your account to continue enjoying delicious
          food deliveries
        </p>

        <form onSubmit={handleSignIn}>
          {/* Email */}
          <div className="mb-4">
            <label
              htmlFor="email"
              className="block text-gray-700 font-medium mb-1"
            >
              Email
            </label>

            <input
              id="email"
              type="email"
              className="w-full border rounded-lg px-3 py-2 focus:outline-none"
              placeholder="Enter your email"
              style={{ border: `1px solid ${borderColor}` }}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {/* Password */}
          <div className="mb-4">
            <label
              htmlFor="password"
              className="block text-gray-700 font-medium mb-1"
            >
              Password
            </label>

            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                className="w-full border rounded-lg px-3 py-2 focus:outline-none"
                placeholder="Enter your password"
                style={{ border: `1px solid ${borderColor}` }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button
                type="button"
                className="absolute right-3 cursor-pointer top-2.5 text-gray-500"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <FaEyeSlash /> : <FaRegEye />}
              </button>
            </div>
          </div>

          {/* Forgot Password */}
          <div className="text-right mb-4 text-[#ff4d2d] font-medium">
            <span
              className="text-orange-500 cursor-pointer"
              onClick={() => navigate("/forgetpassword")}
            >
              Forgot Password
            </span>
          </div>

          {/* Sign In Button */}
          <button
            type="submit"
            className="w-full mt-4 flex items-center justify-center gap-2 border rounded-lg px-4 py-2 transition duration-200 cursor-pointer"
            style={{
              backgroundColor: primaryColor,
              color: "white",
              border: `1px solid ${primaryColor}`
            }}
          >
            Sign In
          </button>
        </form>

        {/* Error Message */}
        {err && (
          <p className="text-red-500 mt-2 text-sm">
            *{err}
          </p>
        )}

        {/* Google Sign In */}
        <button
          type="button"
          className="w-full mt-4 flex items-center justify-center gap-2 border rounded-lg px-4 py-2 transition duration-200 cursor-pointer"
          style={{
            backgroundColor: "white",
            color: "#333",
            border: `1px solid ${borderColor}`
          }}
          onClick={handleGoogleAuth}
        >
          <FcGoogle size={20} />
          <span>Sign In with Google</span>
        </button>

        {/* Sign Up Navigation */}
        <p
          className="text-center mt-6 cursor-pointer"
          onClick={() => navigate("/signup")}
        >
          Want to create an account?
          <span className="text-orange-500"> Sign Up</span>
        </p>
      </div>
    </div>
  );
}

export default SignIn;