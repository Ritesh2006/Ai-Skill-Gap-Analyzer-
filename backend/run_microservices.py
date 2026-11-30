"""
Local Microservices Launcher
Runs all 3 microservices concurrently in separate processes for local testing.
- Auth Service:   http://localhost:8001
- Career Service: http://localhost:8002
- AI Service:     http://localhost:8003
"""
import subprocess
import sys
import os
import signal
import time

SERVICES = [
    {"name": "Auth & Identity Service", "module": "app.microservices.auth_service:app", "port": 8001},
    {"name": "Career & Skills Service", "module": "app.microservices.career_service:app", "port": 8002},
    {"name": "AI Multi-Agent Service",  "module": "app.microservices.ai_service:app",     "port": 8003},
]

def main():
    processes = []
    print("=" * 65)
    print("  AI Life & Career Navigator — Launching Local Microservices")
    print("=" * 65)

    env = os.environ.copy()
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    env["PYTHONPATH"] = backend_dir

    try:
        for svc in SERVICES:
            cmd = [
                sys.executable,
                "-m", "uvicorn",
                svc["module"],
                "--host", "0.0.0.0",
                "--port", str(svc["port"]),
                "--reload"
            ]
            print(f"[*] Starting {svc['name']} on http://localhost:{svc['port']}...")
            p = subprocess.Popen(cmd, cwd=backend_dir, env=env)
            processes.append((svc["name"], p))
            time.sleep(0.5)

        print("\n[+] All microservices are active. Press Ctrl+C to stop all.\n")
        while True:
            time.sleep(1)

    except KeyboardInterrupt:
        print("\nShutting down microservices...")
        for name, p in processes:
            p.terminate()
        for name, p in processes:
            p.wait()
        print("All microservices stopped.")

if __name__ == "__main__":
    main()

