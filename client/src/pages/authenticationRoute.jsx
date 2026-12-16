import { Navigate, Outlet } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import { GET_PROFILE } from '../graphql/queries.js';

export default function ProtectedRoute() {
    // Gets the user data to make sure that they are logged in so that they cannot access profile or play or specific matches.
    const { data, loading, error } = useQuery(GET_PROFILE, {
        fetchPolicy: 'network-only'
    });

    if (loading) return <p>Loading...</p>;
    if (error) return <p>{error.message}</p>;
    const user = data?.me;

    if (!user) {
        return (
            <Navigate
                to="/login"
                replace
                state={{
                    error: "Must be logged in"
                }}
            />
        );
    }

    return <Outlet />;
}