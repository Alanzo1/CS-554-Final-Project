import { useNavigate } from "react-router-dom"

export default function Home() {
    const navigate = useNavigate();

    return (
        <main className="home">
            <h1>John Website</h1>
            <h2>The best programmer takes gold!</h2>
            <button className="play-button" onClick={() => navigate("/play")}>Play</button>
        </main>
    )
}