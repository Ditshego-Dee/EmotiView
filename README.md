# Sentilympus - Multi-Class Sentiment Analysis Dashboard

A production-ready React application for performing sophisticated sentiment analysis using the Google Gemini API. This dashboard supports single-text deep dives and high-performance batch processing of CSV/TXT files with comparative visualizations.

## Features

*   **Single Text Analysis**: Real-time classification (Positive/Negative/Neutral) with confidence scores, keyword extraction, and AI-generated explanations.
*   **Batch Processing**: Upload CSV or TXT files to analyze multiple records efficiently.
*   **Comparative Analysis**: Upload two datasets side-by-side to compare sentiment distributions (e.g., "Product Reviews A" vs "Product Reviews B").
*   **Visualizations**: Interactive Pie Charts and Bar Charts using Recharts.
*   **Export**: Download analysis results as CSV or PDF reports.
*   **Confidence Thresholding**: User-adjustable slider to filter high-confidence predictions.

## Prerequisites

*   Node.js (v18+)
*   A Google Gemini API Key (Paid tier recommended for high volume, but Free tier works for demos)

## Setup & Installation

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/your-username/sentilympus.git
    cd sentilympus
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Environment Configuration:**
    Create a `.env` file in the root directory (if using Vite/Create React App) or configure your build system to inject the API key.
    
    ```
    # For Vite users (most common modern React setup)
    VITE_API_KEY=your_gemini_api_key_here
    
    # Or strict process.env injection depending on bundler
    API_KEY=your_gemini_api_key_here
    ```
    
    *Note: The application code expects `process.env.API_KEY`. Ensure your bundler (Webpack/Vite) is configured to define this variable.*

4.  **Run the application:**
    ```bash
    npm start
    # or
    npm run dev
    ```

## Usage Guide

### Single Analysis
1.  Navigate to the **Single Analysis** tab.
2.  Type or paste text into the input area.
3.  Click **Analyze Text**.
4.  View the Sentiment tag, Confidence bar, Extracted Keywords, and the "AI Explanation".

### Comparative Batch Analysis
1.  Navigate to **Batch Processing**.
2.  Upload a primary CSV file (text in the first column).
3.  (Optional) Upload a secondary CSV file to compare.
4.  Wait for the batch process to complete (chunks of 5).
5.  Analyze the **Distribution Pie Chart** and **Comparison Bar Chart**.
6.  Export the detailed table via the **CSV** or **PDF** buttons.

## Technology Stack

*   **Core**: React 18, TypeScript
*   **Styling**: Tailwind CSS
*   **AI**: Google GenAI SDK (`@google/genai`) - Model: `gemini-2.5-flash`
*   **Viz**: Recharts
*   **Utils**: `jspdf` (PDF Export), `lucide-react` (Icons)