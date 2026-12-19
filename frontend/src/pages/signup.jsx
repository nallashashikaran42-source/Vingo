
import { useState } from "react";
import { FaRegEye, FaEyeSlash } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { serverUrl } from "../config.jsx";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth } from "../../firebase.js";
import { useDispatch } from "react-redux";
import { setUserData } from "../redux/userSlice.js";


function SignUp() {
  const primaryColor = "#ff4d2d";
  const bgColor = "#fff9f6";
  const borderColor = "#ddd";

  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState("user");
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const dispatch=useDispatch()

  const handleSignUp = async (e) => {
    e.preventDefault();

    try {
      const result = await axios.post(
        `${serverUrl}/api/auth/signup`,
        {
          name,
          email,
          mobile,
          password,
          role
        },
        { withCredentials: true }
      );
      dispatch(setUserData(result.data))
      setErr("");
    } catch (error) {
      console.log("Error signing up:", error);
      setErr(error.response?.data?.message || "Signup failed");
    }
  };

  const handleGoogleAuth = async () => {
    if (!mobile) {
      setErr("Please enter your mobile number before signing up with Google.");
      return;
    }

    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);

      const { data } = await axios.post(
        `${serverUrl}/api/auth/google-auth`,
        {
          name: result.user.displayName,
          email: result.user.email,
          mobile: mobile,
          role: role,
          authProvider: "google"
        },
        { withCredentials: true }
      );

      dispatch(setUserData(data))
      setErr("");
    } catch (error) {
      console.error("Error signing up with Google:", error);
      setErr(error.response?.data?.message || "Google signup failed");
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
          Create your account to get started with delicious food deliveries
        </p>

        <form onSubmit={handleSignUp}>
          {/* Full Name */}
          <div className="mb-4">
            <label
              htmlFor="Name"
              className="block text-gray-700 font-medium mb-1"
            >
              Full Name
            </label>

            <input
              id="Name"
              type="text"
              className="w-full border rounded-lg px-3 py-2 focus:outline-none"
              placeholder="Enter your Name"
              style={{ border: `1px solid ${borderColor}` }}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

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

          {/* Mobile */}
          <div className="mb-4">
            <label
              htmlFor="mobile"
              className="block text-gray-700 font-medium mb-1"
            >
              Mobile
            </label>

            <input
              id="mobile"
              type="tel"
              className="w-full border rounded-lg px-3 py-2 focus:outline-none"
              placeholder="Enter your mobile number"
              style={{ border: `1px solid ${borderColor}` }}
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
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
                minLength={6}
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

          {/* Role */}
          <div className="mb-4">
            <label className="block text-gray-700 font-medium mb-1">
              Role
            </label>

            <div className="flex gap-2">
              {["user", "admin", "deliveryman"].map((r) => (
                <button
                  key={r}
                  type="button"
                  className="flex-1 border rounded-lg px-3 py-2 text-center font-medium transition-colors cursor-pointer"
                  onClick={() => setRole(r)}
                  style={
                    role === r
                      ? {
                          backgroundColor: primaryColor,
                          color: "white",
                          border: `1px solid ${primaryColor}`
                        }
                      : {
                          border: `1px solid ${borderColor}`,
                          color: "#333"
                        }
                  }
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Sign Up */}
          <button
            type="submit"
            className="w-full mt-4 flex items-center justify-center gap-2 border rounded-lg px-4 py-2 transition duration-200 cursor-pointer"
            style={{
              backgroundColor: primaryColor,
              color: "white",
              border: `1px solid ${primaryColor}`
            }}
          >
            Sign Up
          </button>
        </form>

        <p className="text-red-500 mt-2">{err}</p>

        {/* Google Signup */}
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
          <span>Sign Up with Google</span>
        </button>

        {/* Sign In Navigation */}
        <p
          className="text-center mt-6 cursor-pointer"
          onClick={() => navigate("/signin")}
        >
          Already have an account?
          <span className="text-orange-500"> Sign In</span>
        </p>
      </div>
    </div>
  );
}

export default SignUp;
