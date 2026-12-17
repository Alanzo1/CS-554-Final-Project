import { useState } from "react";
import { useMutation } from "@apollo/client/react";
import { useNavigate, useLocation} from "react-router-dom";
import { LOGIN_USER } from "../../graphql/mutations.js";
import { GET_PROFILE } from "../../graphql/queries.js";
import { reconnectSocket } from "../../socket.js";

export default function Login() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const location = useLocation();
    const errorMessage = location.state?.error;


    const [login, { loading, error }] = useMutation(LOGIN_USER, { refetchQueries: [{ query: GET_PROFILE }], awaitRefetchQueries: true });
    const navigate = useNavigate();

    async function handleLogin(e) {
        e.preventDefault();

        try {
            const result = await login({ variables: { username, password } });
            reconnectSocket();
            console.log(result.data)
            navigate("/profile");
        } catch (err) {
            console.error(err);
        }
    }


    return (
        <main className="login">
            <h1>Login</h1>
            <form onSubmit={handleLogin}>
                <input type="text" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} required />
                <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button className="login-button" type="submit" disabled={loading}>
                    {loading ? "Logging in..." : "Login"}
                </button>

                {error && <p className="error">{error.message}</p>}
            </form>
            {errorMessage && <p className="error">{errorMessage}</p>}
            <p>Don't have an account? <a href="/signup">Sign up</a></p>
        </main>
    );
}
