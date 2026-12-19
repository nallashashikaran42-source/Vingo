
import { useState } from 'react'
import { IoIosArrowRoundBack } from "react-icons/io";
import { FaUtensils, FaMapMarkerAlt } from "react-icons/fa";
import { useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import axios from 'axios'
import { serverUrl } from '../config'
import { setMyShopData } from '../redux/ownerSlice'

function CreateEditShop() {
  const navigate = useNavigate()
  const dispatch = useDispatch()

  const { myShopData } = useSelector(state => state.owner)
  const { city: currentCity, state: currentState, address: currentAddress } =
    useSelector(state => state.user)

  const [name, setName] = useState(myShopData?.name || "")
  const [city, setCity] = useState(myShopData?.city || currentCity || "")
  const [state, setState] = useState(myShopData?.state || currentState || "")
  const [address, setAddress] = useState(myShopData?.address || currentAddress || "")
  const [editedLocationFields, setEditedLocationFields] = useState({})
  const [frontendImage, setFrontendImage] = useState(myShopData?.image || null)
  const [backendImage, setBackendImage] = useState(null)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState("")

  const [latitude, setLatitude] = useState(
    myShopData?.location?.latitude ?? null
  )
  const [longitude, setLongitude] = useState(
    myShopData?.location?.longitude ?? null
  )
  const [locationLoading, setLocationLoading] = useState(false)
  const [locationMessage, setLocationMessage] = useState("")

  const cityValue = editedLocationFields.city
    ? city
    : city || myShopData?.city || currentCity || ""
  const stateValue = editedLocationFields.state
    ? state
    : state || myShopData?.state || currentState || ""
  const addressValue = editedLocationFields.address
    ? address
    : address || myShopData?.address || currentAddress || ""

  const handleImage = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setBackendImage(file)
    setFrontendImage(URL.createObjectURL(file))
  }

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setLocationMessage("Geolocation is not supported by your browser")
      return
    }

    setLocationLoading(true)
    setLocationMessage("Getting your location...")

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude)
        setLongitude(position.coords.longitude)
        setLocationMessage("Restaurant location captured successfully")
        setLocationLoading(false)
      },
      (error) => {
        const messages = {
          1: "Location permission denied. Please allow location access.",
          2: "Unable to determine your location. Try again.",
          3: "Location request timed out. Try again."
        }

        setLocationMessage(
          messages[error.code] || "Unable to get your location"
        )
        setLocationLoading(false)
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      }
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErr("")

    try {
      if (latitude === null || longitude === null) {
        setErr("Please capture the restaurant location first")
        setLoading(false)
        return
      }

      const formData = new FormData()
      formData.append("name", name)
      formData.append("city", cityValue)
      formData.append("state", stateValue)
      formData.append("address", addressValue)
      formData.append("latitude", latitude)
      formData.append("longitude", longitude)

      if (backendImage) {
        formData.append("image", backendImage)
      }

      const result = await axios.post(
        `${serverUrl}/api/shop/create-edit`,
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
          <div className='text-3xl font-extrabold text-gray-900'>
            {myShopData ? "Edit Shop" : "Add Shop"}
          </div>
        </div>

        <form className='space-y-5' onSubmit={handleSubmit}>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>Name</label>
            <input
              type='text'
              placeholder='Enter Shop Name'
              className='w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500'
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>Shop Image</label>
            <input
              type='file'
              accept='image/*'
              className='w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500'
              onChange={handleImage}
              required={!myShopData}
            />
            {frontendImage && (
              <div className='mt-4'>
                <img
                  src={frontendImage}
                  alt='Shop preview'
                  className='w-full h-48 object-cover rounded-lg border'
                />
              </div>
            )}
          </div>

          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>City</label>
              <input
                type='text'
                placeholder='City'
                className='w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500'
              value={cityValue}
              onChange={(e) => {
                setCity(e.target.value)
                setEditedLocationFields(fields => ({ ...fields, city: true }))
              }}
                required
              />
            </div>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>State</label>
              <input
                type='text'
                placeholder='State'
                className='w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500'
              value={stateValue}
              onChange={(e) => {
                setState(e.target.value)
                setEditedLocationFields(fields => ({ ...fields, state: true }))
              }}
                required
              />
            </div>
          </div>

          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>Address</label>
            <input
              type='text'
              placeholder='Enter Shop Address'
              className='w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500'
              value={addressValue}
              onChange={(e) => {
                setAddress(e.target.value)
                setEditedLocationFields(fields => ({ ...fields, address: true }))
              }}
              required
            />
          </div>

          {/* Restaurant GPS Location */}
          <div className='border border-orange-200 rounded-xl p-4 bg-orange-50'>
            <div className='flex items-center gap-2 mb-3'>
              <FaMapMarkerAlt className='text-[#ff4d2d]' />
              <span className='font-semibold text-gray-800'>
                Restaurant GPS Location
              </span>
            </div>

            <button
              type='button'
              onClick={handleGetLocation}
              disabled={locationLoading}
              className='w-full bg-white border border-[#ff4d2d] text-[#ff4d2d] px-4 py-2 rounded-lg font-semibold hover:bg-orange-100 transition disabled:opacity-60'
            >
              {locationLoading ? "Getting Location..." : "Capture Restaurant Location"}
            </button>

            {locationMessage && (
              <p className='text-sm mt-2 text-gray-700'>
                {locationMessage}
              </p>
            )}

            {latitude !== null && longitude !== null && (
              <p className='text-xs text-green-700 mt-2'>
                Coordinates captured: {latitude.toFixed(5)}, {longitude.toFixed(5)}
              </p>
            )}
          </div>

          {err && <p className='text-red-500 text-sm'>*{err}</p>}

          <button
            type='submit'
            disabled={loading || locationLoading}
            className='w-full bg-[#ff4d2d] text-white px-6 py-3 rounded-lg font-semibold shadow-md hover:bg-orange-600 hover:shadow-lg transition-all duration-200 cursor-pointer disabled:opacity-60'
          >
            {loading ? "Saving..." : "Save"}
          </button>
        </form>
      </div>
    </div>
  )
}

export default CreateEditShop
