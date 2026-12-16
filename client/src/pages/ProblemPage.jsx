import { useParams } from 'react-router-dom';
import ProblemSolver from '../components/ProblemSolver.jsx';

function ProblemPage() {
    const { slug } = useParams();

    return (
        <main className='problem-page'>
            <ProblemSolver slug={slug} />
        </main>
    );
}

export default ProblemPage;
