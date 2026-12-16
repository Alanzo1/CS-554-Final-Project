import { Link } from "react-router-dom";
import { useQuery } from "@apollo/client/react";
import { GET_PROBLEMS } from "../../graphql/queries.js";
import "./problems.css"

export default function Problems() {
    const { data, loading, error } = useQuery(GET_PROBLEMS);

    if (loading) return <p>Loading...</p>;
    if (error) return <p>{error.message}</p>;

    return (
        <main className="probs">
            <div>
                <h1>Problems</h1>
                <h2>Practice with these sample problems!</h2>
                {data.problems.length === 0 ? (
                    <p>No problems yet</p>
                ) : (
                    <ul className="problems-list">
                        {data.problems.map((problem) => (
                            <li className="problem-item" key={problem._id}>
                                <Link className="prob-link" to={`/problems/${problem.slug}`}>{problem.title}</Link>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </main>
    );
}
