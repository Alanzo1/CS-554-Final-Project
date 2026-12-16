import { useLocation, useParams } from "react-router-dom";

export default function Match() {
    const { matchId } = useParams();
    const match = useLocation().state;

    return (
        <main className="match">
            <div>
                <h1>Match</h1>
                {match ? (
                    <>
                        <p>Opponent: {match.opponent.username}</p>
                        <p>Problem: {match.problem.title}</p>
                    </>
                ) : (
                    <p>Match {matchId}</p>
                )}
            </div>
        </main>
    );
}

