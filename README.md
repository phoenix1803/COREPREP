# COREPREP

A web-based learning platform for exam preparation with mock tests, subject management, and user progress tracking.

## Features

- User authentication (signup/login)
- Subject-based question organization
- Mock test functionality
- User dashboard and profile management
- Leaderboard system
- AI-powered question generation
- Progress tracking

## Prerequisites

- Node.js (v14 or higher)
- PostgreSQL database
- npm or yarn package manager

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd COREPREP
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the root directory with the following variables:
```
DATABASE_URL=your_postgresql_connection_string
SESSION_SECRET=your_session_secret_key
PORT=3000
```

4. Initialize the database:
```bash
psql -U your_username -d your_database -f init_db.sql
psql -U your_username -d your_database -f create_additional_info.sql
psql -U your_username -d your_database -f seed_questions_fixed.sql
```

## Running the Application

Development mode (with auto-restart):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

The application will be available at `http://localhost:3000`

## Project Structure

```
COREPREP/
├── routes/          # Route handlers
├── views/           # EJS templates
├── public/          # Static assets
├── db.js            # Database connection
├── server.js        # Application entry point
└── *.sql            # Database initialization scripts
```

## Technologies Used

- Node.js & Express.js
- PostgreSQL
- EJS templating
- bcrypt for password hashing
- express-session for session management
- Google Generative AI / OpenAI integration

## License

ISC
