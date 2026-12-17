import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import axios from 'axios'
import {setAddress, setCity, setState } from '../redux/userSlice'

function useGetCity() {
    const dispatch = useDispatch()
    const {userData}=useSelector(state=>state.user)
    const apiKey=import.meta.env.VITE_GEOAPIKEY

    useEffect(() => {
        if (!navigator.geolocation) return

        navigator.geolocation.getCurrentPosition(async (position) => {
            const latitude = position.coords.latitude
            const longitude = position.coords.longitude
            const result = await axios.get(`https://api.geoapify.com/v1/geocode/reverse?lat=${latitude}&lon=${longitude}&format=json&apiKey=${apiKey}`)
            const location = result?.data?.results?.[0]

            dispatch(setCity(location?.city || ""))
            dispatch(setState(location?.state || ""))
            dispatch(setAddress(location?.address_line2 || location?.address_line1 || ""))
        })
    }, [userData, dispatch, apiKey])
}

export default useGetCity
