
import { Routes, Route, Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Signup from './pages/signup'
import Signin from './pages/signin'
import ForgetPassword from './pages/forgetPassword'
import Home from './pages/Home'
import CreateEditShop from './pages/createEditShop'
import AddItem from './pages/addItem'
import useGetCurrentUser from './hooks/useGetCurrentUser'
import useGetCity from './hooks/useGetCity'
import useGetMyShop from './hooks/useGetMyShop'
import EditItem from './pages/EditItem'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import MyOrders from './pages/MyOrders'
import OwnerOrders from './pages/OwnerOrders'
import dotenv from "dotenv"
dotenv.config();

const serverUrl = import.meta.env.VITE_SERVER_URL;

const App = () => {
  useGetCurrentUser()
  useGetMyShop()
  useGetCity()

  const { userData } = useSelector(state => state.user)

  return (
    <Routes>
      <Route path='/signup' element={!userData ? <Signup /> : <Navigate to={"/"} />} />
      <Route path='/signin' element={!userData ? <Signin /> : <Navigate to={"/"} />} />
      <Route path='/forgetpassword' element={!userData ? <ForgetPassword /> : <Navigate to={"/"} />} />

      <Route path='/' element={userData ? <Home /> : <Navigate to={"/signin"} />} />
      <Route path='/create-edit-shop' element={userData ? <CreateEditShop /> : <Navigate to={"/signin"} />} />
      <Route path='/add-food' element={userData ? <AddItem /> : <Navigate to={"/signin"} />} />
      <Route path='/edit-item/:itemId' element={userData ? <EditItem /> : <Navigate to={"/signin"} />} />

      <Route path='/cart' element={userData ? <Cart /> : <Navigate to={"/signin"} />} />
      <Route path='/checkout' element={userData ? <Checkout /> : <Navigate to={"/signin"} />} />
      <Route
        path='/my-orders'
        element={userData ? <MyOrders /> : <Navigate to={"/signin"} />}
      />
      <Route
        path='/owner-orders'
        element={userData ? <OwnerOrders /> : <Navigate to={"/signin"} />}
      />
    </Routes>
  )
}

export default App
