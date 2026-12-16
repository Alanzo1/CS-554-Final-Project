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

    const result = data?.submitSolution;
    let terminalLines = ['Submit your code to see the result'];
    let terminalColor = '#ccc';
    if (loading) {
        terminalLines = ['> Running tests...'];
    } else if (error) {
        terminalLines = ['> Error', error.message];
        terminalColor = '#f48771';
    } else if (result) {
        const accepted = !result.error && result.passed === result.total;
        terminalLines = [
            accepted ? '> Accepted' : '> Failed',
            `Passed: ${result.passed}/${result.total}`,
            `Runtime: ${result.runtimeMs} ms`
        ];
        if (result.error) terminalLines.push(result.error);

        // Example tests show their details
        result.results.forEach((test, i) => {
            if (test.hidden) return;
            const status = !test.ran ? '- Not run' : test.passed ? 'Passed' : 'Failed';
            terminalLines.push('', `Test ${i + 1}: ${status}`, `  Input: ${test.input}`, `  Expected: ${test.expected}`);
            if (test.actual !== null) terminalLines.push(`  Got: ${test.actual}`);
        });

        // Hidden tests only show a count
        const hiddenTests = result.results.filter((test) => test.hidden);
        if (hiddenTests.length > 0) {
            const hiddenPassed = hiddenTests.filter((test) => test.passed).length;
            const hiddenNotRun = hiddenTests.filter((test) => !test.ran).length;
            terminalLines.push(
                '',
                `Hidden tests: ${hiddenPassed}/${hiddenTests.length} passed` +
                (hiddenNotRun > 0 ? ` (${hiddenNotRun} not run)` : '')
            );
        }

        if (result.output) terminalLines.push('', 'Output:', result.output);
        terminalColor = accepted ? '#89d185' : '#f48771';
    }

    return (
        <main className='problem-page'>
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
                    <CodeEditor value={currentCode} onChange={setCode} height="55vh" />
                    <button type="button" onClick={handleSubmit} disabled={loading} style={{ marginTop: 8 }}>
                        {loading ? 'Running...' : 'Submit'}
                    </button>
                    <button type="button" onClick={handleReset} style={{ marginTop: 8, marginLeft: 8 }}>
                        Reset
                    </button>
                    <pre
                        style={{
                            marginTop: 8,
                            padding: 12,
                            height: 220,
                            overflowY: 'auto',
                            background: '#1e1e1e',
                            color: terminalColor,
                            fontFamily: 'monospace',
                            whiteSpace: 'pre-wrap'
                        }}
                    >
                        {terminalLines.join('\n')}
                    </pre>
                </div>
            </div>
        </main>
    );
}

export default ProblemPage;
