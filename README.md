
# Health Monitor Application

A web application for monitoring health metrics like heart rate, steps, and temperature with risk assessment capabilities.

## Project Structure

### Frontend (React)
- UI for displaying health metrics
- Charts for visualizing data
- Export functionality

### Backend (Flask)
- API endpoints for data storage and retrieval
- Machine learning for risk assessment
- Authentication system

## Setup Instructions

### Frontend
1. Install dependencies:
```
npm install
```

2. Start the development server:
```
npm run dev
```

### Backend
1. Navigate to the backend directory:
```
cd backend
```

2. Create a virtual environment:
```
python -m venv venv
```

3. Activate the virtual environment:
- On Windows:
```
venv\Scripts\activate
```
- On macOS/Linux:
```
source venv/bin/activate
```

4. Install dependencies:
```
pip install -r requirements.txt
```

5. Run the Flask server:
```
python run.py
```

## API Endpoints

### Authentication
- POST /api/auth/register - Register new user
- POST /api/auth/login - Login user
- GET /api/auth/logout - Logout user
- GET /api/auth/status - Get current authentication status

### Health Metrics
- POST /api/metrics - Save health metrics
- GET /api/metrics - Get all health metrics for a user
- GET /api/metrics/<type> - Get metrics of specific type
- GET /api/metrics/<type>/<start_date>/<end_date> - Get metrics by type and date range

### ML Predictions
- POST /api/predict - Get risk prediction based on health metrics
- GET /api/risks - Get all risk assessments for a user
- GET /api/risks/<start_date>/<end_date> - Get risk assessments by date range
