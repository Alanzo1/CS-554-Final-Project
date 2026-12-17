import { useQuery, useMutation, useApolloClient } from "@apollo/client/react";
import { GET_PROFILE } from "../../graphql/queries.js";
import { useNavigate } from 'react-router-dom';
import { LOGOUT_USER } from "../../graphql/mutations.js";
import { clearSavedMatch, disconnectSocket } from "../../socket.js";

export default function Profile() {
    const { data, loading, error } = useQuery(GET_PROFILE, { fetchPolicy: "network-only" });
    const [logout] = useMutation(LOGOUT_USER);
    const client = useApolloClient();
    const navigate = useNavigate();

    if (loading) return <p>Loading...</p>;
    if (error) return <p>{error.message}</p>;

    const user = data?.me;


    async function handleLogout() {
        try {
            const { data } = await logout();
            if (data?.logout) {
                await client.clearStore();
                await client.refetchQueries({ include: [GET_PROFILE] });
                navigate("/", { replace: true });
                disconnectSocket();
                clearSavedMatch();
            }
        } catch (err) {
            console.error(err);
        }
    }

    return (
        <main className="profile">
            <div className="container">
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
                <button onClick={handleLogout}>Logout</button>
            </div>
        </main>
    )
}