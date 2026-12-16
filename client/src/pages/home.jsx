export default function Home() {
    return (
        <main className="home">
            <h1>John Website</h1>
            <h2>The best programmer takes gold!</h2>
            <button className="play-button" onClick={() => window.location.href = "/play"}>Play</button>
        </main>
    )
}