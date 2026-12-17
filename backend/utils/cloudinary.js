import { v2 as cloudinary } from "cloudinary"
import fs from "fs"

const removeFile = (file) => {
    try {
        if (file && fs.existsSync(file)) fs.unlinkSync(file)
    } catch (e) {
        console.log("file cleanup error:", e)
    }
}

const uploadOnCloudinary = async (file) => {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET
    })

    try {
        const result = await cloudinary.uploader.upload(file)
        removeFile(file)
        return result.secure_url      // a string, which matches the schema
    } catch (error) {
        removeFile(file)
        console.log("cloudinary error:", error)
        throw error                    // the controller's catch reports it
    }
}

export default uploadOnCloudinary