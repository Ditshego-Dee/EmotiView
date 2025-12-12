# Project Documentation

## API Selection Justification
For this project, we selected the **Google Gemini API** (`gemini-2.5-flash`) over strictly using Hugging Face Inference API or AWS Comprehend for several strategic reasons:

1.  **Structured JSON Output**: The Google GenAI SDK supports `responseSchema`. This guarantees that the model returns valid JSON with the exact fields we need (`sentiment`, `confidence`, `keywords`). Hugging Face inference endpoints often return raw probabilities that require manual thresholding and don't natively extract keywords or explanations in a single pass.
2.  **Reasoning Capability**: Unlike a standard BERT classification head which outputs a simple label, Gemini is a Generative LLM. This allows us to ask *why* a sentiment was chosen (the "Explanation" feature) and extract "Key Drivers" (Keywords) in the same API call, reducing the number of requests and complexity.
3.  **Cost & Speed**: `gemini-2.5-flash` is optimized for high-throughput, low-latency tasks, making it cost-competitive with hosting dedicated endpoints on Hugging Face for batch processing.

## Implementation Challenges

### 1. State Management with Batching
Handling large CSV uploads in a browser-based React app is challenging.
*   **Solution**: We utilized the native `FileReader` API to parse text client-side.
*   **Concurrency**: To prevent hitting API rate limits, we implemented a chunking mechanism (Batch Size: 5) in `geminiService.ts`. This processes requests in parallel groups rather than flooding the API with 1000 requests simultaneously.

### 2. Type Safety & Schema Validation
Ensuring the AI response matched our TypeScript interfaces was critical.
*   **Solution**: We utilized the `SchemaType` features of the `@google/genai` SDK to enforce a strict output schema. This minimizes runtime errors where the UI expects an array of strings for keywords but receives a single string.

### 3. Visualizing Comparative Data
Mapping two distinct asynchronous datasets (Source A and Source B) onto a unified Recharts axis required normalization.
*   **Solution**: We created a transformer function that aggregates sentiment counts from both result arrays and merges them into a single data structure keyed by sentiment type, allowing the Bar Chart to render side-by-side columns effortlessly.

## User Guide

### Tab 1: Single Analysis
The "Real-time Analysis" view is designed for deep-diving into individual feedback.
*   **Input**: Paste an email, tweet, or review.
*   **Output**:
    *   **Sentiment Tag**: Color-coded (Green/Red/Gray).
    *   **Confidence Meter**: Visual bar showing model certainty.
    *   **Key Drivers**: Specific words the AI identified as influential.
    *   **Explanation**: A natural language summary of the decision logic.

### Tab 2: Batch Analysis & Comparison
Designed for bulk processing.
1.  **Primary Upload**: Click "Upload CSV" in the left box. Select a file where the first column contains the text.
2.  **Comparison (Optional)**: Click "Upload CSV" in the right box (e.g., uploading "Competitor Reviews").
3.  **Visuals**:
    *   The **Pie Chart** shows the overall mood of the Primary Source.
    *   If a second file is uploaded, the **Bar Chart** appears, comparing Positive/Negative ratios side-by-side.
4.  **Export**: Use the PDF button to generate a clean, executive summary report for stakeholders.