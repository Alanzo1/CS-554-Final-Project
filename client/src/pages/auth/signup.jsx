import { useState } from "react";
import { useMutation } from "@apollo/client/react";
import { useNavigate } from "react-router-dom";
import { SIGNUP_USER } from "../../graphql/mutations.js";
export default function Signup() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [email, setEmail] = useState("");
    const [signup, { loading, error }] = useMutation(SIGNUP_USER);
    const navigate = useNavigate();

    async function handleSignup(e) {
        e.preventDefault();
        try {
            await signup({ variables: { username, email, password } });
            navigate("/login");
        } catch (err) {
            console.error(err);
        }
    }
    return (
        <main className="signup">
            <h1>Signup</h1>
            <form onSubmit={handleSignup}>
                <input
                    type="text"
                    placeholder="Username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                />
                <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />
                <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />
                <button className="signup-button" type="submit" disabled={loading}>
                    {loading ? "Signing up..." : "Signup"}
                </button>

                {error && <p className="error">{error.message}</p>}
            </form>
            <p>Already have an account? <a href="/login">Login</a></p>
        </main>
    );
}