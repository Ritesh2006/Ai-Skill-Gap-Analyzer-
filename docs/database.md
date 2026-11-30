# Database Architecture Documentation — MongoDB Async Engine

The system uses **MongoDB (Motor AsyncIO Driver)** for document storage, high horizontal scalability, and JSON-native AI workflows (RAG documents, resumes, ATS scoring, agent traces, and roadmaps).

---

## MongoDB Collections & Schema Specification

### 1. `users`
* **Indexes**: `email` (Unique)
* **Fields**:
  - `id`: String (UUID)
  - `email`: String (Unique)
  - `password_hash`: String (bcrypt)
  - `full_name`: String
  - `role`: String (`STUDENT`, `PROFESSIONAL`, `ADMIN`)
  - `is_active`: Boolean
  - `created_at`: ISO8601 Timestamp
  - `updated_at`: ISO8601 Timestamp

### 2. `user_profiles`
* **Indexes**: `user_id` (Unique)
* **Fields**:
  - `user_id`: String (FK reference)
  - `bio`, `education_level`, `university`, `degree`, `graduation_year`
  - `career_goal`, `preferred_industry`, `target_role`, `experience_level`
  - `career_readiness_score`: Float
  - `career_direction`: String
  - `confidence`: Float
  - `strengths`: Array of Strings
  - `weaknesses`: Array of Strings
  - `career_dna`: Embedded JSON Object

### 3. `resumes`
* **Indexes**: `user_id` (Ascending)
* **Fields**:
  - `id`: String (UUID)
  - `user_id`: String
  - `filename`: String
  - `raw_text`: String
  - `ats_score`, `formatting_score`, `technical_score`, `project_score`, `impact_score`, `experience_score`
  - `parsed_data`: Embedded Document
  - `recommendations`: Array of Strings
  - `created_at`: ISO8601 Timestamp

### 4. `careers` & `skills`
* **Indexes**: `title` (Unique on careers), `name` (Unique on skills)
* **Fields**:
  - `title`, `description`, `industry`, `avg_salary`, `market_demand`
  - `required_skills`: Array of Strings
  - `difficulty`: String
  - `growth_rate`: String

### 5. `roadmaps`
* **Indexes**: `user_id` (Ascending)
* **Fields**:
  - `id`: String
  - `user_id`: String
  - `target_role`: String
  - `total_phases`: Integer
  - `progress_percentage`: Float
  - `phases`: Array of Phase Documents (courses, projects, milestones)
  - `created_at`: ISO8601 Timestamp

### 6. `interviews`
* **Indexes**: `user_id` (Ascending)
* **Fields**:
  - `id`: String
  - `user_id`: String
  - `target_role`: String
  - `status`: String (`IN_PROGRESS`, `COMPLETED`)
  - `overall_score`, `communication_score`, `technical_score`, `domain_score`
  - `questions`: Array of Question Documents
  - `evaluations`: Embedded Feedback Document

### 7. `jobs`
* **Indexes**: Text index on `("title", "text")` and `("skills", "text")`
* **Fields**:
  - `id`: String
  - `title`, `company`, `location`, `is_remote`, `salary`, `description`
  - `skills`: Array of Strings
  - `source`: String
  - `posted_at`: ISO8601 Timestamp
