import { useLocation, useParams, Link, useNavigate } from "react-router-dom";
import ProblemSolver from "../components/ProblemSolver.jsx";
import { useEffect, useState } from "react";
import { socket, connectSocket, getSavedMatch } from "../socket.js";

export default function Match() {
    const { matchId } = useParams();
    const location = useLocation();
    const saved = getSavedMatch();
    const match = location.state ?? (saved?.matchId ? saved : null);
    const [result, setResult] = useState(null);
    const navigate = useNavigate();
    const [leaveError, setLeaveError] = useState(null);

    const leaveMatch = () => {
        if (!window.confirm('Leave the match? Your opponent will win.')) return;
        setLeaveError(null);
        socket.timeout(5000).emit('match:forfeit', (err, res) => {
            if (err) return setLeaveError('server did not respond, try again');
            if (!res.ok) return setLeaveError(res.error);
        });
    }

    useEffect(() => {
        connectSocket();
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
                        
                        {!result && (
                            <button type="button" className="leave-button" onClick={leaveMatch}>
                                Leave match
                            </button>
                        )}
                        {leaveError && <p>{leaveError}</p>}

                        {result && (
                            <div className={`match-result ${won ? 'won' : 'lost'}`}>
                                <h2>
                                    {won ? 'You won!' : `${result.winner.username} won`}
                                    {result.reason === 'forfeit' && ` (${result.loser.username} left)`}

                                </h2>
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

