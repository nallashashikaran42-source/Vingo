
import express from "express"
import isAuth from "../middlewares/isAuth.js"
import { upload } from "../middlewares/multer.js"

import {
    createEditShop,
    getMyShop,
    getAllShops
} from "../controllers/shop.controller.js"

const shopRouter = express.Router()

shopRouter.post("/create-edit", isAuth, upload.single("image"), createEditShop)

shopRouter.get("/get-my", isAuth, getMyShop)

shopRouter.get("/get-all", isAuth, getAllShops)

export default shopRouter
