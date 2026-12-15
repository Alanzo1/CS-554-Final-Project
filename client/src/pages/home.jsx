export default function Home() {
    return (
        <main className="home">
            <h2>Battle game</h2>
            <button className="play-button" onClick={() => window.location.href = "/play"}>Play</button>
        </main>
    )
}