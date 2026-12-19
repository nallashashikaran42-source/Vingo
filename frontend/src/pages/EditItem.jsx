import { useState } from 'react'
import { IoIosArrowRoundBack } from "react-icons/io";
import { FaUtensils } from "react-icons/fa";
import { useNavigate, useParams } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import axios from 'axios'
import { serverUrl } from '../config'
import { setMyShopData } from '../redux/ownerSlice'

const categories = [
    "Snacks", "Main Course", "Desserts", "Pizza", "Burgers", "Sandwiches",
    "South Indian", "North Indian", "Chinese", "Fast Food", "Others"
]

function EditItem() {
    const { itemId } = useParams()
    const { myShopData } = useSelector(state => state.owner)
    const item = myShopData?.items?.find(existingItem => existingItem._id === itemId)

    if (!myShopData) {
        return <p className="p-8 text-center text-gray-500">Loading item...</p>
    }

    if (!item) {
        return <p className="p-8 text-center text-gray-500">Item not found.</p>
    }

    return <EditItemForm itemId={itemId} item={item} />
}

function EditItemForm({ itemId, item }) {
    const navigate = useNavigate()
    const dispatch = useDispatch()

    const [name, setName] = useState(item.name)
    const [price, setPrice] = useState(item.price)
    const [category, setCategory] = useState(item.category)
    const [foodType, setFoodType] = useState(item.foodType)
    const [frontendImage, setFrontendImage] = useState(item.image)
    const [backendImage, setBackendImage] = useState(null)
    const [loading, setLoading] = useState(false)
    const [err, setErr] = useState("")

    const handleImage = (e) => {
        const file = e.target.files[0]
        if (!file) return
        setBackendImage(file)
        setFrontendImage(URL.createObjectURL(file))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        setErr("")
        try {
            const formData = new FormData()
            formData.append("name", name)
            formData.append("category", category)
            formData.append("foodType", foodType)
            formData.append("price", price)
            if (backendImage) {
                formData.append("image", backendImage)
            }

            const result = await axios.post(
                `${serverUrl}/api/item/edit-item/${itemId}`,
                formData,
                { withCredentials: true }
            )
            dispatch(setMyShopData(result.data))
            navigate("/")
        } catch (error) {
            console.log(error)
            setErr(error.response?.data?.message || "Something went wrong")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className='flex justify-center flex-col items-center p-6 bg-linear-to-br from-orange-50 relative to-white min-h-screen'>

            <div
                className='absolute top-5 left-5 z-10 mb-2.5 cursor-pointer'
                onClick={() => navigate("/")}
            >
                <IoIosArrowRoundBack size={35} className='text-[#ff4d2d]' />
            </div>

            <div className='max-w-lg w-full bg-white shadow-xl rounded-2xl p-8 border border-orange-100'>

                <div className='flex flex-col items-center mb-6'>
                    <div className='bg-orange-100 p-4 rounded-full mb-4'>
                        <FaUtensils className='text-[#ff4d2d] w-16 h-16' />
                    </div>
                    <div className='text-3xl font-extrabold text-gray-900'>Edit Food</div>
                </div>

                <form className='space-y-5' onSubmit={handleSubmit}>
                        <div>
                            <label className='block text-sm font-medium text-gray-700 mb-1'>Name</label>
                            <input
                                type='text'
                                placeholder='Enter Food Name'
                                className='w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500'
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>

                        <div>
                            <label className='block text-sm font-medium text-gray-700 mb-1'>Food Image</label>
                            <input
                                type='file'
                                accept='image/*'
                                className='w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500'
                                onChange={handleImage}
                            />
                            {frontendImage && (
                                <div className='mt-4'>
                                    <img
                                        src={frontendImage}
                                        alt='Food preview'
                                        className='w-full h-48 object-cover rounded-lg border'
                                    />
                                </div>
                            )}
                        </div>

                        <div>
                            <label className='block text-sm font-medium text-gray-700 mb-1'>Price</label>
                            <input
                                type='number'
                                min='0'
                                placeholder='0'
                                className='w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500'
                                value={price}
                                onChange={(e) => setPrice(e.target.value)}
                                required
                            />
                        </div>

                        <div>
                            <label className='block text-sm font-medium text-gray-700 mb-1'>Select Category</label>
                            <select
                                className='w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500'
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                required
                            >
                                <option value="">Select Category</option>
                                {categories.map((cate) => (
                                    <option value={cate} key={cate}>{cate}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className='block text-sm font-medium text-gray-700 mb-1'>Select Food Type</label>
                            <select
                                className='w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500'
                                value={foodType}
                                onChange={(e) => setFoodType(e.target.value)}
                            >
                                <option value="veg">veg</option>
                                <option value="non veg">non veg</option>
                            </select>
                        </div>

                        {err && <p className='text-red-500 text-sm'>*{err}</p>}

                        <button
                            type='submit'
                            disabled={loading}
                            className='w-full bg-[#ff4d2d] text-white px-6 py-3 rounded-lg font-semibold shadow-md hover:bg-orange-600 hover:shadow-lg transition-all duration-200 cursor-pointer disabled:opacity-60'
                        >
                            {loading ? "Saving..." : "Save"}
                        </button>
                </form>
            </div>
        </div>
    )
}

export default EditItem
