import { NavLink } from "react-router-dom";
import { useQuery } from "@apollo/client/react";
import { GET_PROFILE } from "../graphql/queries.js";
import "./Navbar.css"

export default function Navbar() {
    const { data, loading, error } = useQuery(GET_PROFILE, { fetchPolicy: "network-only" });
    const user = data?.me;

    return (
        <nav className="navbar">
            <div className="nav-container">
                <div className="nav-links">
                    <NavLink to="/">Home</NavLink>
                    <NavLink to="/play">Play</NavLink>
                    <NavLink to="/problems">Problems</NavLink>
                    <NavLink to="/leaderboard">Leaderboard</NavLink>
                    <NavLink to="/profile">Profile</NavLink>
                    {!loading && !error && !user && (
                        <div className="navbar-auth">
                            <NavLink to="/login">Login</NavLink>
                            <NavLink to="/signup">Sign Up</NavLink>
                        </div>
                    )}
                </div>
            </div>
        </nav>
    )
}