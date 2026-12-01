import { useState } from 'react';
import CodeEditor from '../components/CodeEditor.jsx';

// Hardcoded placeholder
const problem = {
  slug: 'placeholder-problem',
  title: 'Placeholder Problem',
  description: 'Placeholder description: John Website',
  examples: [{ input: 'John', output: 'Website' }, { input: 'Something', output: 'Else' }],
  starterCode: ''
};

function ProblemPage() {
  const [code, setCode] = useState(problem.starterCode);

  const handleSubmit = () => {
    // Setup send code to the submitSolution mutation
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
        <CodeEditor value={code} onChange={setCode} height="70vh" />
        <button type="button" onClick={handleSubmit} style={{ marginTop: 8 }}>
          Submit
        </button>
      </div>
    </div>
  );
}

export default ProblemPage;
