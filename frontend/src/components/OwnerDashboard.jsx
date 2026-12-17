
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { FaUtensils, FaPen, FaPlus } from "react-icons/fa"
import OwnerItemCard from './ownerItemCard'

function OwnerDashboard() {
  const { myShopData } = useSelector(state => state.owner)
  const navigate = useNavigate()

  const items = myShopData?.items || []

  return (
    <div className='w-full flex flex-col items-center'>

      {!myShopData && (
        <div className='flex justify-center items-center p-4 sm:p-6'>
          <div className='w-full max-w-md bg-white shadow-lg rounded-2xl p-6 border border-gray-100 hover:shadow-xl transition-shadow duration-300'>
            <div className='flex flex-col items-center text-center'>
              <FaUtensils className='text-[#ff4d2d] w-16 h-16 sm:w-20 sm:h-20 mb-4' />

              <h2 className='text-xl sm:text-2xl font-bold text-gray-800 mb-2'>
                Add Your Restaurant
              </h2>

              <p className='text-gray-600 mb-4 text-sm sm:text-base'>
                Join our food delivery platform and reach thousands of hungry customers every day.
              </p>

              <button
                className='bg-[#ff4d2d] text-white px-5 sm:px-6 py-2 rounded-full font-medium shadow-md hover:bg-orange-600 transition-colors duration-200 cursor-pointer'
                onClick={() => navigate("/create-edit-shop")}
              >
                Get Started
              </button>
            </div>
          </div>
        </div>
      )}

      {myShopData && (
        <div className='w-full flex flex-col items-center gap-6 px-4 sm:px-6 pb-10'>

          <h1 className='text-2xl sm:text-3xl text-gray-900 flex items-center gap-3 mt-8 text-center'>
            <FaUtensils className='text-[#ff4d2d] w-14 h-14' />
            Welcome to {myShopData.name}
          </h1>

          {/* Shop Card */}
          <div className='bg-white shadow-lg rounded-xl overflow-hidden border border-orange-100 hover:shadow-2xl transition-all duration-300 w-full max-w-3xl relative'>

            <button
              type="button"
              className='absolute top-4 right-4 bg-[#ff4d2d] text-white p-2 rounded-full shadow-md hover:bg-orange-600 transition-colors cursor-pointer'
              onClick={() => navigate("/create-edit-shop")}
            >
              <FaPen size={20} />
            </button>

            <img
              src={myShopData.image}
              alt={myShopData.name}
              className='w-full h-48 sm:h-64 object-cover'
            />

            <div className='p-4 sm:p-6'>
              <h1 className='text-xl sm:text-2xl font-bold text-gray-800 mb-2'>
                {myShopData.name}
              </h1>

              <p className='text-gray-500'>
                {myShopData.city}, {myShopData.state}
              </p>

              <p className='text-gray-500 mb-4'>
                {myShopData.address}
              </p>
            </div>
          </div>

          {/* Menu Section */}
          <div className='w-full max-w-3xl flex flex-col items-center gap-4'>

            <div className='w-full flex items-center justify-between gap-3'>
              <h2 className='text-xl sm:text-2xl font-bold text-gray-800'>
                Your Menu ({items.length})
              </h2>

              <button
                className='flex items-center gap-2 bg-[#ff4d2d] text-white px-4 py-2 rounded-full font-medium shadow-md hover:bg-orange-600 transition-colors cursor-pointer'
                onClick={() => navigate("/add-food")}
              >
                <FaPlus size={14} />
                Add Food
              </button>
            </div>

            {items.length === 0 ? (
              <div className='w-full bg-white shadow-lg rounded-2xl p-6 border border-gray-100 text-center'>
                <FaUtensils className='text-[#ff4d2d] w-16 h-16 mx-auto mb-4' />

                <h2 className='text-xl font-bold text-gray-800 mb-2'>
                  Your menu is empty
                </h2>

                <p className='text-gray-600 mb-4 text-sm'>
                  Start adding delicious food items to your restaurant.
                </p>

                <button
                  className='bg-[#ff4d2d] text-white px-6 py-2 rounded-full font-medium hover:bg-orange-600 transition-colors cursor-pointer'
                  onClick={() => navigate("/add-food")}
                >
                  Add Your First Food Item
                </button>
              </div>
            ) : (
              items.map((item) => (
                <OwnerItemCard
                  data={item}
                  key={item._id}
                />
              ))
            )}

          </div>
        </div>
      )}
    </div>
  )
}

export default OwnerDashboard
