import { useLocation, useParams } from "react-router-dom";
import ProblemSolver from "../components/ProblemSolver.jsx";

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
                        <ProblemSolver slug={match.problem.slug} />
                    </>
                ) : (
                    <p>Match {matchId}</p>
                )}
            </div>
        </main>
    );
}

