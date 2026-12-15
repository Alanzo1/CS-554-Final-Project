import { Link } from "react-router-dom";
import { useQuery } from "@apollo/client/react";
import { GET_PROBLEMS } from "../../graphql/queries.js";

export default function Problems() {
    const { data, loading, error } = useQuery(GET_PROBLEMS);

    if (loading) return <p>Loading...</p>;
    if (error) return <p>{error.message}</p>;

    return (
        <div>
            <h1>Problems</h1>
            {data.problems.length === 0 ? (
                <p>No problems yet</p>
            ) : (
                <ul>
                    {data.problems.map((problem) => (
                        <li key={problem._id}>
                            <Link to={`/problems/${problem.slug}`}>{problem.title}</Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
