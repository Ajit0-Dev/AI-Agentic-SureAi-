# API and Provider Rotation Logic in SUreAI

The SUreAI project implements robust API key and provider rotation mechanisms to ensure high availability and uninterrupted workflows, especially when dealing with rate limits or quota exhaustion from LLM providers.

Based on the source code (specifically `llm_manager.py` and `gemini_api_key_manager.py`), here is a detailed breakdown of how the logic is implemented and how it can be optimized.

## 1. Current Implementation

The rotation logic is handled at two levels: **Key-level rotation** (switching API keys within the same provider) and **Provider-level rotation** (switching to a completely different LLM provider).

### A. General LLM Manager (`llm_manager.py`)
This module serves as the primary router and manages a SQLite database table (`llm_configs`) that acts as the single source of truth for providers and keys.

*   **Key Rotation (`rotate_key`)**:
    *   When an API request fails due to quota limits, the system triggers `rotate_key(current_key)`.
    *   It locates the failing key in the `llm_configs` table and marks it as exhausted (`is_exhausted = 1`).
    *   It then queries the database for another non-exhausted, enabled key for the same provider, ordered by priority.
    *   If found, the new key is marked as the default (`is_default = 1`), allowing subsequent requests to use it automatically.

*   **Provider Rotation (`rotate_provider`)**:
    *   If all keys for a specific provider are exhausted (or if the provider itself is down), the system can fall back to a different provider.
    *   It fetches all available provider configurations ordered by `priority`.
    *   It shifts the default status to the next available provider in the list, ensuring the system can fall back from Gemini to OpenAI, Groq, etc., if configured.

*   **Synchronization (`sync_with_app_config`)**:
    *   Ensures that keys added or removed via the UI (`AppConfig`) are synchronized down to the SQLite `llm_configs` table for backend usage.

### B. Gemini-Specific Key Manager (`gemini_api_key_manager.py`)
This module handles key management specifically tailored for Gemini APIs, using a JSON-based configuration file (`gemini_api_keys.json`).

*   **State Management**: It maintains an in-memory and JSON-backed list of keys, the `current_key_index`, and a dictionary of `exhausted_keys` tracking timestamps and reasons (e.g., `quota_exhausted`).
*   **Error Inspection (`handle_api_error`)**: It inspects error messages for specific strings like `"quota exceeded"`, `"rate limit"`, and `"insufficient quota"`.
*   **Rotation Strategy**:
    *   If it detects a quota error, it marks the current key as exhausted and shifts `current_key_index` to the next available unexhausted key.
    *   For transient rate limits (e.g., `"too many requests"`), it relies on retry/backoff mechanisms instead of immediately rotating the key.

---

## 2. Optimization Opportunities

While the current implementation covers the necessary failovers, there are several areas where the logic can be streamlined and optimized for better performance and maintainability:

### A. Unify State Management (Single Source of Truth)
**Current Issue:** The system uses two separate persistence layers: a SQLite database (`llm_configs` in `llm_manager.py`) and a JSON file (`gemini_api_keys.json` in `GeminiAPIKeyManager`). This dual-state management can lead to desynchronization (e.g., a key marked exhausted in JSON but not in SQLite).
**Optimization:** Deprecate the JSON file approach. Force the `GeminiAPIKeyManager` to interface directly with the `LLMManager` / SQLite database for fetching keys, updating exhaustion status, and selecting the active key.

### B. Implement Time-Based Auto-Reset (Cooldowns)
**Current Issue:** Exhausted keys require manual resets or a blanket `reset_exhausted_keys()` call.
**Optimization:** LLM quotas often reset daily, and rate limits reset in minutes. 
*   Add a timestamp check during key selection. If a key was marked exhausted due to a *rate limit*, auto-reset it after 5 minutes.
*   If exhausted due to *daily quota*, auto-reset it at midnight UTC (or 24 hours after the timestamp).

### C. Concurrency and Race Condition Mitigation
**Current Issue:** In a highly concurrent environment (multiple agents making parallel LLM calls), several threads might encounter a quota error simultaneously and trigger `rotate_key` concurrently.
**Optimization:** 
*   Use robust row-level locking (e.g., `SELECT ... FOR UPDATE` equivalent in SQLite, or a Redis-based distributed lock) during the rotation process in `LLMManager`.
*   Ensure that if Thread A rotates the key, Thread B recognizes the rotation and uses the new key instead of attempting to rotate again.

### D. Proactive Health Checks
**Current Issue:** Keys are only discovered to be exhausted when a user/agent workflow fails, which introduces latency.
**Optimization:** Implement a background worker (e.g., Celery or an async task) that periodically sends lightweight ping requests to the configured providers to verify key validity and quota status *before* they are needed for heavy workflows.

### E. Differentiate Error Types Better
**Optimization:** Further refine `handle_api_error` to distinguish between "Invalid API Key" (which should permanently disable the key), "Rate Limit" (which should temporarily pause the key for a few minutes), and "Quota Exhausted" (which pauses the key for the day). Update the database schema to store the *reason* for exhaustion to drive these specific cooldowns.
