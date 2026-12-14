import { useParams } from "react-router-dom";

export default function Match() {
    const { matchId } = useParams();

    return <h1>Match: {matchId}</h1>;
}