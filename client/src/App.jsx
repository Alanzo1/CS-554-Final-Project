import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/home";
import Login from "./pages/auth/login";
import Signup from "./pages/auth/signup";
import Play from "./pages/play";
import Problems from "./pages/problems/problems";
import Match from "./pages/match";
import Leaderboard from "./pages/info/leaderboard";
import Profile from "./pages/info/profile";
import NotFound from "./pages/notfound";
import ProblemPage from "./pages/ProblemPage";
import ProtectedRoute from "./pages/authenticationRoute";

import "./App.css";
import Navbar from "./components/navbar";

export default function App() {
    return (
        <BrowserRouter>
            <Navbar />

            <Routes>

                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route element={<ProtectedRoute />}> //keep unauthed out
                    <Route path="/play" element={<Play />} />
                    <Route path="/match/:matchId" element={<Match />} />
                    <Route path="/profile" element={<Profile />} />
                </Route>
                <Route path="/problems" element={<Problems />} />
                <Route path="/problems/:slug" element={<ProblemPage />} />
                <Route path="/leaderboard" element={<Leaderboard />} />
                <Route path="*" element={<NotFound />} />
            </Routes>
        </BrowserRouter>
    );
}
