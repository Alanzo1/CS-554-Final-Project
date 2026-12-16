import { useQuery } from "@apollo/client/react";
import { GET_LEADERBOARD } from "../../graphql/queries.js"
import "./leaderboard.css"
export default function Leaderboard() {
    const { data, loading, error } = useQuery(GET_LEADERBOARD);

    if (loading) return <p>Loading...</p>
    if (error) return <p>{error.message}</p>

    const users = data.leaderboard;

    return (
        <main className="leaderboard">
            <h1>Leaderboard</h1>
            <ol className="leaderboard-list">
                {users.map((user, index) => (
                    <li key={user._id} className="player">
                        <span className="rank">{index + 1}</span>
                        <div className="leaderboard-card">
                            <div className="card-header">
                                <span className="board-name">{user.username}</span>
                                <span className="board-elo">Elo: {user.elo}</span>
                            </div>
                            <div className="card-lower">
                                <span className="board-wins">Wins: {user.wins}</span>
                                <span className="board-losses">Losses: {user.losses}</span>
                            </div>
                        </div>
                    </li>
                )
                )}
            </ol>
        </main>
    )
}