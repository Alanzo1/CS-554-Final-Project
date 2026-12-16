import { useLocation, useParams, Link } from "react-router-dom";
import ProblemSolver from "../components/ProblemSolver.jsx";
import { socket } from "../socket.js";
import { useEffect, useState } from "react";

export default function Match() {
    const { matchId } = useParams();
    const match = useLocation().state;
    const [result, setResult] = useState(null);

    useEffect(() => {
        const onMatchOver = (data) => {
            if (data.matchId === matchId) setResult(data);
        };

        socket.on('match:over', onMatchOver);
        return () => socket.off('match:over', onMatchOver);
    }, [matchId]);

    const won = result && match && result.winner.id !== match.opponent.id;

    return (
        <main className="match">
            <div>
                <h1>Match</h1>
                {match ? (
                    <>
                        <p>Opponent: {match.opponent.username}</p>

                        {result && (
                            <div className={`match-result ${won ? 'won' : 'lost'}`}>
                                <h2>{won ? 'You won!' : `${result.winner.username} won`}</h2>
                                {result.eloChange > 0 && (
                                    <p>ELO {won ? '+' : '-'}{result.eloChange}</p>
                                )}
                                <Link to="/play">Play again</Link>
                            </div>
                        )}

                        <ProblemSolver slug={match.problem.slug} matchId={matchId} locked={Boolean(result)} />
                    </>
                ) : (
                    <p>Match {matchId}</p>
                )}
            </div>
        </main>
    );
}

