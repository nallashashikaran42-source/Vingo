
import { useState } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { FaPen, FaTrash, FaUtensils } from "react-icons/fa"
import { serverUrl } from '../config'
import { setMyShopData } from '../redux/ownerSlice'

function OwnerItemCard({ data }) {
    const navigate = useNavigate()
    const dispatch = useDispatch()

    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")

    const handleDelete = async () => {
        const confirmDelete = window.confirm(
            `Are you sure you want to delete ${data.name}?`
        )

        if (!confirmDelete) return

        try {
            setLoading(true)
            setError("")

            const result = await axios.delete(
                `${serverUrl}/api/item/delete-item/${data._id}`,
                {
                    withCredentials: true
                }
            )

            dispatch(setMyShopData(result.data.shop))

        } catch (error) {
            console.log(error)

            setError(
                error.response?.data?.message ||
                "Unable to delete item"
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className='w-full bg-white rounded-xl shadow-md border border-orange-100 overflow-hidden hover:shadow-lg transition-all duration-300'>

            <div className='flex flex-col sm:flex-row'>

                {/* Food Image */}
                <div className='w-full sm:w-48 h-48 sm:h-40 shrink-0'>
                    <img
                        src={data.image}
                        alt={data.name}
                        className='w-full h-full object-cover'
                    />
                </div>

                {/* Food Details */}
                <div className='flex-1 p-4 flex flex-col justify-between'>

                    <div>
                        <div className='flex justify-between items-start gap-3'>

                            <h2 className='text-lg sm:text-xl font-bold text-gray-800'>
                                {data.name}
                            </h2>

                            <span className={`text-xs px-3 py-1 rounded-full font-semibold whitespace-nowrap ${data.foodType === "veg"
                                    ? "bg-green-100 text-green-700"
                                    : "bg-red-100 text-red-700"
                                }`}>
                                {data.foodType}
                            </span>

                        </div>

                        <p className='text-sm text-gray-500 mt-2 flex items-center gap-2'>
                            <FaUtensils className='text-[#ff4d2d]' />
                            {data.category}
                        </p>

                        <p className='text-xl font-bold text-[#ff4d2d] mt-3'>
                            ₹{data.price}
                        </p>
                    </div>

                    {error && (
                        <p className='text-red-500 text-sm mt-2'>
                            {error}
                        </p>
                    )}

                    {/* Action Buttons */}
                    <div className='flex justify-end gap-3 mt-4'>

                        <button
                            onClick={() => navigate(`/edit-item/${data._id}`)}
                            disabled={loading}
                            className='flex items-center gap-2 bg-[#ff4d2d] text-white px-5 py-2 rounded-full font-medium hover:bg-orange-600 transition-colors cursor-pointer disabled:opacity-50'
                        >
                            <FaPen size={13} />
                            Edit Item
                        </button>

                        <button
                            onClick={handleDelete}
                            disabled={loading}
                            className='flex items-center gap-2 bg-red-600 text-white px-5 py-2 rounded-full font-medium hover:bg-red-700 transition-colors cursor-pointer disabled:opacity-50'
                        >
                            <FaTrash size={13} />
                            {loading ? "Deleting..." : "Delete"}
                        </button>

                    </div>

                </div>
            </div>
        </div>
    )
}

export default OwnerItemCard
