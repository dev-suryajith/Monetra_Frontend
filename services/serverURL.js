// The backend address comes from NEXT_PUBLIC_API_URL in the .env file.
// Without it the app calls /api on its own address, which next.config.ts
// passes on to the backend.
const serverURL = process.env.NEXT_PUBLIC_API_URL || "/api"
export default serverURL
