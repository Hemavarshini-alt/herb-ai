import { BrowserRouter, Routes, Route } from "react-router-dom"

import Login from "./pages/Login"
import Register from "./pages/Register"
import Dashboard from "./pages/Dashboard"
import Upload from "./pages/Upload"
import Result from "./pages/Result"
import Report from "./pages/Report"
import PlantReference from "./pages/PlantReference"
import "./App.css"

function App() {

  return (
    <BrowserRouter>

      <Routes>

        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/upload" element={<Upload />} />
        <Route path="/result" element={<Result />} />
        <Route path="/report" element={<Report />} />
        <Route path="/plants" element={<PlantReference />} />

      </Routes>

    </BrowserRouter>
  )
}

export default App