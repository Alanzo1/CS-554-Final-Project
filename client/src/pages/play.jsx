import { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from 'react-router-dom';
import { socket, connectSocket, getSavedMatch } from '../socket.js';
import "./play.css"

export default function Play() {
    const navigate = useNavigate();
    const savedMatch = getSavedMatch();
    const [status, setStatus] = useState('idle');
    const [error, setError] = useState(null);

    const searchingRef = useRef(false);
    const setSearching = (value) => {
        searchingRef.current = value;
        setStatus(value ? 'searching' : 'idle');
    };

    useEffect(() => {
        connectSocket();

        const onMatchFound = (match) => {
            searchingRef.current = false;
            navigate(`/match/${match.matchId}`, { state: match });
        };

        // server restarts queue 
        // user rejoin if previously searching
        const onConnect = () => {
            if (searchingRef.current) socket.emit('queue:join');
        }

        const onConnectError = (e) => {
            if (e.message === 'unauthorized') setError('You need to login to play.');
        }

        socket.on('match:found', onMatchFound);
        socket.on('connect', onConnect);
        socket.on('connect_error', onConnectError);

        return () => {
            socket.off('match:found', onMatchFound);
            socket.off('connect', onConnect);
            socket.off('connect_error', onConnectError);

            // left page while searching for match
            if (searchingRef.current) {
                socket.emit('queue:leave');
                searchingRef.current = false
            }
        };
    }, [navigate]);

    const findMatch = () => {
        setError(null);
        setStatus('joining');

        // fail after 5 secs of searching
        socket.timeout(5000).emit('queue:join', (err, res) => {
            if (err) {
                setStatus('idle');
                return setError('Server did not respond. Make sure you are logged in.');
            }
            if (!res.ok) {
                setStatus('idle');
                return setError(res.error);
            }
            setSearching(true);
        });
    };

    const cancel = () => {
        socket.emit('queue:leave');
        setSearching(false);
    };

    return (
        <main className="play-page">
            <div>
                <header>
                    <h1>Play</h1>
                    <p className="play-desc">Test your skills against other players!</p>
                </header>

                {savedMatch && (
                    <p>
                        You're in a match against <strong>{savedMatch.opponent.username}</strong>.{' '}
                        <Link to={`/match/${savedMatch.matchId}`} state={savedMatch}>Return to match</Link>
                    </p>
                )}

                {status === 'searching' ? (
                    <>
                        <p>Searching for an opponent...</p>
                        <button className="cancel-button" type="button" onClick={cancel}>Cancel</button>
                    </>
                ) : (
                    <button className="play-button" type="button" onClick={findMatch} disabled={status === 'joining'}>
                        {status === 'joining' ? 'Joining...' : "Find Match"}
                    </button>
                )}

                {error && <p>{error}</p>}
            </div>
        </main>
    )
}