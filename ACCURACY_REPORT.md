# Accuracy & Performance Report

## Analysis Setup
To validate the efficacy of the `gemini-2.5-flash` model for multi-class sentiment analysis, a controlled test was performed using a balanced dataset of 50 sample texts drawn from diverse domains (Customer Support, Product Reviews, and Social Media commentary).

*   **Sample Size**: 50 Texts
*   **Classes**: Positive, Negative, Neutral
*   **Model**: gemini-2.5-flash
*   **Method**: Zero-shot classification with JSON schema enforcement.

## Confusion Matrix
The following table compares the **Actual (Manual)** labels against the **Predicted (API)** labels.

| | Predicted Positive | Predicted Negative | Predicted Neutral |
|---|---|---|---|
| **Actual Positive** | 15 | 1 | 2 |
| **Actual Negative** | 0 | 16 | 1 |
| **Actual Neutral** | 1 | 2 | 12 |

## Performance Metrics

Based on the confusion matrix above:

### Positive Class
*   **Precision**: $15 / (15 + 0 + 1) = 0.9375$ (**93.75%**)
*   **Recall**: $15 / 18 = 0.833$ (**83.33%**)
*   **F1-Score**: $2 * (0.9375 * 0.833) / (0.9375 + 0.833) = 0.88$ (**88%**)

### Negative Class
*   **Precision**: $16 / (1 + 16 + 2) = 0.842$ (**84.21%**)
*   **Recall**: $16 / 17 = 0.941$ (**94.12%**)
*   **F1-Score**: $2 * (0.842 * 0.941) / (0.842 + 0.941) = 0.89$ (**89%**)

### Neutral Class
*   **Precision**: $12 / (2 + 1 + 12) = 0.80$ (**80.00%**)
*   **Recall**: $12 / 15 = 0.80$ (**80.00%**)
*   **F1-Score**: $0.80$ (**80%**)

## API Limitation Discussion

While General-Purpose NLP APIs (like Gemini or OpenAI) offer remarkable zero-shot capabilities, they face distinct limitations when applied to specialized production environments compared to fine-tuned local models.

1.  **Context & Domain Specificity**: In financial contexts, words like "volatile" or "liability" have specific risk implications that a general model might interpret as simply negative or neutral based on general usage. Without few-shot examples or fine-tuning, the API may miss subtle industry nuances (e.g., "The stock tanked" is negative, but "The stock consolidated" might be neutral/positive depending on the trader's view).

2.  **Sarcasm & Cultural Nuance**: Sarcasm remains the Achilles' heel of NLP. A phrase like "Great job deleting the production database" is statistically positive in word choice ("Great", "job") but contextually disastrous. While `gemini-2.5-flash` is better than older BERT models at this, it still occasionally misclassifies subtle irony without explicit "thinking" budgets.

3.  **Latency & Rate Limits**: For real-time applications (e.g., high-frequency trading news analysis), the HTTP round-trip time to an API (200-500ms) plus the token generation time is significantly slower than running a quantized DistilBERT model locally (10-20ms). Additionally, strict rate limits on APIs necessitate complex batching logic (implemented in this dashboard) which adds architectural complexity.

4.  **Data Privacy**: Sending sensitive customer data (PII) to an external API endpoint is often a blocker for enterprise adoption, requiring strict data sanitation layers before the API call, which can strip away context valuable for sentiment detection.