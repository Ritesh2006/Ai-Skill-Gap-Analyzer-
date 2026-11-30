from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_root_health():
    response = client.get("/")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert "version" in payload


def test_demo_login():
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "alex@example.com", "password": "demo123"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert payload["data"]["user"]["email"] == "alex@example.com"
    assert "access_token" in payload["data"]


def test_latest_interview_endpoint():
    response = client.get("/api/v1/interviews/latest")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True


def test_admin_analytics_live_telemetry():
    response = client.get("/api/v1/admin/analytics")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert "recent_traces" in payload["data"]


def test_jobs_search():
    response = client.get("/api/v1/jobs?query=Python")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert isinstance(payload["data"], list)


def test_resume_export_pdf_and_docx():
    resume_payload = {
        "fullName": "Alex Morgan",
        "targetRole": "Senior AI & Backend Engineer",
        "email": "alex@example.com",
        "phone": "+1-555-0100",
        "location": "San Francisco, CA",
        "github": "github.com/alex",
        "summary": "Built high-throughput R&D microservices handling >10k req/s & ML pipelines.",
        "skills": {
            "languages": "Python, C++, SQL",
            "mlFrameworks": "PyTorch, FastAPI",
            "toolsOps": "Docker & Kubernetes, CI/CD",
        },
        "experiences": [
            {
                "title": "Software Engineer",
                "company": "Acme & Co",
                "startDate": "2024",
                "endDate": "Present",
                "bullets": ["Reduced P99 latency by 42% < 80ms SLA"],
            }
        ],
        "projects": [
            {
                "title": "Real-Time Rig",
                "techStack": "React & FastAPI",
                "description": "Implemented Web Speech sync & facial expression engine.",
            }
        ],
        "education": {
            "degree": "B.Tech CS",
            "institution": "State Tech",
            "graduationYear": "2026",
            "gpa": "3.9",
        },
    }

    pdf_res = client.post("/api/v1/resume/export/pdf", json=resume_payload)
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert "Alex_Morgan_Resume.pdf" in pdf_res.headers.get("content-disposition", "")
    assert pdf_res.content.startswith(b"%PDF-")

    docx_res = client.post("/api/v1/resume/export/docx", json=resume_payload)
    assert docx_res.status_code == 200
    assert "wordprocessingml" in docx_res.headers["content-type"]
    assert "Alex_Morgan_Resume.docx" in docx_res.headers.get("content-disposition", "")
    assert docx_res.content.startswith(b"PK")
