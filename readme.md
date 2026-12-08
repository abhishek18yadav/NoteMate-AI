# NoteMate AI

NoteMate AI is a full-stack personal knowledge and productivity application for securely creating, organizing, and searching notes.

## Features

- Create, edit, tag, and delete notes
- Manage associated to-do lists
- Automatically extract tasks from note content
- Generate AI summaries of notes
- Chat with an AI assistant grounded in the user's saved notes
- Maintain AI chat history
- Sign up and sign in with JWT authentication
- Responsive note and assistant panels

## Technology

- Frontend: React 19, Vite, Tailwind CSS, SWR, Axios
- Backend: Node.js, Express, MongoDB, Mongoose
- AI: Google Gemini through `@google/genai`
- Authentication: bcrypt password hashing and JSON Web Tokens
- Development database: temporary in-memory MongoDB when no connection string is configured

## Project Structure

- `frontend/` - React and Vite user interface
- `backend/` - Express REST API and MongoDB models
- `app/` - Separate Next.js scaffold
- `components/` - Shared UI components
- `public/` - Static assets

## API

The backend provides REST endpoints for authentication, notes, to-dos, AI actions, and chat history under `/api`.

## Running Locally

Use Node.js 20 or newer.

```bash
# Frontend
cd frontend
npm install
npm dev

# Backend
cd backend
npm install
npm dev
Backend - [https://notemate-ai-8zxb.onrender.com]
Frontend-[https://notemateai20.netlify.app/]

Env.
PORT - Backend port
SECRET - JWT signing secret
MONGODB_CONNECTION_STRING - MongoDB connection URI
key - Google Gemini API key
GEMINI_MODEL - Optional Gemini model name
CLIENT_URL - Allowed frontend origin
