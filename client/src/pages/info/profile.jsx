import { useQuery } from "@apollo/client/react";
import { GET_PROFILE } from "../../graphql/queries.js";
import { Link } from "react-router-dom";
import { Navigate } from "react-router-dom";

export default function Profile() {
    const { data, loading, error } = useQuery(GET_PROFILE, { fetchPolicy: "network-only" });

    if (loading) return <p>Loading...</p>;
    if (error) return <p>{error.message}</p>;

    const user = data?.me;

    return (
        <main className="profile">
            <h1>Profile</h1>
            <div className="profile-info">
                <p>Username: {user.username}</p>
                <p>Email: {user.email}</p>
            </div>
            <div className="profile-stats">
                <p>Elo: {user.elo}</p>
                <p>Wins: {user.wins}</p>
                <p>Losses: {user.losses}</p>
            </div>
            <Link to="/logout">Logout</Link>
        </main>
    )
}