import { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import CodeEditor from '../components/CodeEditor.jsx';
import { GET_PROBLEM } from '../graphql/queries.js';
import { SUBMIT_SOLUTION } from '../graphql/mutations.js';
import { useParams } from 'react-router-dom';

function ProblemPage() {
    const { slug } = useParams();

    const { data: problemData, loading: problemLoading, error: problemError } =
        useQuery(GET_PROBLEM, { variables: { slug } });

    const [code, setCode] = useState(null);

    const [submitSolution, { data, loading, error }] = useMutation(SUBMIT_SOLUTION);

    if (problemLoading) return <p>Loading...</p>;
    if (problemError) return <p>{problemError.message}</p>;

    const problem = problemData?.problem;
    if (!problem) return <p>Problem not found</p>;

    const currentCode = code ?? problem.starterCode;

    const handleSubmit = () => {
        submitSolution({ variables: { problemSlug: problem.slug, code: currentCode, language: 'javascript' } });
    };

    const handleReset = () => {
        if (window.confirm('Reset sandbox to the starter code?')) {
            setCode(null);
        }
    };

    return (
        <div style={{ display: 'flex', gap: 16, padding: 16, textAlign: 'left' }}>
            <div style={{ flex: 1 }}>
                <h2>{problem.title}</h2>
                <p>{problem.description}</p>
                {problem.examples.map((ex, i) => (
                    <pre key={i}>
                        Input: {ex.input}
                        {'\n'}Output: {ex.output}
                    </pre>
                ))}
            </div>

            <div style={{ flex: 1 }}>
                <CodeEditor value={currentCode} onChange={setCode} height="70vh" />
                <button type="button" onClick={handleSubmit} disabled={loading} style={{ marginTop: 8 }}>
                    {loading ? 'Running...' : 'Submit'}
                </button>
                <button type="button" onClick={handleReset} style={{ marginTop: 8, marginLeft: 8 }}>
                    Reset
                </button>
                {error && <p>{error.message}</p>}
                {data && (
                    <p>
                        {data.submitSolution.error ??
                            `${data.submitSolution.passed}/${data.submitSolution.total} passed`}
                    </p>
                )}
            </div>
        </div>
    );
}

export default ProblemPage;
