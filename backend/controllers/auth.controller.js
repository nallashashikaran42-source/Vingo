import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import genToken from "../utils/token.js";
import { sendOtpEmail } from "../utils/mail.js";
export const signUp = async (req, res) => {
    try{
  const {name, email, password, mobile, role } = req.body
  let user = await User.findOne({email: email})
  if(user){
    return res.status(400).json({message: "User already exists"})
  }
  if(password.length < 6){
    return res.status(400).json({message: "Password must be atleast 6 characters"})
  }
  if(mobile.length < 10){   
    return res.status(400).json({message: "Mobile number must be atleast 10 characters"})
  }
  const hashedPassword = await bcrypt.hash(password, 10)
    user = await User.create({
        name,
        email,
        password: hashedPassword,
        mobile,
        role,
        authProvider: "local"
    })
    const token = await genToken(user._id)
    res.cookie("token", token, {
       secure:false,
       sameSite: "strict",
       maxAge: 7 * 24 * 60 * 60 * 1000,
       httpOnly: true
    })
    return res.status(201).json({message: "User created successfully", user, token})
}catch(error){
    console.log(error)
    return res.status(500).json({message: "Internal server error"})
}
}

export const signIn = async (req, res) => {
    try {
        const { email, password } = req.body

        const user = await User.findOne({ email })

        if (!user) {
            return res.status(400).json({
                message: "User does not exist"
            })
        }

        // Check authentication provider
        if (user.authProvider === "google" || !user.password) {
            return res.status(400).json({
                message: "This account uses Google login. Please sign in with Google."
            })
        }

        // Compare password
        const isMatch = await bcrypt.compare(password, user.password)

        if (!isMatch) {
            return res.status(400).json({
                message: "Incorrect password"
            })
        }

        const token = await genToken(user._id)

        res.cookie("token", token, {
            secure: false,
            sameSite: "strict",
            maxAge: 7 * 24 * 60 * 60 * 1000,
            httpOnly: true
        })

        return res.status(200).json({
            message: "User signed in successfully",
            user,
            token
        })

    } catch (error) {
        console.log("SIGNIN ERROR:", error)

        return res.status(500).json({
            message: "SignIn error"
        })
    }
}

export const signOut = async (req, res) => {
    try{
        res.clearCookie("token")
        return res.status(200).json({message: "User signed out successfully"})
    }catch(error){
        console.log(error)
        return res.status(500).json({message: "SignOut error"})
    }
}

export const sendOtp = async (req, res) => {
    try{
        const {email} = req.body
        const user = await User.findOne({email: email})
        if(!user){
            return res.status(400).json({message: "User does not exist"})
        }
        const otp = Math.floor(1000 + Math.random() * 9000).toString();
        user.resetOtp = otp
        user.otpExpiry = Date.now() + 10 * 60 * 1000 // 10 minutes
        user.isOtpVerified = false
        await user.save()
        await sendOtpEmail(email, otp)
        return res.status(200).json({message: "OTP sent successfully", otp})
    }catch(error){
        console.log(error)
        return res.status(500).json({message: "Send OTP error"})
    } 
}

export const verifyOtp = async (req, res) => {
    try{
        const {email, otp} = req.body
        const user = await User.findOne({email: email})
        if(!user||user.resetOtp !== otp || user.otpExpiry < Date.now()){
            return res.status(400).json({message: "Invalid / Expired OTP"})
        } 
        user.isOtpVerified = true
        user.resetOtp = undefined
        user.otpExpiry = undefined
        await user.save()
        return res.status(200).json({message: "OTP verified successfully"})
    }catch(error){
        console.log(error)
        return res.status(500).json({message: "Verify OTP error"})
    }
}

export const resetPassword = async (req, res) => {
    try{
        const {email, newPassword} = req.body
        const user = await User.findOne({email: email})
        if(!user){
            return res.status(400).json({message: "User does not exist"})
        }
        if(!user.isOtpVerified){
            return res.status(400).json({message: "Please verify OTP before resetting password"})
        }
        const hashedPassword = await bcrypt.hash(newPassword, 10)
        user.password = hashedPassword
        user.isOtpVerified = false
        await user.save()
        return res.status(200).json({message: "Password reset successfully"})
    }catch(error){
        console.log(error)
        return res.status(500).json({message: "Reset Password error"})
    }
} 

export const googleAuth = async (req, res) => {
    try{
        const {name, email, mobile, role} = req.body
        let user = await User.findOne({email: email})
        if(!user){
            user = await User.create({
                name,
                email,
                mobile,
                role,
                authProvider: "google"
            })
        }
        const token = await genToken(user._id)
        res.cookie("token", token, {
            secure:false,
            sameSite: "strict",
            maxAge: 7 * 24 * 60 * 60 * 1000,
            httpOnly: true
        })
        return res.status(200).json({message: "User signed in successfully", user, token})
    }catch(error){
        console.log(error)
        return res.status(500).json({message: "Google authentication error"})
    }
} 
